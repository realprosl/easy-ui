// Los colores y atributos de un texto, como secuencias ANSI. El terminal las escribe
// y la web las traduce a CSS.
import { Color, BgColor } from "./colors"
import { TextStyle } from "./props"

/** Las secuencias ANSI de unos atributos de texto. */
export function attributeCodes(bold: boolean, dim: boolean, italic: boolean, underline: boolean, inverse: boolean, strike: boolean): string {
    let out = ""
    if (bold) { out += "\x1b[1m" }
    if (dim) { out += "\x1b[2m" }
    if (italic) { out += "\x1b[3m" }
    if (underline) { out += "\x1b[4m" }
    if (inverse) { out += "\x1b[7m" }
    if (strike) { out += "\x1b[9m" }
    return out
}

/** Las secuencias ANSI de un estilo. */
export function styleCodes(style: constRef<TextStyle>): string {
    let out = attributeCodes(style.bold ?? false, style.dim ?? false, style.italic ?? false, style.underline ?? false, style.inverse ?? false, style.strike ?? false)
    const color = style.color ?? Color.DEFAULT
    if (color != Color.DEFAULT) { out += color }
    const bg = style.bgcolor ?? BgColor.DEFAULT
    if (bg != BgColor.DEFAULT) { out += bg }
    return out
}
