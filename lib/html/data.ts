// Listas, tablas, árboles, progreso y gráficos en la web.
import { theme, Variant, variantColor, variantBg } from "../theme"
import { Key } from "../keys"
import { parseInt } from "estatic:number"
import { Color } from "../colors"
import { ScrollViewProps, ListProps, LogViewProps, TableProps, TreeProps, TreeNode, ProgressBarProps, MeterProps, SpinnerProps, SparklineProps, BarChartProps, BarItem, ColumnChartProps, LabelProps, AlertProps } from "../props"
import { FILL } from "../style"
import { navigate, sortedOrder, hasChildren, parentOf, pathTo, expandedAt, visibleNodes, clamp01, percentText, maxOf, minOf, shortNumber, variantIcon } from "../logic"
import { View } from "../core/view"
import { control, useFocus, useOwnFocus, useEvent, useSignal, useEffect, share } from "../core/component"
import { Text } from "../components/text"
import { element, rawElement, widen } from "./element"
import { escapeHtml, ansiToHtml, codesToCss } from "./css"

const none: string[] = []
const noViews: View[] = []
function ignoreIndex(index: number): void {}
function ignoreRow(row: string[]): void {}

// Con más filas que estas solo se mandan las de alrededor de la elegida.
const WINDOW = 400

function heightCss(rows: number): string { return "height:calc(var(--ui-row)*" + numberToString(rows) + ");" }

// Dónde empieza lo que se manda, para que la elegida quede hacia el centro.
function windowStart(at: number, count: number): number {
    if (count <= WINDOW) { return 0 }
    return Math.max(0, Math.min(count - WINDOW, at - WINDOW / 2))
}

// "… 600 más", que al pulsarlo lleva allí.
function More(count: number, press: string, to: number): View {
    return rawElement("div", "ui-item ui-more", "", ["data-click", press, "data-value", numberToString(to)], "… " + numberToString(count) + " más")
}

function frame(classes: string, height: number, width: number, role: string, focus: string, at: number, rows: View[]): View {
    return widen(element("div", "ui-scroll " + classes, heightCss(height), ["role", role, "tabindex", "0", "data-keys", "", "data-f", focus, "data-at", numberToString(at)], rows), width)
}

export function webScrollView(props: constRef<ScrollViewProps>, rows: constRef<View[]>): View {
    return widen(element("div", "ui-col ui-scroll", heightCss(props.height), none, rows), props.width ?? FILL)
}

function Item(label: string, detail: string, box: string, marked: boolean, selected: boolean, index: number, press: string, toggle: string): View {
    const n = numberToString(index)
    let parts: View[] = []
    if (box != "") { parts.push(element("input", "", "", ["type", "checkbox", "tabindex", "-1", "data-click", toggle, "data-value", n, ...(marked ? ["checked", ""] : none)], noViews)) }
    parts.push(rawElement("span", "ui-grow", "", none, ansiToHtml(label)))
    if (detail != "") { parts.push(rawElement("span", "ui-detail", "", none, ansiToHtml(detail))) }
    return element("div", "ui-item", "", ["role", "option", "aria-selected", selected ? "true" : "false", "data-click", press, "data-value", n], parts)
}

export function webList(props: constRef<ListProps>): View {
    const shared = share<ListProps>(props)
    return control("List", () => {
        const p: constRef<ListProps> = shared.value
        const count = p.items.length
        const height = p.height
        const selected = useSignal<number>(0)
        const at = Math.max(0, Math.min(selected.get(), count - 1))
        const go = (next: number): void => {
            if (next == at) { return }
            selected.set(next)
            const onSelect = shared.value.onSelect ?? ignoreIndex
            onSelect(next)
        }
        const open = (): void => {
            if (count == 0) { return }
            const onActivate = shared.value.onActivate ?? ignoreIndex
            onActivate(at)
        }
        const mark = (i: number): void => {
            const onToggle = shared.value.onToggle ?? ignoreIndex
            if (i < count) { onToggle(i) }
        }
        useFocus((k: Key): boolean => {
            const next = navigate(k, at, count, height)
            if (next >= 0) { go(next); return true }
            if (k.name == "enter") { open(); return true }
            if (k.name == "space" && shared.value.onToggle !== undefined) { mark(at); return true }
            return false
        })
        // Un clic elige, y otro sobre la elegida la abre.
        const press = useEvent((text: string): void => {
            const i = parseInt(text)
            if (i < 0 || i >= count) { return }
            if (i == at) { open() } else { go(i) }
        })
        const toggle = useEvent((text: string): void => { mark(parseInt(text)) })
        const details: string[] = p.details ?? none
        const noChecks: boolean[] = []
        const checked: boolean[] = p.checked ?? noChecks
        const boxes = p.checked !== undefined ? "x" : ""
        const start = windowStart(at, count)
        const end = Math.min(count, start + WINDOW)
        let rows: View[] = start > 0 ? [More(start, press, start - 1)] : []
        for (let i = start; i < end; i++) {
            rows.push(Item(p.items[i], i < details.length ? details[i] : "", boxes, i < checked.length && checked[i], i == at, i, press, toggle))
        }
        if (end < count) { rows.push(More(count - end, press, end)) }
        return frame("ui-list", height, p.width ?? FILL, "listbox", useOwnFocus(), at, rows)
    })
}

export function webLogView(props: constRef<LogViewProps>): View {
    const height = props.height
    const width = props.width ?? FILL
    const shown = props.lines.length > 2000 ? props.lines.slice(props.lines.length - 2000) : props.lines
    const text = shown.map((line: string): string => "<div>" + ansiToHtml(line == "" ? " " : line) + "</div>").join("")
    return widen(rawElement("div", "ui-scroll ui-log", "height:calc(var(--ui-line)*" + numberToString(height) + ");", ["data-follow", "", "tabindex", "0"], text), width)
}

function cellHtml(tag: string, text: string, align: string): string {
    return "<" + tag + (align == "left" ? "" : " style=\"text-align:" + align + "\"") + ">" + ansiToHtml(text) + "</" + tag + ">"
}

export function webTable(props: constRef<TableProps>): View {
    const shared = share<TableProps>(props)
    return control("Table", () => {
        const p: constRef<TableProps> = shared.value
        const count = p.rows.length
        const columns = p.columns.length
        const body = Math.max(1, p.height - 2)
        const selected = useSignal<number>(0)
        const sortColumn = useSignal<number>(-1)
        const sortAsc = useSignal<boolean>(true)
        const at = Math.max(0, Math.min(selected.get(), count - 1))
        const column = sortColumn.get()
        const asc = sortAsc.get()
        const order = sortedOrder(p.rows, column, asc)
        const open = (): void => {
            const onActivate = shared.value.onActivate ?? ignoreRow
            if (count > 0) { onActivate(shared.value.rows[order[at]]) }
        }
        const sortBy = (c: number): void => {
            sortAsc.set(c == column ? !asc : true)
            sortColumn.set(c)
        }
        useFocus((k: Key): boolean => {
            const next = navigate(k, at, count, body)
            if (next >= 0) { selected.set(next); return true }
            if (k.name == "enter") { open(); return true }
            if (k.name == "char" && k.ch == "s") { sortColumn.set(column + 1 >= columns ? 0 : column + 1); sortAsc.set(true); return true }
            if (k.name == "char" && k.ch == "S") { if (column >= 0) { sortAsc.set(!asc) } return true }
            return false
        })
        const press = useEvent((text: string): void => {
            const i = parseInt(text)
            if (i < 0 || i >= count) { return }
            if (i == at) { open() } else { selected.set(i) }
        })
        const sort = useEvent((text: string): void => {
            const c = parseInt(text)
            if (c >= 0 && c < columns) { sortBy(c) }
        })
        if (p.onHighlight !== undefined && count > 0) {
            const onHighlight = p.onHighlight
            const row = p.rows[order[at]]
            useEffect(() => { onHighlight(row) }, row)
        } else {
            useEffect(() => {}, [])
        }

        let head = ""
        for (let c = 0; c < columns; c++) {
            const mark = c != column ? "none" : (asc ? "ascending" : "descending")
            const fixed = p.columns[c].width ?? 0
            head += "<th aria-sort=\"" + mark + "\" data-click=\"" + sort + "\" data-value=\"" + numberToString(c) + "\" style=\"text-align:" + (p.columns[c].align ?? "left") + (fixed > 0 ? ";width:" + numberToString(fixed) + "ch" : "") + "\">" + escapeHtml(p.columns[c].title) + "</th>"
        }
        const start = windowStart(at, count)
        const end = Math.min(count, start + WINDOW)
        const more = (n: number, to: number): string => "<tr class=\"ui-more\" data-click=\"" + press + "\" data-value=\"" + numberToString(to) + "\"><td colspan=\"" + numberToString(columns) + "\">… " + numberToString(n) + " más</td></tr>"
        let rows = start > 0 ? more(start, start - 1) : ""
        for (let i = start; i < end; i++) {
            const row: constRef<string[]> = p.rows[order[i]]
            let cells = ""
            for (let c = 0; c < columns; c++) { cells += cellHtml("td", c < row.length ? row[c] : "", p.columns[c].align ?? "left") }
            rows += "<tr aria-selected=\"" + (i == at ? "true" : "false") + "\" data-click=\"" + press + "\" data-value=\"" + numberToString(i) + "\">" + cells + "</tr>"
        }
        if (end < count) { rows += more(count - end, end) }
        const html = "<thead><tr>" + head + "</tr></thead><tbody>" + rows + "</tbody>"
        return frame("ui-table", body + 1, p.width ?? FILL, "grid", useOwnFocus(), at, [rawElement("table", "", "", none, html)])
    })
}

function Branch(node: TreeNode, icon: string, selected: boolean, index: number, press: string): View {
    return element("div", "ui-item", "padding-left:calc(" + numberToString(node.depth) + "*1.25rem + .5rem);", ["role", "treeitem", "aria-selected", selected ? "true" : "false", "data-click", press, "data-value", numberToString(index)], [
        rawElement("span", "ui-twist", "", none, icon),
        rawElement("span", "ui-grow", "", none, ansiToHtml(node.label))])
}

function ignorePath(path: string[]): void {}

export function webTree(props: constRef<TreeProps>): View {
    const shared = share<TreeProps>(props)
    return control("Tree", () => {
        const p: constRef<TreeProps> = shared.value
        const height = p.height
        const selected = useSignal<number>(0)
        const noToggles: number[] = []
        const toggled = useSignal<number[]>(noToggles)
        const changed = toggled.get()
        const visible = visibleNodes(p.nodes, changed)
        const at = Math.max(0, visible.indexOf(selected.get()))
        const count = visible.length
        const toggle = (i: number): void => {
            const kept = changed.filter((n: number): boolean => n != i)
            toggled.set(kept.length == changed.length ? [...kept, i] : kept)
        }
        const open = (i: number): void => {
            const onActivate = shared.value.onActivate ?? ignorePath
            if (hasChildren(shared.value.nodes, i)) { toggle(i) } else { onActivate(pathTo(shared.value.nodes, i)) }
        }
        useFocus((k: Key): boolean => {
            if (count == 0) { return false }
            const nodes: constRef<TreeNode[]> = shared.value.nodes
            const next = navigate(k, at, count, height)
            if (next >= 0) { selected.set(visible[next]); return true }
            const i = visible[at]
            const branch = hasChildren(nodes, i)
            const spread = branch && expandedAt(nodes, changed, i)
            if (k.name == "right" || (k.name == "char" && k.ch == "l")) {
                if (spread) { selected.set(i + 1) } else if (branch) { toggle(i) }
                return true
            }
            if (k.name == "left" || (k.name == "char" && k.ch == "h")) {
                const up = parentOf(nodes, i)
                if (spread) { toggle(i) } else if (up >= 0) { selected.set(up) }
                return true
            }
            if (k.name == "enter" || k.name == "space") { open(i); return true }
            return false
        })
        // Una rama se pliega con un clic; una hoja, con el segundo se abre.
        const press = useEvent((text: string): void => {
            const i = parseInt(text)
            if (i < 0 || i >= shared.value.nodes.length) { return }
            if (hasChildren(shared.value.nodes, i) || i == visible[at]) { open(i) }
            selected.set(i)
        })
        const rows = visible.map((i: number, r: number): View => Branch(shared.value.nodes[i], hasChildren(shared.value.nodes, i) ? (expandedAt(shared.value.nodes, changed, i) ? "▾" : "▸") : "•", r == at, i, press))
        return frame("ui-tree", height, p.width ?? FILL, "tree", useOwnFocus(), at, rows)
    })
}

// ── Progreso y gráficos ─────────────────────────────────────────────────

function percentOf(value: number): string { return numberToString(Math.round(clamp01(value) * 1000) / 10) + "%" }

export function webProgressBar(props: constRef<ProgressBarProps>): View {
    const v = clamp01(props.value)
    const color = codesToCss(props.color ?? variantColor(props.variant ?? "primary"))
    const bar = rawElement("div", "ui-bar", color, ["role", "progressbar", "aria-valuenow", numberToString(Math.round(v * 100)), "aria-valuemin", "0", "aria-valuemax", "100"], "<i style=\"width:" + percentOf(v) + "\"></i>")
    const label: View[] = (props.showPercent ?? true) ? [Text(percentText(v), { color: theme().muted })] : noViews
    return widen(element("div", "ui-progress", "", none, [bar, ...label]), props.width ?? FILL)
}

export function webMeter(props: constRef<MeterProps>): View {
    const segments = props.segments ?? 10
    const on = Math.round(clamp01(props.value) * segments)
    return rawElement("span", "ui-meter", codesToCss(variantColor(props.variant ?? "primary")), ["role", "img", "aria-label", percentText(props.value)],
        "<i class=\"on\"></i>".repeat(on) + "<i></i>".repeat(segments - on))
}

// Lo mueve el navegador: no gasta nada en el programa.
export function webSpinner(props: constRef<SpinnerProps>): View {
    const label = props.label ?? ""
    const ring = rawElement("span", "ui-spinner", codesToCss(variantColor(props.variant ?? "primary")), ["role", "status"], "")
    return element("span", "ui-row ui-middle", "gap:.5rem;", none, label == "" ? [ring] : [ring, Text(label)])
}

export function webSparkline(props: constRef<SparklineProps>): View {
    const asked = props.width ?? FILL
    const keep = asked > 0 ? asked : 200
    const values = props.values.slice(Math.max(0, props.values.length - keep))
    const low = minOf(values)
    const range = maxOf(values) - low
    const last = Math.max(1, values.length - 1)
    const points = values.map((v: number, i: number): string =>
        numberToString(Math.round(i / last * 1000) / 10) + "," + numberToString(Math.round((range > 0 ? 18 - (v - low) / range * 16 : 18) * 10) / 10)).join(" ")
    return widen(rawElement("span", "ui-spark", codesToCss(props.color ?? theme().accent), none,
        "<svg viewBox=\"0 0 100 20\" preserveAspectRatio=\"none\" aria-hidden=\"true\"><polyline points=\"" + points + "\"/></svg>"), asked)
}

export function webBarChart(props: constRef<BarChartProps>): View {
    const t = theme()
    const palette: Color[] = [t.primary, t.accent, t.success, t.warning, t.info, t.danger]
    const top = maxOf(props.items.map((item: BarItem): number => item.value))
    const rows = props.items.map((item: BarItem, i: number): string => {
        const color = codesToCss(item.color ?? palette[i % palette.length])
        const size = top > 0 ? percentOf(Math.max(0, item.value) / top) : "0%"
        return "<span>" + ansiToHtml(item.label) + "</span><div class=\"ui-bar\" style=\"" + color + "\"><i style=\"width:" + size + "\"></i></div><b>" + shortNumber(item.value) + "</b>"
    }).join("")
    return widen(rawElement("div", "ui-bars", "", none, rows), props.width ?? FILL)
}

export function webColumnChart(props: constRef<ColumnChartProps>): View {
    const top = maxOf(props.values)
    const bars = props.values.map((v: number): string => "<i style=\"height:" + (top > 0 ? percentOf(v / top) : "0%") + "\" title=\"" + shortNumber(v) + "\"></i>").join("")
    return rawElement("div", "ui-columns", codesToCss(props.color ?? theme().primary) + "height:calc(var(--ui-line)*" + numberToString(props.height) + ");", ["role", "img"], bars)
}

// ── Etiquetas y avisos ──────────────────────────────────────────────────

function labelCss(variant: Variant): string { return codesToCss("" + variantBg(variant) + theme().onAccent) }

export function webBadge(props: constRef<LabelProps>, round: boolean, children: constRef<View[]>): View {
    return element("span", round ? "ui-badge ui-pill" : "ui-badge", labelCss(props.variant ?? "primary"), none, children)
}

export function webAlert(props: constRef<AlertProps>, message: string): View {
    const variant = props.variant ?? "info"
    const title = props.title ?? ""
    const color = variantColor(variant)
    const text = rawElement("div", "ui-paragraph", title == "" ? "" : "color:var(--ui-muted);", none, ansiToHtml(message))
    const body: View[] = title == "" ? [text] : [Text(title, { color: color, bold: true }), text]
    return widen(element("div", "ui-alert", codesToCss(color).replace("color:", "border-color:"), ["role", variant == "danger" ? "alert" : "status"], [
        Text(variantIcon(variant), { color: color }),
        element("div", "ui-col ui-grow", "", none, body)]), props.width ?? FILL)
}
