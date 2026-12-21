// Lo que hacen los controles por dentro y no depende de la pantalla.
import { parseFloat, isNaN } from "estatic:number"
import { Key } from "./keys"
import { Variant } from "./theme"
import { Signal } from "./core/signal"
import { TreeNode } from "./props"

// ── Controles ───────────────────────────────────────────────────────────

export function isToggle(k: Key): boolean { return k.name == "space" || k.name == "enter" }

/** El valor de un control: el de `bind` (suscribe) o el de las props. */
export function boundValue<T>(bind: Signal<T> | undefined, value: T): T {
    if (bind !== undefined) { return bind.get() }
    return value
}

/** Escribe en `bind`, si lo hay, y avisa. */
export function commit<T>(bind: Signal<T> | undefined, onChange: (value: T) => void, value: T): void {
    if (bind !== undefined) { bind.set(value) }
    onChange(value)
}

export function variantIcon(v: Variant): string {
    if (v == "success") { return "✔" }
    if (v == "warning") { return "▲" }
    if (v == "danger") { return "✖" }
    if (v == "info") { return "ℹ" }
    return "●"
}

// ── Listas ──────────────────────────────────────────────────────────────

/** Mueve `offset` lo justo para que `selected` quede visible. */
export function scrollInto(selected: number, offset: number, height: number): number {
    if (height <= 0 || selected < offset) { return Math.max(0, selected) }
    if (selected >= offset + height) { return selected - height + 1 }
    return offset
}

/** Posición a la que lleva una tecla de navegación, o -1 si no lo es. */
export function navigate(k: Key, at: number, count: number, page: number): number {
    const last = Math.max(0, count - 1)
    const step = Math.max(1, page - 1)
    if (k.name == "up" || (k.name == "char" && k.ch == "k")) { return Math.max(0, at - 1) }
    if (k.name == "down" || (k.name == "char" && k.ch == "j")) { return Math.min(last, at + 1) }
    if (k.name == "pageup") { return Math.max(0, at - step) }
    if (k.name == "pagedown") { return Math.min(last, at + step) }
    if (k.name == "home" || (k.name == "char" && k.ch == "g")) { return 0 }
    if (k.name == "end" || (k.name == "char" && k.ch == "G")) { return last }
    return -1
}

// ── Tablas ──────────────────────────────────────────────────────────────

function isNumeric(s: string): boolean {
    return s != "" && !isNaN(parseFloat(s))
}

function compare(x: string, y: string): number {
    if (isNumeric(x) && isNumeric(y)) { return parseFloat(x) - parseFloat(y) }
    return x.localeCompare(y)
}

/** Índices de las filas en el orden en que se muestran. */
export function sortedOrder(rows: constRef<string[][]>, column: number, asc: boolean): number[] {
    let keys: string[] = []
    let order: number[] = []
    for (let i = 0; i < rows.length; i++) {
        order.push(i)
        if (column >= 0) { keys.push(column < rows[i].length ? rows[i][column] : "") }
    }
    if (column < 0) { return order }
    return order.sort((a: number, b: number): number => {
        const r = compare(keys[a], keys[b])
        if (r == 0) { return a - b }
        return asc ? r : -r
    })
}

// ── Árboles ─────────────────────────────────────────────────────────────

export function hasChildren(nodes: constRef<TreeNode[]>, i: number): boolean {
    return i + 1 < nodes.length && nodes[i + 1].depth > nodes[i].depth
}

export function parentOf(nodes: constRef<TreeNode[]>, i: number): number {
    for (let j = i - 1; j >= 0; j--) {
        if (nodes[j].depth < nodes[i].depth) { return j }
    }
    return -1
}

/** No le quedan hermanos debajo. */
export function isLast(nodes: constRef<TreeNode[]>, i: number): boolean {
    for (let j = i + 1; j < nodes.length; j++) {
        if (nodes[j].depth < nodes[i].depth) { return true }
        if (nodes[j].depth == nodes[i].depth) { return false }
    }
    return true
}

export function pathTo(nodes: constRef<TreeNode[]>, i: number): string[] {
    let out: string[] = []
    let j = i
    while (j >= 0) {
        out = [nodes[j].label, ...out]
        j = parentOf(nodes, j)
    }
    return out
}

export function guides(nodes: constRef<TreeNode[]>, i: number): string {
    if (nodes[i].depth == 0) { return "" }
    let out = isLast(nodes, i) ? "└─" : "├─"
    let a = parentOf(nodes, i)
    while (a >= 0 && nodes[a].depth > 0) {
        out = (isLast(nodes, a) ? "  " : "│ ") + out
        a = parentOf(nodes, a)
    }
    return out
}

export function expandedAt(nodes: constRef<TreeNode[]>, changed: constRef<number[]>, i: number): boolean {
    let open = nodes[i].expanded ?? false
    for (let j = 0; j < changed.length; j++) {
        if (changed[j] == i) { open = !open }
    }
    return open
}

/** Nodos a la vista: los que no están dentro de uno plegado. */
export function visibleNodes(nodes: constRef<TreeNode[]>, changed: constRef<number[]>): number[] {
    let out: number[] = []
    let closed = -1
    for (let i = 0; i < nodes.length; i++) {
        if (closed >= 0 && nodes[i].depth > closed) { continue }
        closed = -1
        out.push(i)
        if (hasChildren(nodes, i) && !expandedAt(nodes, changed, i)) { closed = nodes[i].depth }
    }
    return out
}

// ── Números ─────────────────────────────────────────────────────────────

export function clamp01(v: number): number { return Math.max(0, Math.min(1, v)) }

/** "65%", a partir de 0..1. */
export function percentText(value: number): string {
    return numberToString(Math.round(clamp01(value) * 100)) + "%"
}

export function maxOf(values: constRef<number[]>): number {
    let m = 0
    for (let i = 0; i < values.length; i++) { m = Math.max(m, values[i]) }
    return m
}

export function minOf(values: constRef<number[]>): number {
    let m = values.length == 0 ? 0 : values[0]
    for (let i = 1; i < values.length; i++) { m = Math.min(m, values[i]) }
    return m
}

export function shortNumber(n: number): string { return numberToString(Math.round(n * 10) / 10) }

