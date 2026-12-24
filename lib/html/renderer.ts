// El renderizador web: cada pieza, con HTML.
import { BgColor } from "../colors"
import { TextStyle, ParagraphProps, ColumnProps, RowProps, FitProps, SpreadProps, BoxProps, DividerProps, VDividerProps, ButtonProps, CheckboxProps, SwitchProps, SliderProps, RadioGroupProps, SelectProps, TextInputProps, TabsProps, ScrollViewProps, ListProps, LogViewProps, TableProps, TreeProps, ProgressBarProps, MeterProps, SpinnerProps, SparklineProps, BarChartProps, ColumnChartProps, LabelProps, AlertProps, FilePickerProps } from "../props"
import { View } from "../core/view"
import { webText, webParagraph, webColumn, webRow, webFit, webScreen, webSpread, webBox, webDivider, webVDivider, webLayers, webPressable } from "./layout"
import { webFilePicker, webButton, webCheckbox, webSwitch, webSlider, webRadioGroup, webSelect, webTextInput, webTabs } from "./controls"
import { webScrollView, webList, webLogView, webTable, webTree, webProgressBar, webMeter, webSpinner, webSparkline, webBarChart, webColumnChart, webBadge, webAlert } from "./data"
import { element, rawElement, within } from "./element"
import { NOTHING } from "./markup"
import { ansiToHtml, codesToCss } from "./css"

const none: string[] = []

function nowhere(path: string): void {}
function deaf(action: string): boolean { return false }

export class Browser {
    leave: (code: number) => void
    travel: (path: string) => void = nowhere
    hear: (action: string) => boolean = deaf
    visit: (url: string) => boolean = deaf

    constructor(leave: (code: number) => void) {
        this.leave = leave
    }

    surface(): string { return "web" }
    quit(code: number): void { this.leave(code) }
    go(path: string): void { const travel = this.travel; travel(path) }
    listen(action: string): boolean { const hear = this.hear; return hear(action) }
    open(url: string): boolean { const visit = this.visit; return visit(url) }

    text(value: constRef<string>, style: constRef<TextStyle>): View { return webText(value, style) }
    paragraph(props: constRef<ParagraphProps>, value: string): View { return webParagraph(props, value) }
    empty(): View { return rawElement(NOTHING, "", "", none, "") }
    lines(lines: string[]): View { return rawElement("pre", "ui-lines", "", none, ansiToHtml(lines.join("\n"))) }
    column(props: constRef<ColumnProps>, children: constRef<View[]>): View { return webColumn(props, children) }
    row(props: constRef<RowProps>, children: constRef<View[]>): View { return webRow(props, children) }
    fit(props: constRef<FitProps>, children: constRef<View[]>): View { return webFit(props, children) }
    screen(centered: boolean, children: constRef<View[]>): View { return webScreen(centered, children) }
    spread(props: constRef<SpreadProps>, left: View, right: View): View { return webSpread(props, left, right) }
    surfaceOf(bg: BgColor, children: constRef<View[]>): View { return element("div", "ui-col ui-surface", codesToCss(bg), none, children) }
    tint(codes: string, children: constRef<View[]>): View { return element("div", "ui-col", codesToCss(codes), none, children) }
    box(props: constRef<BoxProps>, children: constRef<View[]>): View { return webBox(props, children) }
    divider(props: constRef<DividerProps>): View { return webDivider(props) }
    vdivider(props: constRef<VDividerProps>): View { return webVDivider(props) }
    layers(base: View, tops: constRef<View[]>): View { return webLayers(base, tops) }
    pressable(onPress: () => void, child: View): View { return webPressable(onPress, child) }

    button(props: constRef<ButtonProps>, children: View[]): View { return within(webButton(props, children), props.style) }
    checkbox(props: constRef<CheckboxProps>, label: View[]): View { return within(webCheckbox(props, label), props.style) }
    toggle(props: constRef<SwitchProps>, label: View[]): View { return within(webSwitch(props, label), props.style) }
    slider(props: constRef<SliderProps>): View { return within(webSlider(props), props.style) }
    radioGroup(props: constRef<RadioGroupProps>): View { return within(webRadioGroup(props), props.style) }
    select(props: constRef<SelectProps>): View { return within(webSelect(props), props.style) }
    textInput(props: constRef<TextInputProps>): View { return within(webTextInput(props), props.style) }
    tabs(props: constRef<TabsProps>): View { return within(webTabs(props), props.style) }
    filePicker(props: constRef<FilePickerProps>, children: View[]): View { return within(webFilePicker(props, children), props.style) }

    scrollView(props: constRef<ScrollViewProps>, rows: constRef<View[]>): View { return webScrollView(props, rows) }
    list(props: constRef<ListProps>): View { return within(webList(props), props.style) }
    logView(props: constRef<LogViewProps>): View { return within(webLogView(props), props.style) }
    table(props: constRef<TableProps>): View { return within(webTable(props), props.style) }
    tree(props: constRef<TreeProps>): View { return within(webTree(props), props.style) }
    progressBar(props: constRef<ProgressBarProps>): View { return within(webProgressBar(props), props.style) }
    meter(props: constRef<MeterProps>): View { return webMeter(props) }
    spinner(props: constRef<SpinnerProps>): View { return webSpinner(props) }
    sparkline(props: constRef<SparklineProps>): View { return webSparkline(props) }
    barChart(props: constRef<BarChartProps>): View { return webBarChart(props) }
    columnChart(props: constRef<ColumnChartProps>): View { return webColumnChart(props) }

    badge(props: constRef<LabelProps>, children: constRef<View[]>): View { return webBadge(props, false, children) }
    pill(props: constRef<LabelProps>, children: constRef<View[]>): View { return webBadge(props, true, children) }
    alert(props: constRef<AlertProps>, message: string): View { return within(webAlert(props, message), props.style) }
}
