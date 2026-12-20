// Listas, tablas, árboles, progreso y gráficos.
import { theme, Variant, variantColor } from "../theme"
import { ScrollViewProps, ListProps, LogViewProps, TableProps, TreeProps, ProgressBarProps, MeterProps, GaugeProps, SpinnerProps, SparklineProps, BarChartProps, ColumnChartProps } from "../props"
import { clamp01, percentText } from "../logic"
import { View } from "../core/view"
import { activeRoot } from "../core/component"
import { Text } from "./text"
import { Column, Spread } from "./layout"

/** Las filas visibles con su barra de desplazamiento, si hace falta. */
export function ScrollView(props: ScrollViewProps, ...rows: View[]): View {
    return activeRoot().renderer[0].scrollView(props, rows)
}

/** Lista con selección y scroll. */
export function List(props: ListProps): View { return activeRoot().renderer[0].list(props) }

/** Texto que crece y sigue el final, como `tail -f`, mientras no te muevas. */
export function LogView(props: LogViewProps): View { return activeRoot().renderer[0].logView(props) }

/** Tabla: ↑/↓ selecciona, s cambia la columna de orden, S invierte. */
export function Table(props: TableProps): View { return activeRoot().renderer[0].table(props) }

/** Árbol: ↑/↓ mueve, →/← despliega y pliega, enter abre. Los nodos van aplanados,
 *  cada uno con su profundidad y en orden de recorrido. */
export function Tree(props: TreeProps): View { return activeRoot().renderer[0].tree(props) }

/** Barra de progreso suave: ██████▌░░░ 65%. */
export function ProgressBar(props: ProgressBarProps): View { return activeRoot().renderer[0].progressBar(props) }

/** Medidor segmentado: ▰▰▰▰▱▱▱▱. */
export function Meter(props: MeterProps): View { return activeRoot().renderer[0].meter(props) }

/** Etiqueta y valor arriba, y barra que cambia de color según umbrales. */
export function Gauge(props: GaugeProps): View {
    const v = clamp01(props.value)
    let variant: Variant = "success"
    if (v >= (props.warnAt ?? 0.7)) { variant = "warning" }
    if (v >= (props.dangerAt ?? 0.9)) { variant = "danger" }
    return Column({},
        Spread({ width: props.width },
            Text(props.label, { color: theme().fg }),
            Text(percentText(v), { color: variantColor(variant), bold: true })),
        ProgressBar({ value: v, width: props.width, variant: variant, showPercent: false }))
}

/** Spinner: mientras se muestre se anima solo, sin repetir nada más. */
export function Spinner(props: SpinnerProps): View { return activeRoot().renderer[0].spinner(props) }

/** Los últimos valores en una línea: ▁▂▄▆█▆▃. */
export function Sparkline(props: SparklineProps): View { return activeRoot().renderer[0].sparkline(props) }

/** Barras horizontales con etiqueta y valor: "cpu  ███████▍   72". */
export function BarChart(props: BarChartProps): View { return activeRoot().renderer[0].barChart(props) }

/** Barras verticales. */
export function ColumnChart(props: ColumnChartProps): View { return activeRoot().renderer[0].columnChart(props) }
