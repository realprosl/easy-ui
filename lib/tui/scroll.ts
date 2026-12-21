// Filas con su barra de desplazamiento.
import { theme } from "../theme"
import { ScrollViewProps } from "../props"
import { FILL, isFluid } from "../style"
import { View } from "../core/view"
import { Row, Fit } from "../components/layout"
import { Scrollbar } from "../components/labels"
export { Scrollbar } from "../components/labels"

export function drawScrollView(props: constRef<ScrollViewProps>, rows: View[]): View {
    const width = props.width ?? FILL
    if (props.total <= props.height) { return Fit({ width: width, height: props.height }, ...rows) }
    return Row({ gap: 0 },
        Fit({ width: isFluid(width) ? width : width - 1, height: props.height }, ...rows),
        Scrollbar({ total: props.total, visible: props.height, offset: props.offset }))
}
