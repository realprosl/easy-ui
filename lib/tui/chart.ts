// Gráficos con caracteres.
import { Color } from "../colors"
import { theme } from "../theme"
import { visibleWidth } from "../ansi"
import { View } from "../core/view"
import { Text } from "../components/text"
import { SparklineProps, BarChartProps, BarItem, ColumnChartProps } from "../props"
import { maxOf, minOf, shortNumber } from "../logic"
import { sized } from "./paint"
import { Row, Column, Fit } from "../components/layout"

const LEVELS = ["▁", "▂", "▃", "▄", "▅", "▆", "▇", "█"]
const VPARTS = [" ", "▁", "▂", "▃", "▄", "▅", "▆", "▇"]
const HPARTS = ["", "▏", "▎", "▍", "▌", "▋", "▊", "▉"]

/** Los últimos `width` valores en una línea: ▁▂▄▆█▆▃. */
export function drawSparkline(props: constRef<SparklineProps>): View {
    const all = props.values
    const color = props.color ?? theme().accent
    return sized(props.width, (columns: number): View => Spark(all, columns, color))
}

function Spark(all: number[], width: number, color: Color): View {
    const values = all.slice(Math.max(0, all.length - width))
    const low = minOf(values)
    const range = maxOf(values) - low
    let out = ""
    for (let i = 0; i < values.length; i++) {
        out += LEVELS[range > 0 ? Math.round((values[i] - low) / range * 7) : 0]
    }
    return Fit({ width: width, align: "right" }, Text(out, { color: color }))
}

/** Barras horizontales con etiqueta y valor: "cpu  ███████▍   72". */
export function drawBarChart(props: constRef<BarChartProps>): View {
    const items = props.items
    return sized(props.width, (columns: number): View => Bars(items, columns))
}

function Bars(items: BarItem[], width: number): View {
    const t = theme()
    let labelW = 0
    let valueW = 0
    let top = 0
    for (let i = 0; i < items.length; i++) {
        labelW = Math.max(labelW, visibleWidth(items[i].label))
        valueW = Math.max(valueW, shortNumber(items[i].value).length)
        top = Math.max(top, items[i].value)
    }
    const barW = Math.max(1, width - labelW - valueW - 2)
    const palette: Color[] = [t.primary, t.accent, t.success, t.warning, t.info, t.danger]
    let rows: View[] = []
    for (let i = 0; i < items.length; i++) {
        const exact = top > 0 ? Math.max(0, items[i].value) / top * barW : 0
        const full = Math.floor(exact)
        const bar = "█".repeat(full) + (full < barW ? HPARTS[Math.floor((exact - full) * 8)] : "")
        rows.push(Row({ gap: 1 },
            Fit({ width: labelW }, Text(items[i].label, { color: t.muted })),
            Fit({ width: barW }, Text(bar, { color: items[i].color ?? palette[i % palette.length] })),
            Text(shortNumber(items[i].value).padStart(valueW), { color: t.fg, bold: true })))
    }
    return Column({}, ...rows)
}

/** Barras verticales con precisión de 1/8. */
export function drawColumnChart(props: constRef<ColumnChartProps>): View {
    const top = maxOf(props.values)
    const height = props.height
    const color = props.color ?? theme().primary
    const bars = props.values.map((value: number): View => {
        const exact = top > 0 ? value / top * height : 0
        let cells: string[] = []
        for (let r = height - 1; r >= 0; r--) {
            if (exact >= r + 1) { cells.push("█") } else if (exact > r) { cells.push(VPARTS[Math.floor((exact - r) * 8)]) } else { cells.push(" ") }
        }
        return Text(cells.join("\n"), { color: color })
    })
    return Row({ gap: props.gap ?? 1 }, ...bars)
}
