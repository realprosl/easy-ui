// Contenedores: colocan a sus hijos. Las props van primero y los hijos después:
//
//   Column({ gap: 1 },
//       Text("Título"),
//       Row({ gap: 2 }, Button({ onPress: a }, Text("Sí")), Button({ onPress: b }, Text("No"))))
import { BgColor } from "../colors"
import { theme } from "../theme"
import { ColumnProps, RowProps, FitProps, CenterProps, SpreadProps, BoxProps, DividerProps, VDividerProps } from "../props"
import { View } from "../core/view"
import { activeRoot, screenColumns, screenRows } from "../core/component"

/** Apila los hijos en vertical. Los que no pintan nada no ocupan hueco. */
export function Column(props: ColumnProps, ...children: View[]): View {
    return activeRoot().renderer[0].column(props, children)
}

/** Coloca los hijos en horizontal. */
export function Row(props: RowProps, ...children: View[]): View {
    return activeRoot().renderer[0].row(props, children)
}

/** Ajusta los hijos (apilados) a un tamaño exacto: rellena o recorta. */
export function Fit(props: FitProps, ...children: View[]): View {
    return activeRoot().renderer[0].fit(props, children)
}

/** Centra los hijos en un área (por defecto, la pantalla). */
export function Center(props: CenterProps, ...children: View[]): View {
    if (props.width === undefined && props.height === undefined) { return activeRoot().renderer[0].screen(true, children) }
    return Fit({ width: props.width ?? screenColumns(), height: props.height ?? screenRows(), align: "center", valign: "middle" }, ...children)
}

/** Ocupa la pantalla entera, con los hijos apilados arriba. */
export function Screen(...children: View[]): View {
    return activeRoot().renderer[0].screen(false, children)
}

/** Un hijo a la izquierda y otro a la derecha, con el hueco en medio. */
export function Spread(props: SpreadProps, left: View, right: View): View {
    return activeRoot().renderer[0].spread(props, left, right)
}

/** Pone un fondo detrás de los hijos (apilados). */
export function Surface(bg: BgColor, ...children: View[]): View {
    return activeRoot().renderer[0].surfaceOf(bg, children)
}

/** Da color a los textos de dentro que no fijen el suyo. */
export function Tint(codes: string, ...children: View[]): View {
    return activeRoot().renderer[0].tint(codes, children)
}

/** Líneas ya hechas (con o sin ANSI), para dibujar algo a mano. */
export function Lines(lines: string[]): View { return activeRoot().renderer[0].lines(lines) }

/** Caja con borde; los hijos se apilan dentro. */
export function Box(props: BoxProps, ...children: View[]): View {
    return activeRoot().renderer[0].box(props, children)
}

/** Caja con el fondo `surface` del tema (tarjeta). */
export function Panel(props: BoxProps, ...children: View[]): View {
    return Box({ ...props, bg: props.bg ?? theme().surface }, ...children)
}

/** Línea horizontal, con etiqueta opcional: ──── Sección ────. */
export function Divider(props: DividerProps): View { return activeRoot().renderer[0].divider(props) }

/** Línea vertical, para separar columnas en un Row. */
export function VDivider(props: VDividerProps): View { return activeRoot().renderer[0].vdivider(props) }

/**
 * Pone capas encima del primer hijo: diálogos (`Modal`, centrados y con lo de
 * detrás atenuado), `Toasts` o cualquier otra vista. Mide lo que el primero.
 */
export function Layers(base: View, ...tops: View[]): View {
    return activeRoot().renderer[0].layers(base, tops)
}

/**
 * Hace que se pueda pulsar con el ratón en la web. En el terminal no cambia nada:
 * dale también una tecla con `useKey`, o usa `Button`.
 */
export function Pressable(onPress: () => void, child: View): View {
    return activeRoot().renderer[0].pressable(onPress, child)
}

/**
 * Reparte `total` columnas según pesos ([1, 2] → un tercio y dos tercios),
 * descontando `gap` entre columnas. Para dar anchos a los hijos de un Row.
 */
export function split(total: number, weights: number[], gap: number = 1): number[] {
    let sum = 0
    for (let i = 0; i < weights.length; i++) { sum = sum + weights[i] }
    const avail = Math.max(0, total - gap * (weights.length - 1))
    let out: number[] = []
    let used = 0
    for (let i = 0; i < weights.length; i++) {
        const w = i == weights.length - 1 ? avail - used : Math.floor(avail * weights[i] / sum)
        out.push(w)
        used = used + w
    }
    return out
}
