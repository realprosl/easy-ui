// Texto y contenedores en la web: flexbox y CSS donde el terminal coloca líneas.
import { Color, BgColor } from "../colors"
import { Align, VAlign } from "../ansi"
import { theme } from "../theme"
import { TextStyle, ParagraphProps, ColumnProps, RowProps, FitProps, SpreadProps, BoxProps, DividerProps, VDividerProps } from "../props"
import { FILL } from "../style"
import { View, textView, wrapped } from "../core/view"
import { styleCodes } from "../codes"
import { useEvent, control } from "../core/component"
import { Text } from "../components/text"
import { element, rawElement, decorate, within, widen } from "./element"
import { ansiToHtml, codesToCss } from "./css"

const none: string[] = []

function gapCss(gap: number, axis: string): string {
    return gap == 0 ? "gap:0;" : "gap:calc(var(--ui-gap-" + axis + ")*" + numberToString(gap) + ");"
}

function flexSide(align: string): string {
    if (align == "center" || align == "middle") { return "center" }
    return align == "right" || align == "bottom" ? "flex-end" : "flex-start"
}

function alignCss(align: Align): string {
    return align == "left" ? "" : "align-items:" + flexSide(align) + ";text-align:" + align + ";"
}

export function webText(value: constRef<string>, style: constRef<TextStyle>): View {
    const made = textView(value, styleCodes(style), false)
    if (style.wrap ?? false) { wrapped(made) }
    return style.style === undefined ? made : within(made, style.style)
}

export function webParagraph(props: constRef<ParagraphProps>, value: string): View {
    const css = codesToCss(styleCodes({ color: props.color, bold: props.bold, italic: props.italic }))
    const align = props.align ?? "left"
    const made = rawElement("p", "ui-paragraph", css + (align == "left" ? "" : "text-align:" + align + ";"), none, ansiToHtml(value))
    return decorate(widen(made, props.width ?? FILL), props.style)
}

export function webColumn(props: constRef<ColumnProps>, children: constRef<View[]>): View {
    const made = element("div", "ui-col", gapCss(props.gap ?? 0, "y") + alignCss(props.align ?? "left"), none, children)
    return decorate(widen(made, props.width ?? -1), props.style)
}

export function webRow(props: constRef<RowProps>, children: constRef<View[]>): View {
    const valign: VAlign = props.valign ?? "top"
    const made = element("div", "ui-row", gapCss(props.gap ?? 1, "x") + (valign == "top" ? "" : "align-items:" + flexSide(valign) + ";"), none, children)
    return decorate(made, props.style)
}

export function webFit(props: constRef<FitProps>, children: constRef<View[]>): View {
    const height = props.height ?? -1
    const valign: VAlign = props.valign ?? "top"
    const css = (height < 0 ? "" : "height:calc(var(--ui-line)*" + numberToString(height) + ");justify-content:" + flexSide(valign) + ";") + alignCss(props.align ?? "left")
    return decorate(widen(element("div", "ui-col ui-fit", css, none, children), props.width ?? -1), props.style)
}

export function webScreen(centered: boolean, children: constRef<View[]>): View {
    return widen(element("div", centered ? "ui-col ui-screen ui-center" : "ui-col ui-screen", "", none, children), FILL)
}

export function webSpread(props: constRef<SpreadProps>, left: View, right: View): View {
    return decorate(widen(element("div", "ui-row ui-spread", "", none, [left, right]), props.width ?? FILL), props.style)
}

export function webBox(props: constRef<BoxProps>, children: constRef<View[]>): View {
    const focused = props.focused ?? false
    const title = props.title ?? ""
    const footer = props.footer ?? ""
    const color = codesToCss(props.borderColor ?? Color.DEFAULT).replace("color:", "border-color:")
    const back = codesToCss(props.bg ?? BgColor.DEFAULT)
    const px = props.paddingX ?? 1
    const py = props.paddingY ?? 0
    const height = props.height ?? -1
    const inside = "padding:calc(var(--ui-pad-y)*" + numberToString(py + 1) + ") calc(var(--ui-pad-x)*" + numberToString(px) + ");"
    let parts: View[] = []
    if (title != "") { parts.push(element("header", "ui-title", "text-align:" + (props.titleAlign ?? "left"), none, [Text(title, { color: focused ? theme().primary : theme().fg, bold: true })])) }
    parts.push(widen(element("div", "ui-col ui-body", inside + gapCss(props.gap ?? 0, "y") + alignCss(props.align ?? "left"), none, children), -1))
    if (footer != "") { parts.push(element("footer", "ui-footer", "text-align:" + (props.footerAlign ?? "right"), none, [Text(footer, { color: theme().muted })])) }
    const border = props.border ?? "rounded"
    const classes = "ui-box ui-border-" + border + (focused ? " ui-focused" : "")
    const made = element("section", classes, color + back + (height < 0 ? "" : "min-height:calc(var(--ui-line)*" + numberToString(height) + ");"), none, parts)
    return decorate(widen(made, props.width ?? -1), props.style)
}

export function webDivider(props: constRef<DividerProps>): View {
    const label = props.label ?? ""
    const line = codesToCss(props.color ?? Color.DEFAULT)
    const kids: View[] = label == "" ? [] : [Text(label, { color: theme().muted, bold: true })]
    const made = element("div", "ui-divider ui-divider-" + (props.align ?? "left"), line, ["role", "separator"], kids)
    return decorate(widen(made, props.width ?? FILL), props.style)
}

export function webVDivider(props: constRef<VDividerProps>): View {
    return element("div", "ui-vdivider", "height:calc(var(--ui-line)*" + numberToString(props.height) + ");" + codesToCss(props.color ?? Color.DEFAULT), none, [])
}

function Layer(top: View): View { return element("div", "ui-layer", "", none, [top]) }

export function webLayers(base: View, tops: constRef<View[]>): View {
    return element("div", "ui-layers", "", none, [element("div", "ui-base", "", none, [base]), ...tops.map((top: View): View => Layer(top))])
}

export function webPressable(onPress: () => void, child: View): View {
    return control("Pressable", () => element("div", "ui-pressable", "", ["data-click", useEvent((value: string): void => { onPress() })], [child]))
}
