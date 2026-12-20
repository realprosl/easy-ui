// Estilos propios del terminal.
import { Color, BgColor } from "../colors"
import { BorderStyle } from "../props"
import { Style, Look, lookFor } from "../style"
import { parseInt } from "estatic:number"
import { View } from "../core/view"
import { Tint, Fit } from "../components/layout"
import { drawSurface } from "./surface"

export interface TuiStyle {
    /** Color de los textos de dentro que no fijen el suyo. */
    color?: Color;
    bgcolor?: BgColor;
    bold?: boolean;
    dim?: boolean;
    italic?: boolean;
    underline?: boolean;
    inverse?: boolean;
    strike?: boolean;
    /** Columnas y filas. */
    width?: number;
    height?: number;
    /** Solo en Box y Panel. */
    border?: BorderStyle;
    borderColor?: Color;
    paddingX?: number;
    paddingY?: number;
}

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

/** Estilo del terminal: `style: [new Tui({ border: "double", bold: true })]`. */
export class Tui {
    style: TuiStyle

    constructor(style: TuiStyle) {
        this.style = style
    }

    surface(): string { return "tui" }

    apply(look: rc<Look>): void {
        const s = this.style
        let codes = attributeCodes(s.bold ?? false, s.dim ?? false, s.italic ?? false, s.underline ?? false, s.inverse ?? false, s.strike ?? false)
        const color = s.color ?? Color.DEFAULT
        if (color != Color.DEFAULT) { codes += color }
        if (codes != "") { look.add("codes", codes, "") }
        if (s.bgcolor !== undefined) { look.set("bgcolor", s.bgcolor) }
        if (s.border !== undefined) { look.set("border", s.border) }
        if (s.borderColor !== undefined) { look.set("borderColor", s.borderColor) }
        if (s.width !== undefined) { look.set("width", numberToString(s.width)) }
        if (s.height !== undefined) { look.set("height", numberToString(s.height)) }
        if (s.paddingX !== undefined) { look.set("paddingX", numberToString(s.paddingX)) }
        if (s.paddingY !== undefined) { look.set("paddingY", numberToString(s.paddingY)) }
    }
}

/** Aplica a una vista los estilos del terminal, si los hay. */
export function dress(view: View, styles: Style[] | undefined): View {
    if (styles === undefined) { return view }
    const look = lookFor(styles, "tui")
    let out = view
    if (look.has("width") || look.has("height")) {
        out = Fit({ width: parseInt(look.get("width", "-1")), height: parseInt(look.get("height", "-1")) }, out)
    }
    if (look.has("codes")) { out = Tint(look.get("codes", ""), out) }
    if (look.has("bgcolor")) { out = drawSurface(look.get("bgcolor", ""), [out]) }
    return out
}
