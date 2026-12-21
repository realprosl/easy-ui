// Alertas y etiquetas en el terminal.
import { theme, variantColor, variantBg } from "../theme"
import { AlertProps, LabelProps } from "../props"
import { FILL } from "../style"
import { variantIcon } from "../logic"
import { View, host, painted, want, padded } from "../core/view"
import { Text, Paragraph } from "../components/text"
import { Row, Column, Surface, Tint } from "../components/layout"

export function drawAlert(props: constRef<AlertProps>, message: string): View {
    const t = theme()
    const width = props.width ?? FILL
    const variant = props.variant ?? "info"
    const color = variantColor(variant)
    const title = props.title ?? ""
    const body = Paragraph({ width: width < 0 ? FILL : Math.max(1, width - 6), color: title == "" ? t.fg : t.muted }, message)
    const content = title == "" ? body : Column({}, Text(title, { color: color, bold: true }), body)
    const made = host([content], (me: View) => {
        // La barra acompaña al contenido, que puede ocupar varias líneas.
        let self: View = me
        const inner = painted(self.children[0])
        let out: string[] = []
        for (let i = 0; i < inner.lines.length; i++) {
            out.push(color + "▌ " + (i == 0 ? variantIcon(variant) : " ") + "\x1b[0m " + inner.lines[i] + " ")
        }
        self.lines = out
        self.width = inner.width + 5
    })
    if (width < 0) { want(made, width) }
    padded(made, 6)
    return made
}

export function drawBadge(props: constRef<LabelProps>, children: View[]): View {
    return Surface(variantBg(props.variant ?? "primary"),
        Tint("\x1b[1m" + theme().onAccent, Row({ gap: 1 }, Text(""), Row({ gap: 0 }, ...children), Text(""))))
}

// Los bordes se simulan con medios bloques.
export function drawPill(props: constRef<LabelProps>, children: View[]): View {
    const v = props.variant ?? "primary"
    return Row({ gap: 0 },
        Text("▐", { color: variantColor(v) }),
        Surface(variantBg(v), Tint(theme().onAccent, Row({ gap: 0 }, ...children))),
        Text("▌", { color: variantColor(v) }))
}

