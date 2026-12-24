// Decodificación de teclado en modo raw.
//
// Un bloque leído de stdin puede traer varias teclas (pegar texto, repetición
// rápida), así que `parseKeys` devuelve una lista.

export interface Key {
    /** "char", "enter", "escape", "tab", "backspace", "delete", "up", "down",
     *  "left", "right", "home", "end", "pageup", "pagedown", "insert",
     *  "space", "f1".."f12", "paste", o la letra si se pulsó con ctrl. */
    name: string;
    /** Carácter escrito (UTF-8) cuando name es "char" o "space"; el texto
     *  entero, con "\n" entre líneas, cuando es "paste". */
    ch: string;
    ctrl: boolean;
    alt: boolean;
    shift: boolean;
}

export function makeKey(name: string, ch: string = "", ctrl: boolean = false, alt: boolean = false, shift: boolean = false): Key {
    return { name: name, ch: ch, ctrl: ctrl, alt: alt, shift: shift }
}

/** Representación legible ("ctrl+c", "shift+tab", "a"...). */
export function keyLabel(k: Key): string {
    let s = ""
    if (k.ctrl) { s = s + "ctrl+" }
    if (k.alt) { s = s + "alt+" }
    if (k.shift) { s = s + "shift+" }
    if (k.name == "char") { return s + k.ch }
    return s + k.name
}

/** True si la tecla coincide con una etiqueta como "ctrl+c" o "q". */
export function isKey(k: Key, label: string): boolean {
    return keyLabel(k) == label
}

function utf8Len(lead: number): number {
    if (lead >= 0xF0) { return 4 }
    if (lead >= 0xE0) { return 3 }
    if (lead >= 0xC0) { return 2 }
    return 1
}

function csiName(final: string, param: string): string {
    if (final == "A") { return "up" }
    if (final == "B") { return "down" }
    if (final == "C") { return "right" }
    if (final == "D") { return "left" }
    if (final == "H") { return "home" }
    if (final == "F") { return "end" }
    if (final == "Z") { return "tab" }
    if (final == "P") { return "f1" }
    if (final == "Q") { return "f2" }
    if (final == "R") { return "f3" }
    if (final == "S") { return "f4" }
    if (final == "~") {
        if (param == "1" || param == "7") { return "home" }
        if (param == "2") { return "insert" }
        if (param == "3") { return "delete" }
        if (param == "4" || param == "8") { return "end" }
        if (param == "5") { return "pageup" }
        if (param == "6") { return "pagedown" }
        if (param == "15") { return "f5" }
        if (param == "17") { return "f6" }
        if (param == "18") { return "f7" }
        if (param == "19") { return "f8" }
        if (param == "20") { return "f9" }
        if (param == "21") { return "f10" }
        if (param == "23") { return "f11" }
        if (param == "24") { return "f12" }
    }
    return "unknown"
}

const PASTE_START = "\x1b[200~"
const PASTE_END = "\x1b[201~"

// Cuántos bytes del final de `data` pueden ser el principio de la marca de
// pegado. Un ESC suelto, o con "[", se trata como siempre.
function markTail(data: constRef<string>): number {
    for (let n = Math.min(data.length, PASTE_START.length - 1); n > 2; n--) {
        if (data.slice(data.length - n) == PASTE_START.slice(0, n)) { return n }
    }
    return 0
}

/**
 * Lee las teclas de un terminal. Como `parseKeys`, pero lo pegado llega entero en una tecla
 * "paste" aunque venga en varios bloques: guarda lo que quede a medias para el siguiente.
 */
export class KeyReader {
    pasting: boolean = false
    held: string = ""

    read(chunk: string): Key[] {
        let data = this.held + chunk
        this.held = ""
        const keys: Key[] = []
        while (data != "") {
            if (this.pasting) {
                const end = data.indexOf(PASTE_END)
                if (end < 0) { this.held = data; return keys }
                keys.push(makeKey("paste", data.slice(0, end).replaceAll("\r\n", "\n").replaceAll("\r", "\n")))
                this.pasting = false
                data = data.slice(end + PASTE_END.length)
                continue
            }
            const start = data.indexOf(PASTE_START)
            const tail = start < 0 ? markTail(data) : 0
            const typed = start < 0 ? data.slice(0, data.length - tail) : data.slice(0, start)
            for (const key of parseKeys(typed)) { keys.push(key) }
            if (start < 0) { this.held = data.slice(data.length - tail); return keys }
            this.pasting = true
            data = data.slice(start + PASTE_START.length)
        }
        return keys
    }
}

// Las del terminal en el que corre el programa.
let own: KeyReader = new KeyReader()
export function readKeys(chunk: string): Key[] { return own.read(chunk) }

/** Convierte un bloque de bytes de stdin en teclas. */
export function parseKeys(data: string): Key[] {
    const keys: Key[] = []
    let i = 0
    while (i < data.length) {
        const c = data.charCodeAt(i)
        if (c == 27) {
            // ESC solo, o secuencia CSI / SS3, o alt+tecla.
            if (i + 1 >= data.length) {
                keys.push(makeKey("escape"))
                i++
                continue
            }
            const next = data.charAt(i + 1)
            if (next == "[" || next == "O") {
                let j = i + 2
                let params = ""
                while (j < data.length) {
                    const cc = data.charCodeAt(j)
                    if (cc >= 0x40 && cc <= 0x7E) { break }
                    params = params + data.charAt(j)
                    j++
                }
                const final = j < data.length ? data.charAt(j) : ""
                // Modificadores xterm: "1;5" = ctrl, "1;3" = alt, "1;2" = shift.
                let param = params
                let mod = 1
                const semi = params.indexOf(";")
                if (semi >= 0) {
                    param = params.slice(0, semi)
                    const m = params.slice(semi + 1)
                    if (m == "2") { mod = 2 }
                    if (m == "3") { mod = 3 }
                    if (m == "5") { mod = 5 }
                    if (m == "6") { mod = 6 }
                }
                const name = csiName(final, param)
                const shift = final == "Z" || mod == 2 || mod == 6
                keys.push(makeKey(name, "", mod == 5 || mod == 6, mod == 3, shift))
                i = j + 1
                continue
            }
            if (next == "\x1b") {
                keys.push(makeKey("escape"))
                i++
                continue
            }
            // alt + carácter
            const n = utf8Len(data.charCodeAt(i + 1))
            const ch = data.slice(i + 1, i + 1 + n)
            keys.push(makeKey("char", ch, false, true))
            i = i + 1 + n
            continue
        }
        if (c == 13 || c == 10) { keys.push(makeKey("enter")); i++; continue }
        if (c == 9) { keys.push(makeKey("tab")); i++; continue }
        if (c == 127 || c == 8) { keys.push(makeKey("backspace")); i++; continue }
        if (c == 32) { keys.push(makeKey("space", " ")); i++; continue }
        if (c == 0) { keys.push(makeKey("space", " ", true)); i++; continue }
        if (c < 27) {
            // ctrl+a .. ctrl+z
            const letter = "abcdefghijklmnopqrstuvwxyz".charAt(c - 1)
            keys.push(makeKey(letter, "", true))
            i++
            continue
        }
        const n = utf8Len(c)
        keys.push(makeKey("char", data.slice(i, i + n)))
        i = i + n
    }
    return keys
}
