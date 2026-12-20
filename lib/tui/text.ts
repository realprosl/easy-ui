// Texto en el terminal.
import { Color, BgColor } from "../colors"
import { fitWidth, wrapText, Align } from "../ansi"
import { TextStyle, ParagraphProps } from "../props"
import { Style, lookFor } from "../style"
import { View, textView, host, wrapped } from "../core/view"
import { attributeCodes, dress } from "./look"
import { sized } from "./paint"

/** Las secuencias ANSI de un estilo. */
export function styleCodes(style: constRef<TextStyle>): string {
    let out = attributeCodes(style.bold ?? false, style.dim ?? false, style.italic ?? false, style.underline ?? false, style.inverse ?? false, style.strike ?? false)
    const color = style.color ?? Color.DEFAULT
    if (color != Color.DEFAULT) { out += color }
    const bg = style.bgcolor ?? BgColor.DEFAULT
    if (bg != BgColor.DEFAULT) { out += bg }
    return out
}

export function drawText(value: constRef<string>, style: constRef<TextStyle>): View {
    const color = style.color ?? Color.DEFAULT
    const plain = color == Color.DEFAULT
    if (style.style !== undefined) { return Dressed(value, styleCodes(style), plain, style.wrap ?? false, style.style) }
    // El camino de casi todos los textos: sin copias de más.
    let codes = ""
    if (style.bold ?? false) { codes += "\x1b[1m" }
    if (hasOther(style)) { codes = attributeCodes(style.bold ?? false, style.dim ?? false, style.italic ?? false, style.underline ?? false, style.inverse ?? false, style.strike ?? false) }
    if (!plain) { codes += color }
    const bg = style.bgcolor ?? BgColor.DEFAULT
    if (bg != BgColor.DEFAULT) { codes += bg }
    const made = textView(value, codes, plain)
    if (style.wrap ?? false) { wrapped(made) }
    return made
}

function hasOther(style: constRef<TextStyle>): boolean {
    return (style.dim ?? false) || (style.italic ?? false) || (style.underline ?? false) || (style.inverse ?? false) || (style.strike ?? false)
}

function Dressed(value: string, codes: string, plain: boolean, wrap: boolean, styles: Style[] | undefined): View {
    const look = lookFor(styles, "tui")
    const made = textView(value, codes + look.get("codes", "") + look.get("bgcolor", ""), plain)
    if (wrap) { wrapped(made) }
    return made
}

function Words(value: string, width: number, align: Align, style: string, plain: boolean): View {
    const lines = wrapText(value, width).map((line: string): string => fitWidth(line, width, align))
    return textView(lines.join("\n"), style, plain)
}

export function drawParagraph(props: constRef<ParagraphProps>, value: string): View {
    const align = props.align ?? "left"
    const style = styleCodes({ color: props.color, bold: props.bold, italic: props.italic })
    const plain = (props.color ?? Color.DEFAULT) == Color.DEFAULT
    return dress(sized(props.width, (width: number): View => Words(value, width, align, style, plain)), props.style)
}

export function drawEmpty(): View {
    const none: View[] = []
    return host(none, (self: View) => {
        let v: View = self
        v.lines = []
        v.width = 0
    })
}
