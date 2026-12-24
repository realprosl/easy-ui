// El renderizador de terminal: cada pieza, con caracteres y ANSI.
import { BgColor } from "../colors"
import { TextStyle, ParagraphProps, ColumnProps, RowProps, FitProps, SpreadProps, BoxProps, DividerProps, VDividerProps, ButtonProps, CheckboxProps, SwitchProps, SliderProps, RadioGroupProps, SelectProps, TextInputProps, TabsProps, ScrollViewProps, ListProps, LogViewProps, TableProps, TreeProps, ProgressBarProps, MeterProps, SpinnerProps, SparklineProps, BarChartProps, ColumnChartProps, LabelProps, AlertProps, FilePickerProps } from "../props"
import { View } from "../core/view"
import { screenColumns, screenRows } from "../core/component"
import { drawText, drawParagraph, drawEmpty } from "./text"
import { drawLines, drawColumn, drawRow, drawFit, drawSpread, drawTint, drawBox, drawDivider, drawVDivider, drawLayers } from "./layout"
import { drawSurface } from "./surface"
import { dress } from "./look"
import { drawButton } from "./button"
import { drawCheckbox, drawSwitch, drawSlider, drawRadioGroup, drawSelect } from "./field"
import { drawTextInput } from "./input"
import { drawTabs } from "./tabs"
import { drawScrollView } from "./scroll"
import { drawList, drawLogView } from "./list"
import { drawTable } from "./table"
import { drawTree } from "./tree"
import { drawProgressBar, drawMeter, drawSpinner } from "./progress"
import { drawSparkline, drawBarChart, drawColumnChart } from "./chart"
import { drawBadge, drawPill, drawAlert } from "./label"

function nowhere(path: string): void {}
function deaf(action: string): boolean { return false }

export class Terminal {
    leave: (code: number) => void
    travel: (path: string) => void = nowhere
    hear: (action: string) => boolean = deaf
    visit: (url: string) => boolean = deaf

    constructor(leave: (code: number) => void) {
        this.leave = leave
    }

    surface(): string { return "tui" }
    quit(code: number): void { this.leave(code) }
    go(path: string): void { const travel = this.travel; travel(path) }
    listen(action: string): boolean { const hear = this.hear; return hear(action) }
    open(url: string): boolean { const visit = this.visit; return visit(url) }

    text(value: constRef<string>, style: constRef<TextStyle>): View { return drawText(value, style) }
    paragraph(props: constRef<ParagraphProps>, value: string): View { return drawParagraph(props, value) }
    empty(): View { return drawEmpty() }
    lines(lines: string[]): View { return drawLines(lines) }
    column(props: constRef<ColumnProps>, children: constRef<View[]>): View { return drawColumn(props, children) }
    row(props: constRef<RowProps>, children: constRef<View[]>): View { return drawRow(props, children) }
    fit(props: constRef<FitProps>, children: constRef<View[]>): View { return drawFit(props, children) }
    screen(centered: boolean, children: constRef<View[]>): View {
        if (centered) { return drawFit({ width: screenColumns(), height: screenRows(), align: "center", valign: "middle" }, children) }
        return drawFit({ width: screenColumns(), height: screenRows() }, children)
    }
    spread(props: constRef<SpreadProps>, left: View, right: View): View { return drawSpread(props, left, right) }
    surfaceOf(bg: BgColor, children: constRef<View[]>): View { return drawSurface(bg, children) }
    tint(codes: string, children: constRef<View[]>): View { return drawTint(codes, children) }
    box(props: constRef<BoxProps>, children: constRef<View[]>): View { return drawBox(props, children) }
    divider(props: constRef<DividerProps>): View { return drawDivider(props) }
    vdivider(props: constRef<VDividerProps>): View { return drawVDivider(props) }
    layers(base: View, tops: constRef<View[]>): View { return drawLayers(base, tops) }
    pressable(onPress: () => void, child: View): View { return child }

    button(props: constRef<ButtonProps>, children: View[]): View { return dress(drawButton(props, children), props.style) }
    checkbox(props: constRef<CheckboxProps>, label: View[]): View { return dress(drawCheckbox(props, label), props.style) }
    toggle(props: constRef<SwitchProps>, label: View[]): View { return dress(drawSwitch(props, label), props.style) }
    slider(props: constRef<SliderProps>): View { return dress(drawSlider(props), props.style) }
    radioGroup(props: constRef<RadioGroupProps>): View { return dress(drawRadioGroup(props), props.style) }
    select(props: constRef<SelectProps>): View { return dress(drawSelect(props), props.style) }
    textInput(props: constRef<TextInputProps>): View { return dress(drawTextInput(props), props.style) }
    tabs(props: constRef<TabsProps>): View { return dress(drawTabs(props), props.style) }
    // En el terminal se suelta un fichero en la ventana y llega pegado como una ruta.
    filePicker(props: constRef<FilePickerProps>, children: View[]): View { return drawEmpty() }

    scrollView(props: constRef<ScrollViewProps>, rows: constRef<View[]>): View { return drawScrollView(props, rows) }
    list(props: constRef<ListProps>): View { return dress(drawList(props), props.style) }
    logView(props: constRef<LogViewProps>): View { return dress(drawLogView(props), props.style) }
    table(props: constRef<TableProps>): View { return dress(drawTable(props), props.style) }
    tree(props: constRef<TreeProps>): View { return dress(drawTree(props), props.style) }
    progressBar(props: constRef<ProgressBarProps>): View { return dress(drawProgressBar(props), props.style) }
    meter(props: constRef<MeterProps>): View { return drawMeter(props) }
    spinner(props: constRef<SpinnerProps>): View { return drawSpinner(props) }
    sparkline(props: constRef<SparklineProps>): View { return drawSparkline(props) }
    barChart(props: constRef<BarChartProps>): View { return drawBarChart(props) }
    columnChart(props: constRef<ColumnChartProps>): View { return drawColumnChart(props) }

    badge(props: constRef<LabelProps>, children: constRef<View[]>): View { return drawBadge(props, children) }
    pill(props: constRef<LabelProps>, children: constRef<View[]>): View { return drawPill(props, children) }
    alert(props: constRef<AlertProps>, message: string): View { return dress(drawAlert(props, message), props.style) }
}
