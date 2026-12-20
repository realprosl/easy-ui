// Etiquetas pequeñas, atajos e indicadores.
import { theme, variantColor } from "../theme"
import { LabelProps, AvatarProps, KeyHintsProps, ScrollbarProps, DotsProps } from "../props"
import { View } from "../core/view"
import { activeRoot } from "../core/component"
import { Text } from "./text"
import { Row, Column, Fit, Tint } from "./layout"

/** Etiqueta con fondo de color: " NUEVO ". */
export function Badge(props: LabelProps, ...children: View[]): View {
    return activeRoot().renderer[0].badge(props, children)
}

/** Píldora, con los bordes redondeados. */
export function Pill(props: LabelProps, ...children: View[]): View {
    return activeRoot().renderer[0].pill(props, children)
}

/** Etiqueta con un punto de color: "● en línea". */
export function Tag(props: LabelProps, ...children: View[]): View {
    return Row({ gap: 1 },
        Text("●", { color: variantColor(props.variant ?? "primary") }),
        Tint(theme().fg, Row({ gap: 0 }, ...children)))
}

/** Tecla dibujada como en un teclado: Kbd("ctrl+p"). */
export function Kbd(key: string): View {
    return Text(" " + key + " ", { color: theme().fg, bgcolor: theme().selection, bold: true })
}

/** Iniciales en un cuadro de color: " AR ". */
export function Avatar(props: AvatarProps): View {
    const parts = props.name.trim().split(" ")
    let initials = ""
    for (let i = 0; i < parts.length && initials.length < 2; i++) {
        if (parts[i].length > 0) { initials = initials + parts[i].charAt(0).toUpperCase() }
    }
    return Badge({ variant: props.variant ?? "primary" }, Text(initials))
}

/** Fila de atajos: "↑↓ mover · ⏎ abrir · q salir". */
export function KeyHints(props: KeyHintsProps): View {
    const t = theme()
    const hints = props.hints.map((hint: string[], i: number): View => Row({ gap: 0 },
        Text(i > 0 ? " · " : "", { color: t.subtle }),
        Text(hint[0], { color: t.accent, bold: true }),
        Text(" " + hint[1], { color: t.muted })))
    const row = Row({ gap: 0 }, ...hints)
    const width = props.width ?? 0
    return width > 0 ? Fit({ width: width }, row) : row
}

/** Barra de desplazamiento vertical. */
export function Scrollbar(props: ScrollbarProps): View {
    const t = theme()
    const height = props.visible
    const thumb = Math.max(1, Math.floor(height * height / props.total))
    const range = Math.max(1, props.total - height)
    const pos = Math.round((height - thumb) * props.offset / range)
    const track = (n: number): string => n <= 0 ? "" : "│\n".repeat(n - 1) + "│"
    const after = height - pos - thumb
    let parts: View[] = []
    if (pos > 0) { parts.push(Text(track(pos), { color: t.subtle })) }
    parts.push(Text("┃\n".repeat(thumb - 1) + "┃", { color: t.muted }))
    if (after > 0) { parts.push(Text(track(after), { color: t.subtle })) }
    return Column({}, ...parts)
}

/** Indicador de páginas: ● ○ ○ ○. */
export function Dots(props: DotsProps): View {
    const t = theme()
    let dots: View[] = []
    for (let i = 0; i < props.count; i++) {
        dots.push(Text(i == props.active ? "●" : "○", { color: i == props.active ? t.primary : t.subtle }))
    }
    return Row({ gap: 1 }, ...dots)
}
