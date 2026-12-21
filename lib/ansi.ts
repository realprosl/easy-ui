// Utilidades ANSI y de medida de texto.
//
// Los strings del dialecto son bytes UTF-8, así que todo se mide recorriendo
// bytes: las secuencias de escape no ocupan columnas y cada carácter ocupa
// 0, 1 o 2 columnas según su código Unicode.

export const ESC = "\x1b"
export const RESET = "\x1b[0m"

export const CLEAR_SCREEN = "\x1b[2J"
export const CLEAR_LINE_END = "\x1b[K"
export const HIDE_CURSOR = "\x1b[?25l"
export const SHOW_CURSOR = "\x1b[?25h"
export const ALT_SCREEN_ON = "\x1b[?1049h"
export const ALT_SCREEN_OFF = "\x1b[?1049l"
// Con el pegado entre marcas se distingue de lo tecleado.
export const PASTE_ON = "\x1b[?2004h"
export const PASTE_OFF = "\x1b[?2004l"
export const HOME = "\x1b[H"

/** Mueve el cursor a (fila, columna), ambas desde 1. */
export function moveTo(row: number, col: number): string {
    return `\x1b[${numberToString(row)};${numberToString(col)}H`
}

/** Color de primer plano RGB arbitrario. */
export function fgRgb(r: number, g: number, b: number): string {
    return `\x1b[38;2;${numberToString(r)};${numberToString(g)};${numberToString(b)}m`
}

/** Color de fondo RGB arbitrario. */
export function bgRgb(r: number, g: number, b: number): string {
    return `\x1b[48;2;${numberToString(r)};${numberToString(g)};${numberToString(b)}m`
}

/** Bytes que ocupa el carácter UTF-8 cuyo primer byte es `lead`. */
function utf8Length(lead: number): number {
    if (lead < 0x80) { return 1 }
    if (lead >= 0xF0) { return 4 }
    if (lead >= 0xE0) { return 3 }
    if (lead >= 0xC0) { return 2 }
    return 1
}

/** Longitud en bytes de la secuencia de escape que empieza en `i`. */
function escapeLength(s: constRef<string>, i: number): number {
    if (i + 1 >= s.length) { return 1 }
    const next = s.charAt(i + 1)
    if (next == "[") {
        let j = i + 2
        while (j < s.length) {
            const c = s.charCodeAt(j)
            if (c >= 0x40 && c <= 0x7E) { return j - i + 1 }
            j++
        }
        return s.length - i
    }
    if (next == "]") {
        let j = i + 2
        while (j < s.length) {
            const c = s.charCodeAt(j)
            if (c == 7) { return j - i + 1 }
            if (c == 27 && j + 1 < s.length && s.charAt(j + 1) == "\\") { return j - i + 2 }
            j++
        }
        return s.length - i
    }
    return 2
}

/** Columnas que ocupa un code point en el terminal. */
export function charWidth(cp: number): number {
    if (cp == 0) { return 0 }
    if (cp < 32 || (cp >= 0x7F && cp < 0xA0)) { return 0 }
    if (cp >= 0x300 && cp <= 0x36F) { return 0 }
    if (cp >= 0x200B && cp <= 0x200F) { return 0 }
    if (cp >= 0xFE00 && cp <= 0xFE0F) { return 0 }
    if ((cp >= 0x1100 && cp <= 0x115F) ||
        (cp >= 0x2E80 && cp <= 0xA4CF) ||
        (cp >= 0xAC00 && cp <= 0xD7A3) ||
        (cp >= 0xF900 && cp <= 0xFAFF) ||
        (cp >= 0xFE30 && cp <= 0xFE4F) ||
        (cp >= 0xFF00 && cp <= 0xFF60) ||
        (cp >= 0xFFE0 && cp <= 0xFFE6) ||
        (cp >= 0x1F300 && cp <= 0x1F64F) ||
        (cp >= 0x1F900 && cp <= 0x1F9FF) ||
        (cp >= 0x20000 && cp <= 0x3FFFD)) {
        return 2
    }
    return 1
}

/** Columnas del carácter que empieza en el byte `i` (vía rápida para ASCII). */
function widthAt(s: constRef<string>, i: number): number {
    const c = s.charCodeAt(i)
    if (c < 0x80) { return (c >= 32 && c != 127) ? 1 : 0 }
    const cp = s.codePointAt(i) ?? 0
    return charWidth(cp)
}

// Nota de rendimiento: el dialecto pasa los string por valor (copia). Las
// funciones que recorren una línea carácter a carácter reciben el texto como
// constRef<string> para no copiarlo en cada llamada.

/** Columnas visibles de `s` (ignora secuencias ANSI). */
export function visibleWidth(s: constRef<string>): number {
    let w = 0
    let i = 0
    const n = s.length
    while (i < n) {
        const c = s.charCodeAt(i)
        if (c == 27) {
            i = i + escapeLength(s, i)
        } else if (c < 0x80) {
            if (c >= 32 && c != 127) { w++ }
            i++
        } else {
            w = w + widthAt(s, i)
            i = i + utf8Length(c)
        }
    }
    return w
}

/** Quita todas las secuencias ANSI. */
export function stripAnsi(s: constRef<string>): string {
    let out = ""
    let run = 0
    let i = 0
    const n = s.length
    while (i < n) {
        if (s.charCodeAt(i) == 27) {
            if (i > run) { out += s.slice(run, i) }
            i = i + escapeLength(s, i)
            run = i
        } else {
            i++
        }
    }
    if (n > run) { out += s.slice(run, n) }
    return out
}

/**
 * Columnas [start, end) de `s`. Conserva todas las secuencias de escape
 * encontradas hasta `end`, de modo que el estilo activo se mantiene.
 * Un carácter ancho partido por el corte se sustituye por espacios.
 */
export function sliceVisible(s: constRef<string>, start: number, end: number): string {
    // Copia por tramos contiguos de bytes conservados, no carácter a carácter.
    let out = ""
    let col = 0
    let i = 0
    let run = 0          // inicio del tramo conservado actual
    const n = s.length
    while (i < n) {
        const c = s.charCodeAt(i)
        if (c == 27) {
            i = i + escapeLength(s, i)
            continue
        }
        if (col >= end) {
            // A partir de aquí solo interesan las secuencias de escape.
            if (i > run) { out += s.slice(run, i) }
            while (i < n) {
                if (s.charCodeAt(i) == 27) {
                    const e = escapeLength(s, i)
                    out += s.slice(i, i + e)
                    i = i + e
                } else {
                    i++
                }
            }
            return out
        }
        const len = utf8Length(c)
        const w = c < 0x80 ? ((c >= 32 && c != 127) ? 1 : 0) : widthAt(s, i)
        if (!(col >= start && col + w <= end)) {
            if (i > run) { out += s.slice(run, i) }
            if (w == 2 && (col == start - 1 || col + 1 == end)) { out += " " }
            run = i + len
        }
        col = col + w
        i = i + len
    }
    if (n > run) { out += s.slice(run, n) }
    return out
}

/** Recorta `s` a `width` columnas añadiendo `ellipsis` si no cabe. */
export function truncate(s: constRef<string>, width: number, ellipsis: string = "…"): string {
    if (width <= 0) { return "" }
    if (visibleWidth(s) <= width) { return s }
    // Si lo que sobra son solo espacios de relleno, se cortan sin elipsis.
    if (visibleWidth(stripAnsi(s).trimEnd()) <= width) {
        const cut = sliceVisible(s, 0, width)
        return s.includes("\x1b") ? cut + RESET : cut
    }
    const ew = visibleWidth(ellipsis)
    if (ew >= width) { return sliceVisible(ellipsis, 0, width) }
    return sliceVisible(s, 0, width - ew) + RESET + ellipsis
}

export type Align = "left" | "center" | "right"
export type VAlign = "top" | "middle" | "bottom"

/** Ajusta `s` exactamente a `width` columnas: recorta o rellena según `align`. */
export function fitWidth(s: constRef<string>, width: number, align: Align = "left"): string {
    if (width <= 0) { return "" }
    const w = visibleWidth(s)
    if (w > width) {
        const t = truncate(s, width)
        const tw = visibleWidth(t)
        return tw < width ? t + " ".repeat(width - tw) : t
    }
    const free = width - w
    if (free == 0) { return s }
    if (align == "right") { return " ".repeat(free) + s }
    if (align == "center") {
        const left = Math.floor(free / 2)
        return " ".repeat(left) + s + " ".repeat(free - left)
    }
    return s + " ".repeat(free)
}

/**
 * Ajuste de línea por palabras de texto plano. Respeta los "\n" y parte
 * las palabras que no caben en una línea.
 */
export function wrapText(text: string, width: number): string[] {
    const out: string[] = []
    if (width <= 0) { return out }
    const paragraphs = text.split("\n")
    for (let p = 0; p < paragraphs.length; p++) {
        const words = paragraphs[p].split(" ")
        let line = ""
        let lineW = 0
        for (let k = 0; k < words.length; k++) {
            let word = words[k]
            let ww = visibleWidth(word)
            if (ww == 0) { continue }
            if (lineW > 0 && lineW + 1 + ww <= width) {
                line = line + " " + word
                lineW = lineW + 1 + ww
                continue
            }
            if (lineW > 0) {
                out.push(line)
                line = ""
                lineW = 0
            }
            while (ww > width) {
                out.push(sliceVisible(word, 0, width))
                word = sliceVisible(word, width, ww)
                ww = visibleWidth(word)
            }
            line = word
            lineW = ww
        }
        out.push(line)
    }
    return out
}

/**
 * Aplica un fondo a toda la línea, reponiéndolo tras cada RESET interno
 * (los `text()` anidados terminan con RESET y borrarían el fondo).
 */
export function paintBg(line: string, bg: string): string {
    if (bg == "" || bg == "\x1b[49m") { return line }
    return bg + line.replaceAll(RESET, RESET + bg) + RESET
}

/**
 * Ajuste de línea que conserva los espacios y la indentación, para código y texto
 * ya colocado (`wrapText` junta los espacios).
 */
export function wrapLines(text: string, width: number): string[] {
    const out: string[] = []
    if (width <= 0) { return out }
    for (const raw of text.split("\n")) {
        let line: string = raw
        let have = visibleWidth(line)
        while (have > width) {
            let part = sliceVisible(line, 0, width)
            const space = part.lastIndexOf(" ")
            if (space > part.length / 2) { part = part.slice(0, space + 1) }
            const used = visibleWidth(part)
            if (used <= 0) { break }
            out.push(part)
            line = sliceVisible(line, used, have)
            have = visibleWidth(line)
        }
        out.push(line)
    }
    return out
}
