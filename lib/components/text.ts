// Texto: la pieza de la que sale todo lo que se ve.
import { theme } from "../theme"
import { TextStyle, ParagraphProps } from "../props"
import { View } from "../core/view"
import { control, activeRoot } from "../core/component"

/** Texto con estilo. Una línea, o varias si lleva "\n"; con `wrap`, se ajusta al sitio. */
export function Text(value: string, style: TextStyle = {}): View {
    return activeRoot().renderer[0].text(value, style)
}

/**
 * Texto reactivo: se suscribe a las señales que lea `value` y se actualiza solo,
 * sin volver a ejecutar el componente que lo contiene:
 *
 *   Text(() => `Total: ${total.get()}`)
 */
export function Text(value: () => string, style: TextStyle = {}): View {
    return control("Text", () => activeRoot().renderer[0].text(value(), style))
}

/** Título en negrita con el color principal del tema. */
export function Heading(value: string): View {
    return Text(value, { color: theme().primary, bold: true })
}

/** Texto secundario, atenuado. */
export function Muted(value: string): View {
    return Text(value, { color: theme().muted })
}

/** Texto con ajuste de línea por palabras. */
export function Paragraph(props: ParagraphProps, value: string): View {
    return activeRoot().renderer[0].paragraph(props, value)
}

/** No ocupa nada: para los componentes que a veces no muestran nada. */
export function Empty(): View { return activeRoot().renderer[0].empty() }
