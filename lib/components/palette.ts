// Paleta de comandos con búsqueda difusa (estilo ctrl+p).
import { visibleWidth } from "../ansi"
import { theme } from "../theme"
import { CommandPaletteProps } from "../props"
import { View } from "../core/view"
import { control, useSignal, useKey } from "../core/component"
import { Text, Muted } from "./text"
import { Row, Column, Fit, Surface, Divider, Pressable } from "./layout"
import { TextInput } from "./controls"
import { Modal } from "./dialogs"

/**
 * Puntuación difusa: -1 si `query` no es subsecuencia de `item`. Premia las
 * coincidencias seguidas y al inicio de palabra.
 */
export function fuzzyScore(item: string, query: string): number {
    const a = item.toLowerCase()
    const q = query.toLowerCase()
    let score = 0
    let qi = 0
    let prev = -2
    for (let i = 0; i < a.length && qi < q.length; i++) {
        if (a.charAt(i) != q.charAt(qi)) { continue }
        score = score + 1
        if (prev == i - 1) { score = score + 3 }
        if (i == 0 || a.charAt(i - 1) == " " || a.charAt(i - 1) == ":" || a.charAt(i - 1) == "/") { score = score + 2 }
        prev = i
        qi++
    }
    return qi == q.length ? score : -1
}

/** Índices de `items` que coinciden, del mejor al peor. */
export function fuzzyFilter(items: string[], query: string): number[] {
    const scores = items.map((item: string): number => fuzzyScore(item, query))
    let out: number[] = []
    for (let i = 0; i < items.length; i++) {
        if (scores[i] >= 0) { out.push(i) }
    }
    return out.sort((a: number, b: number): number => scores[a] == scores[b] ? a - b : scores[b] - scores[a])
}

// El texto con los caracteres de `query` resaltados.
function Match(item: string, query: string): View {
    const t = theme()
    const lower = item.toLowerCase()
    const q = query.toLowerCase()
    let parts: View[] = []
    let run = 0
    let qi = 0
    for (let i = 0; i < item.length && qi < q.length; i++) {
        if (item.charCodeAt(i) >= 0x80 || lower.charAt(i) != q.charAt(qi)) { continue }
        if (i > run) { parts.push(Text(item.slice(run, i), { color: t.fg })) }
        parts.push(Text(item.slice(i, i + 1), { color: t.primary, bold: true, underline: true }))
        run = i + 1
        qi++
    }
    parts.push(Text(item.slice(run), { color: t.fg }))
    return Row({ gap: 0 }, ...parts)
}

/** Diálogo para buscar y elegir un comando. Va en `Layers`; se cierra desde fuera. */
export function CommandPalette(props: CommandPaletteProps): View {
    const commands = props.commands
    const hints: string[] = props.hints ?? []
    const width = props.width ?? 60
    const maxVisible = props.maxVisible ?? 8
    const placeholder = props.placeholder ?? "Escribe un comando…"
    const onChoose = props.onChoose
    const onClose = props.onClose
    return control("CommandPalette", () => {
        const t = theme()
        const query = useSignal<string>("")
        const cursor = useSignal<number>(0)
        const matches = fuzzyFilter(commands, query.get())
        const count = matches.length
        const at = Math.max(0, Math.min(cursor.get(), count - 1))
        const move = (delta: number) => { cursor.set(Math.max(0, Math.min(count - 1, at + delta))) }
        useKey("up", () => { move(-1) })
        useKey("down", () => { move(1) })
        useKey("ctrl+p", () => { move(-1) })
        useKey("ctrl+n", () => { move(1) })
        const inner = width - 6
        const start = Math.max(0, at - maxVisible + 1)
        const rows = matches.slice(start, start + maxVisible).map((i: number, r: number): View => {
            const on = start + r == at
            const hint = i < hints.length ? hints[i] : ""
            const line = Row({ gap: 0 },
                Fit({ width: inner - visibleWidth(hint) }, Row({ gap: 0 }, Text(on ? "▌ " : "  ", { color: t.primary }), Match(commands[i], query.peek()))),
                Text(hint, { color: t.subtle }))
            return Pressable(() => { onChoose(i) }, on ? Surface(t.selection, line) : line)
        })
        return Modal({ title: "Comandos", width: width, anchor: "top", onClose: onClose, footer: numberToString(count) + "/" + numberToString(commands.length) },
            Row({ gap: 1 },
                Text("❯", { color: t.primary, bold: true }),
                TextInput({
                    bind: query, width: inner - 2, placeholder: placeholder,
                    onChange: (value: string) => { cursor.set(0) },
                    onSubmit: (value: string) => { if (count > 0) { onChoose(matches[at]) } }
                })),
            Divider({ width: inner }),
            count == 0 ? Muted("Sin resultados") : Column({}, ...rows))
    })
}
