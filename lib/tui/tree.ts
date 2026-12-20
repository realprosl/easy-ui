// Árbol plegable en el terminal, con guías.
import { theme } from "../theme"
import { Key } from "../keys"
import { View } from "../core/view"
import { control, useFocus, useSignal, useRef, share, Shared } from "../core/component"
import { Text } from "../components/text"
import { TreeProps, TreeNode } from "../props"
import { navigate, scrollInto, hasChildren, parentOf, pathTo, guides, expandedAt, visibleNodes } from "../logic"
import { Row, Fit, Surface } from "../components/layout"
import { drawScrollView } from "./scroll"
import { sized } from "./paint"

function ignorePath(path: string[]): void {}

export function drawTree(props: constRef<TreeProps>): View {
    const shared = share<TreeProps>(props)
    return control("Tree", () => {
        const p: constRef<TreeProps> = shared.value
        const height = p.height
        const selected = useSignal<number>(0)
        const none: number[] = []
        // Nodos que no están como decía `expanded`.
        const toggled = useSignal<number[]>(none)
        const changed = toggled.get()
        const visible = visibleNodes(p.nodes, changed)
        let pos = 0
        for (let i = 0; i < visible.length; i++) {
            if (visible[i] == selected.get()) { pos = i }
        }
        const at = pos
        const count = visible.length
        let scroll: rc<Shared<number>> = useRef<Shared<number>>(share<number>(0))
        const offset = scrollInto(at, scroll.value, height)
        scroll.value = offset

        const toggle = (i: number) => {
            let kept = changed.filter((n: number): boolean => n != i)
            if (kept.length == changed.length) { kept.push(i) }
            toggled.set(kept)
        }
        const focused = useFocus((k: Key): boolean => {
            if (count == 0) { return false }
            const nodes: constRef<TreeNode[]> = shared.value.nodes
            const next = navigate(k, at, count, height)
            if (next >= 0) { selected.set(visible[next]); return true }
            const i = visible[at]
            const branch = hasChildren(nodes, i)
            const open = branch && expandedAt(nodes, changed, i)
            if (k.name == "right" || (k.name == "char" && k.ch == "l")) {
                if (open) { selected.set(i + 1) } else if (branch) { toggle(i) }
                return true
            }
            if (k.name == "left" || (k.name == "char" && k.ch == "h")) {
                const up = parentOf(nodes, i)
                if (open) { toggle(i) } else if (up >= 0) { selected.set(up) }
                return true
            }
            if (k.name == "enter" || k.name == "space") {
                const onActivate = shared.value.onActivate ?? ignorePath
                if (branch) { toggle(i) } else { onActivate(pathTo(nodes, i)) }
                return true
            }
            return false
        })

        return sized(p.width, (columns: number): View => {
            const p: constRef<TreeProps> = shared.value
            const t = theme()
            const width = count > height ? columns - 1 : columns
            let rows: View[] = []
            for (let r = offset; r < Math.min(count, offset + height); r++) {
                const i = visible[r]
                const sel = r == at
                const branch = hasChildren(p.nodes, i)
                const icon = branch ? (expandedAt(p.nodes, changed, i) ? "▾ " : "▸ ") : "• "
                const line = Fit({ width: width }, Row({ gap: 0 },
                    Text(" " + guides(p.nodes, i), { color: t.subtle }),
                    Text(icon, { color: branch ? t.accent : t.subtle }),
                    Text(p.nodes[i].label, { color: sel || branch ? t.fg : t.muted, bold: sel && focused })))
                rows.push(sel ? Surface(focused ? t.selection : t.surface, line) : line)
            }
            return drawScrollView({ width: columns, height: height, total: count, offset: offset }, rows)
        })
    })
}
