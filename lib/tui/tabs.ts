// Pestañas en el terminal.
import { visibleWidth } from "../ansi"
import { theme } from "../theme"
import { Key } from "../keys"
import { TabsProps } from "../props"
import { View } from "../core/view"
import { control, useFocus } from "../core/component"
import { Text } from "../components/text"
import { Row, Column, Fit } from "../components/layout"
import { sized } from "./paint"

function ignoreIndex(index: number): void {}

export function drawTabs(props: constRef<TabsProps>): View {
    const labels = props.labels
    const active = props.active
    const width = props.width
    const passive = props.onChange === undefined
    const onChange = props.onChange ?? ignoreIndex
    return control("Tabs", () => {
        const n = labels.length
        const focused = passive || useFocus((k: Key): boolean => {
            let next = -1
            if (k.name == "left") { next = (active + n - 1) % n }
            if (k.name == "right") { next = (active + 1) % n }
            if (k.name == "char" && !k.alt) { next = "123456789".indexOf(k.ch) }
            if (next < 0 || next >= n) { return false }
            if (next != active) { onChange(next) }
            return true
        })
        const t = theme()
        const on = focused ? t.primary : t.fg
        return sized(width, (columns: number): View => {
            const tabs = labels.map((label: string, i: number): View => Column({},
                Text(" " + label + " ", { color: i == active ? on : t.muted, bold: i == active }),
                Text((i == active ? "━" : "─").repeat(visibleWidth(label) + 2), { color: i == active ? on : t.subtle })))
            let used = 0
            for (let i = 0; i < n; i++) { used = used + visibleWidth(labels[i]) + 3 }
            const rest = Text("\n" + "─".repeat(Math.max(0, columns - used + 1)), { color: t.subtle })
            let cells: View[] = []
            for (let i = 0; i < n; i++) {
                cells.push(tabs[i])
                if (i < n - 1) { cells.push(Text(" \n─", { color: t.subtle })) }
            }
            return Fit({ width: columns }, Row({ gap: 0 }, ...cells, rest))
        })
    })
}

