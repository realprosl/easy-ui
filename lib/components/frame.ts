// Cabeceras, barras de estado, rutas y listas de clave y valor.
import { visibleWidth } from "../ansi"
import { theme } from "../theme"
import { HeaderProps, StatusBarProps, BreadcrumbProps, KeyValueProps } from "../props"
import { FILL } from "../style"
import { View } from "../core/view"
import { Text } from "./text"
import { Row, Column, Fit, Spread, Surface } from "./layout"

/** Barra superior: título a la izquierda e hijos a la derecha. */
export function Header(props: HeaderProps, ...right: View[]): View {
    const t = theme()
    return Surface(t.surface, Spread({ width: props.width },
        Row({ gap: 0 }, Text(" ◆ ", { color: t.primary, bold: true }), Text(props.title, { color: t.fg, bold: true })),
        Row({ gap: 0 }, Row({ gap: 1 }, ...right), Text(" "))))
}

// Los segmentos de una barra, separados con "│".
function segments(items: View[]): View {
    const subtle = theme().subtle
    return Row({ gap: 0 }, ...items.map((item: View, i: number): View =>
        i == 0 ? item : Row({ gap: 0 }, Text(" │ ", { color: subtle }), item)))
}

/** Barra inferior: los hijos son los segmentos de la izquierda. */
export function StatusBar(props: StatusBarProps, ...left: View[]): View {
    const right: View[] = props.right ?? []
    return Surface(theme().surface, Spread({ width: props.width },
        Row({ gap: 0 }, Text(" "), segments(left)),
        Row({ gap: 0 }, segments(right), Text(" "))))
}

/** Ruta: inicio › ajustes › red (el último resaltado). */
export function Breadcrumb(props: BreadcrumbProps): View {
    const t = theme()
    const last = props.items.length - 1
    const parts = props.items.map((item: string, i: number): View => Row({ gap: 0 },
        Text(i > 0 ? " › " : "", { color: t.subtle }),
        Text(item, { color: i == last ? t.fg : t.muted, bold: i == last })))
    const row = Row({ gap: 0 }, ...parts)
    const width = props.width ?? 0
    return width > 0 ? Fit({ width: width }, row) : row
}

/** Lista de clave y valor alineados. */
export function KeyValue(props: KeyValueProps): View {
    const t = theme()
    let keyWidth = props.keyWidth ?? 0
    if (keyWidth == 0) {
        for (let i = 0; i < props.pairs.length; i++) { keyWidth = Math.max(keyWidth, visibleWidth(props.pairs[i][0])) }
    }
    const kw = keyWidth
    const rows = props.pairs.map((pair: string[]): View => Row({ gap: 2 },
        Fit({ width: kw }, Text(pair[0], { color: t.muted })),
        Text(pair[1], { color: t.fg })))
    return Column({ width: props.width ?? FILL }, ...rows)
}

