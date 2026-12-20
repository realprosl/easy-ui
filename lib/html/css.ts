// De los colores y las secuencias ANSI de los componentes a CSS y HTML. Así un
// `Tint`, unas `Lines` o un texto con colores dentro se ven igual en la web.
import { parseInt } from "estatic:number"
import { theme } from "../theme"

/** Texto para dentro de una etiqueta o de un atributo entre comillas dobles. */
export function escapeHtml(text: string): string {
    return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("\"", "&quot;")
}

// "38;2;1;2;3" -> "1,2,3"
function rgbOf(code: string): string {
    const at = code.indexOf("8;2;")
    const end = code.indexOf("m", at)
    return at < 0 || end < 0 ? "" : code.slice(at + 4, end).replaceAll(";", ",")
}

interface Named { name: string; rgb: string }

// Los colores del tema, como variables de CSS.
function themeColors(): Named[] {
    const t = theme()
    const all: Named[] = [
        { name: "fg", rgb: rgbOf(t.fg) }, { name: "muted", rgb: rgbOf(t.muted) }, { name: "subtle", rgb: rgbOf(t.subtle) },
        { name: "primary", rgb: rgbOf(t.primary) }, { name: "accent", rgb: rgbOf(t.accent) }, { name: "success", rgb: rgbOf(t.success) },
        { name: "warning", rgb: rgbOf(t.warning) }, { name: "danger", rgb: rgbOf(t.danger) }, { name: "info", rgb: rgbOf(t.info) },
        { name: "on-accent", rgb: rgbOf(t.onAccent) }, { name: "surface", rgb: rgbOf(t.surface) }, { name: "selection", rgb: rgbOf(t.selection) },
        { name: "track", rgb: rgbOf(t.trackBg) }, { name: "bg", rgb: rgbOf(t.bg) }]
    return all.filter((c: Named): boolean => c.rgb != "")
}

/** Las variables de CSS del tema activo. */
export function themeCss(): string {
    const light = theme().name.includes("light")
    const vars = themeColors().map((c: Named): string => "--ui-" + c.name + ":rgb(" + c.rgb + ");").join("")
    return ":root{color-scheme:" + (light ? "light" : "dark") + ";--ui-bg:" + (light ? "#fff" : "#020617") + ";" + vars + "}"
}

function cssColor(rgb: string): string {
    for (const c of themeColors()) {
        if (c.rgb == rgb) { return "var(--ui-" + c.name + ")" }
    }
    return "rgb(" + rgb + ")"
}

const BASIC = ["#000", "#c53030", "#2f855a", "#b7791f", "#2b6cb0", "#805ad5", "#2c7a7b", "#cbd5e0"]
const BRIGHT = ["#718096", "#fc8181", "#68d391", "#f6e05e", "#63b3ed", "#b794f4", "#76e4f7", "#fff"]

function paletteColor(n: number): string {
    if (n < 8) { return BASIC[Math.max(0, n)] }
    if (n < 16) { return BRIGHT[n - 8] }
    if (n > 231) {
        const g = numberToString(8 + (n - 232) * 10)
        return "rgb(" + g + "," + g + "," + g + ")"
    }
    const c = n - 16
    const level = (v: number): string => numberToString(v == 0 ? 0 : 55 + v * 40)
    return "rgb(" + level(Math.floor(c / 36)) + "," + level(Math.floor(c / 6) % 6) + "," + level(c % 6) + ")"
}

// Lo que llevan puesto las letras en un punto del texto.
class Pen {
    color: string = ""
    back: string = ""
    bold: boolean = false
    dim: boolean = false
    italic: boolean = false
    underline: boolean = false
    inverse: boolean = false
    strike: boolean = false

    constructor() {}

    reset(): void {
        this.color = ""
        this.back = ""
        this.bold = false
        this.dim = false
        this.italic = false
        this.underline = false
        this.inverse = false
        this.strike = false
    }

    css(): string {
        let out = ""
        const front = this.inverse ? (this.back == "" ? "var(--ui-bg)" : this.back) : this.color
        const back = this.inverse ? (this.color == "" ? "var(--ui-fg)" : this.color) : this.back
        if (front != "") { out += "color:" + front + ";" }
        if (back != "") { out += "background:" + back + ";" }
        if (this.bold) { out += "font-weight:600;" }
        if (this.dim) { out += "opacity:.65;" }
        if (this.italic) { out += "font-style:italic;" }
        if (this.underline || this.strike) { out += "text-decoration:" + (this.underline ? "underline " : "") + (this.strike ? "line-through" : "") + ";" }
        return out
    }
}

// Aplica los números de una secuencia "ESC[…m".
function applyCodes(target: rc<Pen>, codes: string): void {
    let pen: rc<Pen> = target
    const parts = codes.split(";").map((p: string): number => p == "" ? 0 : parseInt(p))
    for (let i = 0; i < parts.length; i++) {
        const c = parts[i]
        if (c == 0) { pen.reset() }
        if (c == 1) { pen.bold = true }
        if (c == 2) { pen.dim = true }
        if (c == 3) { pen.italic = true }
        if (c == 4) { pen.underline = true }
        if (c == 7) { pen.inverse = true }
        if (c == 9) { pen.strike = true }
        if (c == 22) { pen.bold = false; pen.dim = false }
        if (c == 23) { pen.italic = false }
        if (c == 24) { pen.underline = false }
        if (c == 27) { pen.inverse = false }
        if (c == 29) { pen.strike = false }
        if (c == 39) { pen.color = "" }
        if (c == 49) { pen.back = "" }
        if (c >= 30 && c < 38) { pen.color = BASIC[c - 30] }
        if (c >= 90 && c < 98) { pen.color = BRIGHT[c - 90] }
        if (c >= 40 && c < 48) { pen.back = BASIC[c - 40] }
        if (c >= 100 && c < 108) { pen.back = BRIGHT[c - 100] }
        if (c == 38 || c == 48) {
            let value = ""
            if (i + 4 < parts.length && parts[i + 1] == 2) {
                value = cssColor(numberToString(parts[i + 2]) + "," + numberToString(parts[i + 3]) + "," + numberToString(parts[i + 4]))
                i = i + 4
            } else if (i + 2 < parts.length && parts[i + 1] == 5) {
                value = paletteColor(parts[i + 2])
                i = i + 2
            }
            if (c == 38) { pen.color = value } else { pen.back = value }
        }
    }
}

/** El CSS de unas secuencias ANSI sin texto, como las de `Tint`. */
export function codesToCss(codes: string): string {
    if (codes == "") { return "" }
    const pen: rc<Pen> = new Pen()
    for (const part of codes.split("\x1b[")) {
        const end = part.indexOf("m")
        if (end > 0) { applyCodes(pen, part.slice(0, end)) }
    }
    return pen.css()
}

/** Texto con secuencias ANSI, como HTML. Lo que no sea color se quita. */
export function ansiToHtml(text: string): string {
    if (!text.includes("\x1b")) { return escapeHtml(text) }
    const pen: rc<Pen> = new Pen()
    let out = ""
    let i = 0
    while (i < text.length) {
        const at = text.indexOf("\x1b", i)
        const stop = at < 0 ? text.length : at
        if (stop > i) {
            const css = pen.css()
            const shown = escapeHtml(text.slice(i, stop))
            out += css == "" ? shown : "<span style=\"" + css + "\">" + shown + "</span>"
        }
        if (at < 0) { break }
        i = at + 1
        if (text.slice(i, i + 1) != "[") { continue }
        let end = i + 1
        while (end < text.length && (text.charCodeAt(end) < 64 || text.charCodeAt(end) > 126)) { end++ }
        if (text.slice(end, end + 1) == "m") { applyCodes(pen, text.slice(i + 1, end)) }
        i = end + 1
    }
    return out
}
