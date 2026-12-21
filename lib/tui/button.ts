// Botón en el terminal.
import { theme, variantBg, variantColor } from "../theme"
import { Key } from "../keys"
import { View } from "../core/view"
import { control, useFocus } from "../core/component"
import { Text } from "../components/text"
import { ButtonProps } from "../props"
import { Row, Column, Fit, Surface, Tint } from "../components/layout"

function doNothing(): void {}

export function drawButton(props: constRef<ButtonProps>, children: View[]): View {
    const onPress = props.onPress ?? doNothing
    const variant = props.variant ?? "primary"
    const width = props.width ?? -1
    const disabled = props.disabled ?? false
    const ghost = props.ghost ?? false
    return control("Button", () => {
        const t = theme()
        const focused = !disabled && useFocus((k: Key): boolean => {
            if (k.name != "enter" && k.name != "space") { return false }
            onPress()
            return true
        })
        const label = Column({}, ...children)
        const content = width < 0 ? Row({ gap: 1 }, Text(""), label, Text("")) : Fit({ width: Math.max(0, width - 2), align: "center" }, label)
        if (focused) {
            const edge = variantColor(variant)
            return Row({ gap: 0 },
                Text("▐", { color: edge }),
                Surface(variantBg(variant), Tint("\x1b[1m" + t.onAccent, content)),
                Text("▌", { color: edge }))
        }
        const body = Row({ gap: 1 }, Text(""), content, Text(""))
        if (disabled) { return Surface(t.trackBg, Tint(t.subtle, body)) }
        if (ghost) { return Tint(variantColor(variant), body) }
        return Surface(t.selection, Tint(t.fg, body))
    })
}
