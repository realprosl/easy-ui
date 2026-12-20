// Campo de texto de una línea en el terminal, con cursor, scroll horizontal y máscara.
import { visibleWidth, sliceVisible } from "../ansi"
import { theme } from "../theme"
import { Key } from "../keys"
import { View } from "../core/view"
import { TextInputProps } from "../props"
import { FILL } from "../style"
import { boundValue, commit } from "../logic"
import { sized } from "./paint"
import { control, useFocus, useSignal, useRef } from "../core/component"
import { Text } from "../components/text"
import { Row, Fit, Box } from "../components/layout"

function isCont(s: constRef<string>, i: number): boolean {
    const c = s.charCodeAt(i)
    return c >= 0x80 && c < 0xC0
}

/** Inicio (en bytes) del carácter anterior a `i`. */
function prevChar(s: constRef<string>, i: number): number {
    let j = i - 1
    while (j > 0 && isCont(s, j)) { j-- }
    return Math.max(0, j)
}

/** Inicio (en bytes) del carácter siguiente a `i`. */
function nextChar(s: constRef<string>, i: number): number {
    let j = i + 1
    while (j < s.length && isCont(s, j)) { j++ }
    return Math.min(s.length, j)
}

function charCount(s: constRef<string>): number {
    let n = 0
    for (let i = 0; i < s.length; i++) {
        if (!isCont(s, i)) { n++ }
    }
    return n
}

function wordBefore(s: constRef<string>, i: number): number {
    let j = i
    while (j > 0 && s.charAt(j - 1) == " ") { j-- }
    while (j > 0 && s.charAt(j - 1) != " ") { j-- }
    return j
}

function wordAfter(s: constRef<string>, i: number): number {
    let j = i
    while (j < s.length && s.charAt(j) == " ") { j++ }
    while (j < s.length && s.charAt(j) != " ") { j++ }
    return j
}

// Lo pegado, en una línea: los saltos y tabuladores pasan a espacios y lo demás
// que no se ve se quita.
function oneLine(text: string): string {
    const value = text.trimEnd()
    let out = ""
    let from = 0
    for (let i = 0; i < value.length; i++) {
        const c = value.charCodeAt(i)
        if (c >= 32 && c != 127) { continue }
        out = out + value.slice(from, i) + (c == 10 || c == 9 ? " " : "")
        from = i + 1
    }
    return out + value.slice(from)
}

// Los primeros `count` caracteres.
function firstChars(s: string, count: number): string {
    let end = 0
    for (let n = 0; n < count && end < s.length; n++) { end = nextChar(s, end) }
    return s.slice(0, end)
}

// Texto y cursor (en bytes, siempre al inicio de un carácter).
class Edit {
    value: string
    cursor: number

    constructor(value: string, cursor: number) {
        this.value = value
        this.cursor = cursor
    }

    /** Sustituye [from, to) por `s` y deja el cursor detrás. */
    replace(from: number, to: number, s: string): void {
        this.value = this.value.slice(0, from) + s + this.value.slice(to)
        this.cursor = from + s.length
    }

    /** Aplica una tecla de edición. Devuelve false si no lo es. */
    apply(k: Key, maxLength: number): boolean {
        const v = this.value
        const at = this.cursor
        if (k.ctrl) {
            if (k.name == "a") { this.cursor = 0; return true }
            if (k.name == "e") { this.cursor = v.length; return true }
            if (k.name == "u") { this.replace(0, at, ""); return true }
            if (k.name == "k") { this.replace(at, v.length, ""); return true }
            if (k.name == "w") { this.replace(wordBefore(v, at), at, ""); return true }
            if (k.name == "left") { this.cursor = wordBefore(v, at); return true }
            if (k.name == "right") { this.cursor = wordAfter(v, at); return true }
            return false
        }
        if ((k.name == "char" && !k.alt) || k.name == "space") {
            if (maxLength == 0 || charCount(v) < maxLength) { this.replace(at, at, k.ch) }
            return true
        }
        if (k.name == "paste") {
            const text = oneLine(k.ch)
            this.replace(at, at, maxLength == 0 ? text : firstChars(text, Math.max(0, maxLength - charCount(v))))
            return true
        }
        if (k.name == "backspace") { this.replace(prevChar(v, at), at, ""); return true }
        if (k.name == "delete") { this.replace(at, at < v.length ? nextChar(v, at) : at, ""); return true }
        if (k.name == "left") { this.cursor = prevChar(v, at); return true }
        if (k.name == "right") { this.cursor = at < v.length ? nextChar(v, at) : at; return true }
        if (k.name == "home") { this.cursor = 0; return true }
        if (k.name == "end") { this.cursor = v.length; return true }
        return false
    }
}

function ignoreText(value: string): void {}

export function drawTextInput(props: constRef<TextInputProps>): View {
    const label = props.label ?? ""
    const total = props.width ?? FILL
    const width = label == "" || total < 0 ? total : total - 4
    const given = props.value ?? ""
    const bind = props.bind
    const onChange = props.onChange ?? ignoreText
    const onSubmit = props.onSubmit ?? ignoreText
    const placeholder = props.placeholder ?? ""
    const mask = props.mask ?? ""
    const maxLength = props.maxLength ?? 0
    return control("TextInput", () => {
        const value = boundValue<string>(bind, given)
        const moved = useSignal<number>(0)
        moved.get()
        const initial: rc<Edit> = new Edit(value, value.length)
        let edit: rc<Edit> = useRef<Edit>(initial)
        if (edit.value != value) {
            // Lo han cambiado desde fuera.
            edit.value = value
            edit.cursor = value.length
        }
        const focused = useFocus((k: Key): boolean => {
            if (k.name == "enter") { onSubmit(value); return true }
            let e: rc<Edit> = edit
            if (!e.apply(k, maxLength)) { return false }
            moved.set(moved.peek() + 1)
            if (e.value != value) { commit<string>(bind, onChange, e.value) }
            return true
        })
        const cursor = edit.cursor
        const line = sized(width, (columns: number): View => Line(value, cursor, columns, focused, placeholder, mask))
        return label == "" ? line : Box({ width: total, title: label, focused: focused }, line)
    })
}

// El texto con el cursor, desplazado para que el cursor se vea.
function Line(value: string, cursor: number, width: number, focused: boolean, placeholder: string, mask: string): View {
    const t = theme()
    if (value == "") {
        return Fit({ width: width }, Row({ gap: 0 },
            Text(focused ? " " : "", { inverse: true }),
            Text(placeholder, { color: t.subtle, italic: true })))
    }
    const show = (s: string): string => mask == "" ? s : mask.repeat(charCount(s))
    const next = cursor < value.length ? nextChar(value, cursor) : cursor
    const before = show(value.slice(0, cursor))
    const at = cursor < value.length ? show(value.slice(cursor, next)) : " "
    const after = show(value.slice(next))
    const col = visibleWidth(before)
    const atW = visibleWidth(at)
    const start = Math.max(0, col + atW - width)
    return Fit({ width: width }, Row({ gap: 0 },
        Text(start == 0 ? before : sliceVisible(before, start, col), { color: t.fg }),
        Text(at, { color: t.fg, inverse: focused }),
        Text(sliceVisible(after, 0, Math.max(0, width - (col - start) - atW)), { color: t.fg })))
}
