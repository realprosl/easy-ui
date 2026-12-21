// Listas y texto con scroll en el terminal.
import { visibleWidth } from "../ansi"
import { theme } from "../theme"
import { Key } from "../keys"
import { View } from "../core/view"
import { control, useFocus, useSignal, useRef, share, Shared } from "../core/component"
import { Text } from "../components/text"
import { Row, Column, Fit, Surface } from "../components/layout"
import { Scrollbar, drawScrollView } from "./scroll"
import { ScrollViewProps, ListProps, LogViewProps } from "../props"
import { scrollInto, navigate } from "../logic"
import { FILL } from "../style"
import { sized } from "./paint"

/**
 * Las filas ya creadas, para no rehacer las que no cambian: al mover la
 * selección solo cambian dos. `from` identifica los datos de los que salieron.
 */
export class RowCache<P> {
    from: rc<Shared<P>>
    index: number[] = []
    look: number[] = []
    views: View[] = []
    columns: number = -1

    constructor(from: rc<Shared<P>>) {
        this.from = from
    }
}

/** Posición en `cache` de la fila `i` con ese aspecto, o -1. */
export function findRow<P>(cache: constRef<RowCache<P>>, i: number, look: number): number {
    // Las filas guardadas son consecutivas.
    if (cache.index.length == 0) { return -1 }
    const at = i - cache.index[0]
    return at >= 0 && at < cache.index.length && cache.look[at] == look ? at : -1
}

/** Aspecto de una fila: 0 normal, 1 elegida, 2 elegida y con foco. */
export function rowLook(selected: boolean, focused: boolean): number {
    if (!selected) { return 0 }
    return focused ? 2 : 1
}

function ignoreIndex(index: number): void {}

interface ListItemProps {
    label: string;
    detail: string;
    /** "", "◉ " o "○ ". */
    check: string;
    width: number;
    selected: boolean;
    focused: boolean;
}

function ListItem(props: ListItemProps): View {
    const t = theme()
    const sel = props.selected
    const detailW = props.detail == "" ? 0 : visibleWidth(props.detail) + 1
    const line = Row({ gap: 0 },
        Fit({ width: props.width - detailW }, Row({ gap: 0 },
            Text(sel ? "▌ " : "  ", { color: props.focused ? t.primary : t.muted }),
            Text(props.check, { color: props.check == "◉ " ? t.success : t.subtle }),
            Text(props.label, { color: sel ? t.fg : t.muted, bold: sel && props.focused }))),
        Text(props.detail == "" ? "" : " " + props.detail, { color: t.subtle }))
    return sel ? Surface(t.selection, line) : line
}

export function drawList(props: constRef<ListProps>): View {
    const shared = share<ListProps>(props)
    return control("List", () => {
        const p: constRef<ListProps> = shared.value
        const count = p.items.length
        const height = p.height
        const selected = useSignal<number>(0)
        const at = Math.max(0, Math.min(selected.get(), count - 1))
        let scroll: rc<Shared<number>> = useRef<Shared<number>>(share<number>(0))
        const offset = scrollInto(at, scroll.value, height)
        scroll.value = offset

        const focused = useFocus((k: Key): boolean => {
            const h: constRef<ListProps> = shared.value
            const next = navigate(k, at, count, height)
            if (next >= 0) {
                if (next != at) {
                    selected.set(next)
                    const onSelect = h.onSelect ?? ignoreIndex
                    onSelect(next)
                }
                return true
            }
            if (k.name == "enter" && count > 0) {
                const onActivate = h.onActivate ?? ignoreIndex
                onActivate(at)
                return true
            }
            if (k.name == "space" && h.onToggle !== undefined && count > 0) {
                const onToggle = h.onToggle
                onToggle(at)
                return true
            }
            return false
        })

        const empty: rc<RowCache<ListProps>> = new RowCache<ListProps>(shared)
        const kept: rc<RowCache<ListProps>> = useRef<RowCache<ListProps>>(empty)
        return sized(p.width, (columns: number): View => Rows(shared, kept, columns, at, offset, focused))
    })
}

// Las filas visibles, en `columns` columnas.
function Rows(shared: rc<Shared<ListProps>>, kept: rc<RowCache<ListProps>>, columns: number, at: number, offset: number, focused: boolean): View {
    const p: constRef<ListProps> = shared.value
    const count = p.items.length
    const height = p.height
    let cache: rc<RowCache<ListProps>> = kept
    if (cache.from != shared || cache.columns != columns) { cache.index = []; cache.from = shared; cache.columns = columns }
    const width = count > height ? columns - 1 : columns
    const details: string[] = p.details ?? []
    const checked: boolean[] = p.checked ?? []
    const boxes = p.checked !== undefined
    let rows: View[] = []
    let index: number[] = []
    let looks: number[] = []
    for (let i = offset; i < Math.min(count, offset + height); i++) {
        const look = rowLook(i == at, focused)
        const old = findRow<ListProps>(cache, i, look)
        rows.push(old >= 0 ? cache.views[old] : ListItem({
            label: p.items[i], detail: i < details.length ? details[i] : "",
            check: boxes ? (i < checked.length && checked[i] ? "◉ " : "○ ") : "",
            width: width, selected: i == at, focused: focused
        }))
        index.push(i)
        looks.push(look)
    }
    cache.index = index
    cache.look = looks
    cache.views = rows
    return drawScrollView({ width: columns, height: height, total: count, offset: offset }, rows)
}

export function drawLogView(props: constRef<LogViewProps>): View {
    const shared = share<LogViewProps>(props)
    return control("LogView", () => {
        const p: constRef<LogViewProps> = shared.value
        const height = p.height
        const last = Math.max(0, p.lines.length - height)
        // -1 = sigue el final.
        const at = useSignal<number>(-1)
        const offset = at.get() < 0 ? last : Math.min(at.get(), last)
        useFocus((k: Key): boolean => {
            let next = navigate(k, offset, last + 1, height)
            if (next < 0) { return false }
            at.set(next >= last ? -1 : next)
            return true
        })
        const rows = p.lines.slice(offset, offset + height).map((line: string): View => Text(line))
        return drawScrollView({ width: p.width ?? FILL, height: height, total: p.lines.length, offset: offset }, rows)
    })
}
