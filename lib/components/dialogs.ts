// Alertas, diálogos y avisos temporales.
import { theme, Variant, variantColor } from "../theme"
import { AlertProps, ModalProps, ConfirmDialogProps, ToastsProps } from "../props"
import { variantIcon } from "../logic"
import { View } from "../core/view"
import { signal } from "../core/signal"
import { activeRoot, control, useKey } from "../core/component"
import { Text, Paragraph, Empty } from "./text"
import { Row, Column, Box, Panel } from "./layout"
import { Button } from "./controls"

/** Aviso con barra lateral, icono y título opcional. */
export function Alert(props: AlertProps, message: string): View {
    return activeRoot().renderer[0].alert(props, message)
}

// ── Diálogos ────────────────────────────────────────────────────────────

/**
 * Diálogo, para ponerlo en `Layers` encima de la pantalla: la atenúa y se queda
 * con el foco y los atajos hasta que deja de mostrarse. Al cerrarse, el foco
 * vuelve a donde estaba.
 *
 *   Layers(Pantalla(), abierto ? Modal({ title: "Hola", onClose: cerrar }, Text("…")) : Empty())
 */
export function Modal(props: ModalProps, ...children: View[]): View {
    const p = props
    return control("Modal", () => {
        const close = p.onClose
        if (close !== undefined) { useKey("escape", close) }
        let box = Panel({
            width: p.width, title: p.title ?? "", footer: p.footer ?? "", border: p.border ?? "rounded",
            borderColor: variantColor(p.variant ?? "primary"), paddingX: 2, paddingY: 1
        }, ...children)
        box.trap = true
        box.dims = true
        box.anchor = p.anchor ?? "center"
        return box
    })
}

/** Pregunta con dos botones; escape cancela. */
export function ConfirmDialog(props: ConfirmDialogProps): View {
    const variant = props.variant ?? "warning"
    const width = props.width ?? 44
    return Modal({ title: variantIcon(variant) + " " + props.title, width: width, variant: variant, onClose: props.onCancel },
        Paragraph({ width: width - 6, color: theme().fg }, props.message),
        Text(""),
        Column({ width: width - 6, align: "right" }, Row({ gap: 2 },
            Button({ variant: variant, onPress: props.onConfirm }, Text(props.confirmLabel ?? "Aceptar")),
            Button({ onPress: props.onCancel }, Text(props.cancelLabel ?? "Cancelar")))))
}

// ── Avisos temporales ───────────────────────────────────────────────────

interface Toast {
    id: number;
    message: string;
    variant: Variant;
}

const noToasts: Toast[] = []
const toasts = signal<Toast[]>(noToasts)
let nextToast = 1

/** Muestra un aviso en el `Toasts` de la pantalla, desde cualquier sitio. */
export function toast(message: string, variant: Variant = "info", durationMs: number = 3000): void {
    const id = nextToast
    nextToast = nextToast + 1
    const added: Toast = { id: id, message: message, variant: variant }
    toasts.set([...toasts.peek(), added])
    setTimeout(() => { toasts.set(toasts.peek().filter((t: Toast): boolean => t.id != id)) }, durationMs)
}

/** Los avisos de `toast(...)`, abajo a la derecha. Va en `Layers`. */
export function Toasts(props: ToastsProps): View {
    const width = props.width ?? 36
    return control("Toasts", () => {
        const items = toasts.get().map((t: Toast): View =>
            Box({ width: width, borderColor: variantColor(t.variant), bg: theme().surface, paddingX: 0 },
                Alert({ width: width - 2, variant: t.variant }, t.message)))
        if (items.length == 0) { return Empty() }
        let stack = Column({}, ...items)
        stack.anchor = "bottom-right"
        return stack
    })
}
