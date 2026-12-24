// Lo que sabe hacer un renderizador: las piezas que no son iguales en todas las
// pantallas. `Terminal` (tui/renderer.ts) las pinta con caracteres y `Browser`
// (html/renderer.ts) con HTML. El resto de componentes se compone con ellas.
import { BgColor } from "../colors"
import { View } from "./view"
import { TextStyle, ParagraphProps, ColumnProps, RowProps, FitProps, SpreadProps, BoxProps, DividerProps, VDividerProps, ButtonProps, CheckboxProps, SwitchProps, SliderProps, RadioGroupProps, SelectProps, TextInputProps, TabsProps, ScrollViewProps, ListProps, LogViewProps, TableProps, TreeProps, ProgressBarProps, MeterProps, SpinnerProps, SparklineProps, BarChartProps, ColumnChartProps, LabelProps, AlertProps, FilePickerProps } from "../props"

export interface Renderer {
    /** "tui", "web"… La misma que devuelven los estilos. */
    surface(): string;
    /** Termina la pantalla. */
    quit(code: number): void;
    /** Lleva la pantalla a otra ruta del servidor. En el terminal de este equipo no hace nada. */
    go(path: string): void;
    /** Graba con el micrófono de quien mira la pantalla: ver `listen`. */
    listen(action: string): boolean;
    /** Abre una dirección en el equipo de quien la mira: ver `openUrl`. */
    open(url: string): boolean;

    // Texto y contenedores.
    text(value: constRef<string>, style: constRef<TextStyle>): View;
    paragraph(props: constRef<ParagraphProps>, value: string): View;
    empty(): View;
    lines(lines: string[]): View;
    column(props: constRef<ColumnProps>, children: constRef<View[]>): View;
    row(props: constRef<RowProps>, children: constRef<View[]>): View;
    fit(props: constRef<FitProps>, children: constRef<View[]>): View;
    screen(centered: boolean, children: constRef<View[]>): View;
    spread(props: constRef<SpreadProps>, left: View, right: View): View;
    surfaceOf(bg: BgColor, children: constRef<View[]>): View;
    tint(codes: string, children: constRef<View[]>): View;
    box(props: constRef<BoxProps>, children: constRef<View[]>): View;
    divider(props: constRef<DividerProps>): View;
    vdivider(props: constRef<VDividerProps>): View;
    layers(base: View, tops: constRef<View[]>): View;
    pressable(onPress: () => void, child: View): View;

    // Controles.
    button(props: constRef<ButtonProps>, children: View[]): View;
    checkbox(props: constRef<CheckboxProps>, label: View[]): View;
    toggle(props: constRef<SwitchProps>, label: View[]): View;
    slider(props: constRef<SliderProps>): View;
    radioGroup(props: constRef<RadioGroupProps>): View;
    select(props: constRef<SelectProps>): View;
    textInput(props: constRef<TextInputProps>): View;
    tabs(props: constRef<TabsProps>): View;
    filePicker(props: constRef<FilePickerProps>, children: View[]): View;

    // Datos.
    scrollView(props: constRef<ScrollViewProps>, rows: constRef<View[]>): View;
    list(props: constRef<ListProps>): View;
    logView(props: constRef<LogViewProps>): View;
    table(props: constRef<TableProps>): View;
    tree(props: constRef<TreeProps>): View;
    progressBar(props: constRef<ProgressBarProps>): View;
    meter(props: constRef<MeterProps>): View;
    spinner(props: constRef<SpinnerProps>): View;
    sparkline(props: constRef<SparklineProps>): View;
    barChart(props: constRef<BarChartProps>): View;
    columnChart(props: constRef<ColumnChartProps>): View;

    // Etiquetas y avisos.
    badge(props: constRef<LabelProps>, children: constRef<View[]>): View;
    pill(props: constRef<LabelProps>, children: constRef<View[]>): View;
    alert(props: constRef<AlertProps>, message: string): View;
}
