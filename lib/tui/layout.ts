// Contenedores en el terminal. Son las únicas piezas, con el texto, que escriben
// líneas; el resto se compone con ellas. Sus hijos ya están pintados y todas las
// líneas de cada uno miden lo mismo, así que no hace falta volver a medirlas.
import { Color, BgColor } from "../colors"
import { fitWidth, visibleWidth, truncate, paintBg, sliceVisible, stripAnsi, Align, RESET } from "../ansi"
import { theme } from "../theme"
import { BorderStyle, ColumnProps, RowProps, FitProps, SpreadProps, BoxProps, DividerProps, VDividerProps } from "../props"
import { FILL, lookFor } from "../style"
import { parseInt } from "estatic:number"
import { View, host, painted, want, padded } from "../core/view"
import { dress } from "./look"
import { place, stack } from "./surface"
import { sized } from "./paint"

export function drawColumn(props: constRef<ColumnProps>, children: constRef<View[]>): View {
    const gap = props.gap ?? 0
    const align = props.align ?? "left"
    const width = props.width ?? -1
    const made = host(children, (self: View) => { stack(self, gap, align, self.columns) })
    want(made, width)
    return dress(made, props.style)
}

export function drawRow(props: constRef<RowProps>, children: constRef<View[]>): View {
    const gap = props.gap ?? 1
    const valign = props.valign ?? "top"
    let made = host(children, (me: View) => {
        let self: View = me
        let height = 0
        let width = 0
        let shown: View[] = []
        for (let i = 0; i < self.children.length; i++) {
            const child = painted(self.children[i])
            if (child.lines.length == 0) { continue }
            height = Math.max(height, child.lines.length)
            width = width + child.width + (shown.length > 0 ? gap : 0)
            shown.push(child)
        }
        // La fila en la que empieza cada uno.
        let tops: number[] = []
        for (let i = 0; i < shown.length; i++) {
            const free = height - shown[i].lines.length
            tops.push(valign == "top" ? 0 : (valign == "bottom" ? free : Math.floor(free / 2)))
        }
        const space = " ".repeat(gap)
        let out: string[] = []
        for (let r = 0; r < height; r++) {
            let line = ""
            for (let i = 0; i < shown.length; i++) {
                if (i > 0 && gap > 0) { line += space }
                const at = r - tops[i]
                if (at >= 0 && at < shown[i].lines.length) { line += shown[i].lines[at] } else { line += " ".repeat(shown[i].width) }
            }
            out.push(line)
        }
        self.lines = out
        self.width = width
    })
    made.rowGap = gap
    return dress(made, props.style)
}

export function drawFit(props: constRef<FitProps>, children: constRef<View[]>): View {
    const width = props.width ?? -1
    const height = props.height ?? -1
    const align = props.align ?? "left"
    const valign = props.valign ?? "top"
    const made = host(children, (me: View) => {
        let self: View = me
        stack(self, 0, "left", -1)
        const w = self.columns < 0 ? self.width : self.columns
        const h = height < 0 ? self.lines.length : height
        const free = h - self.lines.length
        let top = 0
        if (free > 0 && valign == "middle") { top = Math.floor(free / 2) }
        if (free > 0 && valign == "bottom") { top = free }
        const blank = " ".repeat(Math.max(0, w))
        let out: string[] = []
        for (let r = 0; r < h; r++) {
            const at = r - top
            if (at >= 0 && at < self.lines.length) { out.push(place(self.lines[at], self.width, w, align)) } else { out.push(blank) }
        }
        self.lines = out
        self.width = w
    })
    want(made, width)
    return dress(made, props.style)
}

export function drawSpread(props: constRef<SpreadProps>, left: View, right: View): View {
    const both: View[] = [left, right]
    const made = host(both, (me: View) => {
        let self: View = me
        const width = self.columns
        const a = painted(self.children[0])
        const b = painted(self.children[1])
        const room = Math.max(0, width - b.width)
        let out: string[] = []
        const height = Math.max(a.lines.length, b.lines.length)
        for (let r = 0; r < height; r++) {
            const l = r < a.lines.length ? place(a.lines[r], a.width, room, "left") : " ".repeat(room)
            const end = r < b.lines.length ? b.lines[r] : " ".repeat(b.width)
            out.push(b.width > width ? fitWidth(end, width) : l + end)
        }
        self.lines = out
        self.width = width
    })
    want(made, props.width ?? FILL)
    return dress(made, props.style)
}

export function drawTint(codes: string, children: constRef<View[]>): View {
    let made = drawColumn({}, children)
    made.gives = codes
    return made
}

export function drawLines(lines: string[]): View {
    const none: View[] = []
    return host(none, (me: View) => {
        let self: View = me
        let w = 0
        for (let i = 0; i < lines.length; i++) { w = Math.max(w, visibleWidth(lines[i])) }
        let out: string[] = []
        for (let i = 0; i < lines.length; i++) { out.push(fitWidth(lines[i], w)) }
        self.lines = out
        self.width = w
    })
}

// ═══ Cajas ══════════════════════════════════════════════════════════════

// Esquinas, horizontal y vertical: tl tr bl br h v.
function borderChars(style: BorderStyle): string[] {
    if (style == "single") { return ["┌", "┐", "└", "┘", "─", "│"] }
    if (style == "double") { return ["╔", "╗", "╚", "╝", "═", "║"] }
    if (style == "heavy") { return ["┏", "┓", "┗", "┛", "━", "┃"] }
    if (style == "ascii") { return ["+", "+", "+", "+", "-", "|"] }
    if (style == "none") { return [" ", " ", " ", " ", " ", " "] }
    return ["╭", "╮", "╰", "╯", "─", "│"]
}

function borderLine(left: string, fill: string, right: string, width: number, label: string, align: Align, color: string, labelColor: Color, bg: string): string {
    const inner = Math.max(0, width - 2)
    if (label == "" || inner < 5) { return paintBg(color + left + fill.repeat(inner) + right + RESET, bg) }
    const lbl = truncate(label, inner - 4)
    const free = inner - visibleWidth(lbl) - 2
    let before = 1
    if (align == "center") { before = Math.floor(free / 2) }
    if (align == "right") { before = free - 1 }
    const start = color + left + fill.repeat(before) + RESET + " "
    const end = " " + color + fill.repeat(free - before) + right + RESET
    return paintBg(start + "\x1b[1m" + labelColor + lbl + RESET + end, bg)
}

function borderNamed(name: string, fallback: BorderStyle): BorderStyle {
    if (name == "rounded") { return "rounded" }
    if (name == "single") { return "single" }
    if (name == "double") { return "double" }
    if (name == "heavy") { return "heavy" }
    if (name == "ascii") { return "ascii" }
    return name == "none" ? "none" : fallback
}

export function drawBox(props: BoxProps, children: constRef<View[]>): View {
    const t = theme()
    const look = lookFor(props.style, "tui")
    const focused = props.focused ?? false
    const chars = borderChars(borderNamed(look.get("border", ""), props.border ?? "rounded"))
    const color = look.get("borderColor", props.borderColor ?? (focused ? t.primary : t.subtle))
    const titleColor = focused ? t.primary : t.fg
    const footerColor = t.muted
    const px = look.has("paddingX") ? parseInt(look.get("paddingX", "1")) : props.paddingX ?? 1
    const py = look.has("paddingY") ? parseInt(look.get("paddingY", "0")) : props.paddingY ?? 0
    const gap = props.gap ?? 0
    const bg: string = look.get("bgcolor", props.bg ?? BgColor.DEFAULT)
    const asked = look.has("width") ? parseInt(look.get("width", "-1")) : props.width ?? -1
    const fixedHeight = look.has("height") ? parseInt(look.get("height", "-1")) : props.height ?? -1
    const codes = look.get("codes", "")
    const title = props.title ?? ""
    const titleAlign = props.titleAlign ?? "left"
    const footer = props.footer ?? ""
    const footerAlign = props.footerAlign ?? "right"
    const align = props.align ?? "left"
    let made = host(children, (me: View) => {
        let self: View = me
        stack(self, gap, align, -1)
        const have = self.width
        const width = self.columns < 0 ? have + 2 + px * 2 : self.columns
        const inner = Math.max(0, width - 2 - px * 2)
        const body = fixedHeight < 0 ? self.lines.length + py * 2 : Math.max(0, fixedHeight - 2)
        const plainBg = bg == "" || bg == "\x1b[49m"
        const side = color + chars[5] + RESET
        const left = side + " ".repeat(px)
        const right = " ".repeat(px) + side
        const blank = " ".repeat(inner)
        let out: string[] = []
        out.push(borderLine(chars[0], chars[4], chars[1], width, title, titleAlign, color, titleColor, bg))
        for (let r = 0; r < body; r++) {
            const at = r - py
            let line: string = left
            if (at < 0 || at >= self.lines.length) { line += blank } else if (have == inner) { line += self.lines[at] } else { line += place(self.lines[at], have, inner, align) }
            line += right
            if (plainBg) { out.push(line) } else { out.push(paintBg(line, bg)) }
        }
        out.push(borderLine(chars[2], chars[4], chars[3], width, footer, footerAlign, color, footerColor, bg))
        self.lines = out
        self.width = Math.max(2 + px * 2, width)
    })
    made.gives = codes
    want(made, asked)
    padded(made, 2 + px * 2)
    return made
}

export function drawDivider(props: constRef<DividerProps>): View {
    const char = props.char ?? "─"
    const color = props.color ?? theme().subtle
    const label = props.label ?? ""
    const align = props.align ?? "left"
    const quiet = theme().muted
    const made = sized(props.width, (columns: number): View => {
        const width = Math.max(0, columns)
        if (label == "") { return drawLines([color + char.repeat(width) + RESET]) }
        const shown = " " + truncate(label, Math.max(0, width - 4)) + " "
        const free = Math.max(0, width - visibleWidth(shown))
        let before = 2
        if (align == "center") { before = Math.floor(free / 2) }
        if (align == "right") { before = free - 2 }
        before = Math.max(0, Math.min(before, free))
        const text = color + char.repeat(before) + RESET + "\x1b[1m" + quiet + shown + RESET
        return drawLines([text + color + char.repeat(free - before) + RESET])
    })
    return dress(made, props.style)
}

export function drawVDivider(props: constRef<VDividerProps>): View {
    const line: string = (props.color ?? theme().subtle) + "│" + RESET
    let out: string[] = []
    for (let i = 0; i < props.height; i++) { out.push(line) }
    return drawLines(out)
}

// ═══ Capas ══════════════════════════════════════════════════════════════

// Superpone `top` sobre `base` (de `baseW` columnas) en (x, y).
function overlay(base: string[], baseW: number, top: View, x: number, y: number): string[] {
    let out = base
    const w = Math.min(top.width, baseW - x)
    if (w <= 0) { return out }
    for (let r = 0; r < top.lines.length; r++) {
        const at = y + r
        if (at < 0 || at >= out.length) { continue }
        const middle = w == top.width ? top.lines[r] : sliceVisible(top.lines[r], 0, w)
        out[at] = sliceVisible(out[at], 0, x) + RESET + middle + RESET + sliceVisible(out[at], x + w, baseW)
    }
    return out
}

export function drawLayers(base: View, tops: constRef<View[]>): View {
    const subtle = theme().subtle
    return host([base, ...tops], (me: View) => {
        let self: View = me
        const bottom = painted(self.children[0])
        const width = bottom.width
        let out = bottom.lines
        for (let i = 1; i < self.children.length; i++) {
            const top = painted(self.children[i])
            if (top.lines.length == 0) { continue }
            if (top.dims) {
                for (let r = 0; r < out.length; r++) { out[r] = subtle + stripAnsi(out[r]) + RESET }
            }
            let x = Math.max(0, Math.floor((width - top.width) / 2))
            let y = Math.max(0, Math.floor((out.length - top.lines.length) / 2))
            if (top.anchor == "top") { y = Math.min(2, y) }
            if (top.anchor == "bottom-right") {
                x = Math.max(0, width - top.width - 2)
                y = Math.max(0, out.length - top.lines.length - 1)
            }
            out = overlay(out, width, top, x, y)
        }
        self.lines = out
        self.width = width
    })
}
