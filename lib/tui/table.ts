// Tabla en el terminal, con cabecera, columnas ajustadas al contenido, filas cebra, selección,
// scroll y orden por columna.
import { fitWidth, visibleWidth } from "../ansi"
import { theme } from "../theme"
import { Key } from "../keys"
import { TableProps } from "../props"
import { sortedOrder, navigate, scrollInto } from "../logic"
import { View } from "../core/view"
import { control, useFocus, useSignal, useRef, useEffect, share, Shared } from "../core/component"
import { Text } from "../components/text"
import { Row, Column, Divider, Surface } from "../components/layout"
import { RowCache, findRow, rowLook } from "./list"
import { drawScrollView } from "./scroll"
import { sized } from "./paint"

/** Anchos de columna para `width` columnas en total (1 espacio entre ellas). */
function columnWidths(p: constRef<TableProps>, width: number): number[] {
    const n = p.columns.length
    let ws: number[] = []
    for (let c = 0; c < n; c++) {
        const fixed = p.columns[c].width ?? 0
        if (fixed > 0) { ws.push(fixed); continue }
        let w = visibleWidth(p.columns[c].title) + 2
        for (let r = 0; r < p.rows.length; r++) {
            const row: constRef<string[]> = p.rows[r]
            if (c < row.length) { w = Math.max(w, visibleWidth(row[c])) }
        }
        ws.push(w)
    }
    const avail = width - 2 - (n - 1)
    let total = 0
    for (let c = 0; c < n; c++) { total = total + ws[c] }
    // Reduce la columna más ancha hasta que quepa.
    while (total > avail) {
        let widest = 0
        for (let c = 1; c < n; c++) {
            if (ws[c] > ws[widest]) { widest = c }
        }
        if (ws[widest] <= 3) { break }
        ws[widest] = ws[widest] - 1
        total--
    }
    // El espacio sobrante va a la última columna.
    if (total < avail && n > 0) { ws[n - 1] = ws[n - 1] + avail - total }
    return ws
}

// Lo que cuesta calcular y solo cambia con las props o el orden: mover la
// selección no lo repite.
class TableLayout {
    from: rc<Shared<TableProps>>
    column: number = -2
    asc: boolean = true
    order: number[] = []
    widths: number[] = []
    offset: number = 0
    /** El ancho para el que se calcularon los de las columnas. */
    columns: number = -1

    constructor(from: rc<Shared<TableProps>>) {
        this.from = from
    }
}

// La fila `r` de los datos, en la posición `i` de la tabla.
function TableRow(p: constRef<TableProps>, widths: constRef<number[]>, r: number, i: number, look: number): View {
    const t = theme()
    const row: constRef<string[]> = p.rows[r]
    const selected = look > 0
    let cells: View[] = [Text(selected ? "▌" : " ", { color: look == 2 ? t.primary : t.muted })]
    for (let c = 0; c < widths.length; c++) {
        const cell = c < row.length ? row[c] : ""
        cells.push(Text(fitWidth(cell, widths[c], p.columns[c].align ?? "left"), { color: selected || c == 0 ? t.fg : t.muted, bold: look == 2 }))
    }
    const line = Row({ gap: 1 }, ...cells)
    if (selected) { return Surface(t.selection, line) }
    return i % 2 == 1 ? Surface(t.surface, line) : line
}

function ignoreRow(row: string[]): void {}

export function drawTable(props: constRef<TableProps>): View {
    const shared = share<TableProps>(props)
    return control("Table", () => {
        const p: constRef<TableProps> = shared.value
        const count = p.rows.length
        const columns = p.columns.length
        const body = Math.max(0, p.height - 2)
        const selected = useSignal<number>(0)
        const sortColumn = useSignal<number>(-1)
        const sortAsc = useSignal<boolean>(true)
        const at = Math.max(0, Math.min(selected.get(), count - 1))
        const column = sortColumn.get()
        const asc = sortAsc.get()

        const first: rc<TableLayout> = new TableLayout(shared)
        let layout: rc<TableLayout> = useRef<TableLayout>(first)
        const empty: rc<RowCache<TableProps>> = new RowCache<TableProps>(shared)
        let cache: rc<RowCache<TableProps>> = useRef<RowCache<TableProps>>(empty)
        if (layout.from != shared || layout.column != column || layout.asc != asc) {
            if (layout.from != shared) { layout.columns = -1 }
            cache.index = []
            layout.from = shared
            layout.column = column
            layout.asc = asc
            layout.order = sortedOrder(p.rows, column, asc)
        }
        layout.offset = scrollInto(at, layout.offset, body)

        const focused = useFocus((k: Key): boolean => {
            const next = navigate(k, at, count, body)
            if (next >= 0) { selected.set(next); return true }
            if (k.name == "enter") {
                const onActivate = shared.value.onActivate ?? ignoreRow
                if (count > 0) { onActivate(shared.value.rows[layout.order[at]]) }
                return true
            }
            if (k.name == "char" && k.ch == "s") {
                sortColumn.set(column + 1 >= columns ? 0 : column + 1)
                sortAsc.set(true)
                return true
            }
            if (k.name == "char" && k.ch == "S") {
                if (column >= 0) { sortAsc.set(!asc) }
                return true
            }
            return false
        })

        if (p.onHighlight !== undefined && count > 0) {
            const onHighlight = p.onHighlight
            const row = p.rows[layout.order[at]]
            useEffect(() => { onHighlight(row) }, row)
        } else {
            useEffect(() => {}, [])
        }

        const kept = layout
        const rows = cache
        return sized(p.width, (width: number): View => Grid(shared, kept, rows, width, at, focused))
    })
}

// La cabecera y las filas visibles, en `width` columnas.
function Grid(shared: rc<Shared<TableProps>>, kept: rc<TableLayout>, saved: rc<RowCache<TableProps>>, width: number, at: number, focused: boolean): View {
    const p: constRef<TableProps> = shared.value
    const count = p.rows.length
    const body = Math.max(0, p.height - 2)
    let layout: rc<TableLayout> = kept
    let cache: rc<RowCache<TableProps>> = saved
    if (layout.columns != width) {
        layout.columns = width
        layout.widths = columnWidths(p, count > body ? width - 1 : width)
        cache.index = []
    }
    const t = theme()
    let head: View[] = [Text(" ")]
    for (let c = 0; c < p.columns.length; c++) {
        const on = c == layout.column
        const title = p.columns[c].title + (on ? (layout.asc ? " ↑" : " ↓") : "")
        head.push(Text(fitWidth(title, layout.widths[c], p.columns[c].align ?? "left"), { color: on ? t.primary : t.muted, bold: true }))
    }

    let rows: View[] = []
    let index: number[] = []
    let looks: number[] = []
    for (let i = layout.offset; i < Math.min(count, layout.offset + body); i++) {
        const look = rowLook(i == at, focused)
        const old = findRow<TableProps>(cache, i, look)
        rows.push(old >= 0 ? cache.views[old] : TableRow(p, layout.widths, layout.order[i], i, look))
        index.push(i)
        looks.push(look)
    }
    cache.index = index
    cache.look = looks
    cache.views = rows
    return Column({ width: width },
        Row({ gap: 1 }, ...head),
        Divider({ width: width }),
        drawScrollView({ width: width, height: body, total: count, offset: layout.offset }, rows))
}
