// De vistas a HTML. Cada componente va en un <ui-c id="c12">, que no ocupa nada:
// así se puede cambiar solo ese trozo de la página.
import { callWith } from "../core/call"
import { View, Element, TEXT, COMPONENT } from "../core/view"
import { Instance, findInstance, screenColumns } from "../core/component"
import { columnsFor, FILL } from "../style"
import { escapeHtml, ansiToHtml, codesToCss } from "./css"
import { joined } from "./element"

/** La etiqueta de lo que no ocupa nada. */
export const NOTHING = "ui-none"
const NO_END = ["input", "img", "br", "hr"]

function attribute(name: string, value: string): string { return " " + name + "=\"" + escapeHtml(value) + "\"" }

function attributeList(names: constRef<string[]>): string {
    let out = ""
    for (let i = 0; i + 1 < names.length; i += 2) { out += attribute(names[i], names[i + 1]) }
    return out
}

function inner(v: View): string {
    let out = ""
    for (let i = 0; i < v.children.length; i++) { out += markup(v.children[i]) }
    return out
}

// `extra` son los estilos que le han puesto desde fuera (ver `within`).
function textMarkup(v: View, extra: rc<Element>): string {
    const css = joined(codesToCss(v.style), extra.css, ";")
    const classes = joined(v.wraps ? "ui-text ui-wrap" : "ui-text", extra.classes, " ")
    return "<span" + attribute("class", classes) + (css == "" ? "" : attribute("style", css)) + attributeList(extra.attributes) + ">" + ansiToHtml(v.text) + "</span>"
}

// Un componente con `useFocus` propio y sin un control dentro que lo tenga: se
// puede enfocar él, y recibe todas las teclas.
function componentMarkup(v: View, inst: rc<Instance>, extra: rc<Element>): string {
    const id = numberToString(inst.id)
    const focusable = inst.focusHandlers.length > 0 && !inst.ownFocus
    const content = v.children.length == 0 ? "" : markupWith(v.children[0], extra)
    const focus = focusable ? " class=\"ui-focusable\" tabindex=\"0\" data-keys data-f=\"" + id + ".0\"" : ""
    return "<ui-c id=\"c" + id + "\"" + focus + ">" + content + "</ui-c>"
}

// Algo pintado a mano con `host`: sus líneas, si no tiene hijos.
function drawnMarkup(v: View): string {
    let n: View = v
    if (n.children.length > 0) { return "<div class=\"ui-col\">" + inner(v) + "</div>" }
    n.columns = columnsFor(n.wanted, screenColumns())
    callWith<View>(n.draw, n)
    return n.lines.length == 0 ? "" : "<pre class=\"ui-lines\">" + ansiToHtml(n.lines.join("\n")) + "</pre>"
}

function widthCss(v: View): string {
    if (v.wanted >= 0) { return "width:" + numberToString(v.wanted) + "ch;" }
    return v.wanted <= -1000 ? "width:" + numberToString(-1000 - v.wanted) + "%;" : ""
}

// Lo que marca a un diálogo o a unos avisos (ver components/dialogs.ts).
function layerClasses(v: View): string {
    return (v.dims ? " ui-dims" : "") + (v.trap ? " ui-dialog" : "") + (v.anchor == "center" ? "" : " ui-at-" + v.anchor)
}

function elementMarkup(v: View, e: rc<Element>, extra: rc<Element>): string {
    if (e.tag == NOTHING) { return "" }
    const fills = v.wanted == FILL || (v.wanted == -1 && v.fluid)
    const classes = joined((e.classes + (fills ? " ui-fill" : "") + layerClasses(v)).trim(), extra.classes, " ")
    const css = joined(widthCss(v) + e.css, extra.css, ";")
    const start = "<" + e.tag + (classes == "" ? "" : attribute("class", classes)) + (css == "" ? "" : attribute("style", css)) + attributeList(e.attributes) + attributeList(extra.attributes) + (v.trap ? " role=\"dialog\" aria-modal=\"true\" data-trap" : "") + ">"
    return NO_END.includes(e.tag) ? start : start + e.raw + inner(v) + "</" + e.tag + ">"
}

const nothingMore: rc<Element> = new Element("", "", "", [], "")

function markupWith(v: View, given: rc<Element>): string {
    if (v.kind == TEXT) { return textMarkup(v, v.element.length == 0 ? given : v.element[0]) }
    if (v.kind == COMPONENT) {
        const extra = v.element.length == 0 ? given : v.element[0]
        const found = findInstance(v.instance)
        return found === undefined ? inner(v) : componentMarkup(v, found, extra)
    }
    return v.element.length == 0 ? drawnMarkup(v) : elementMarkup(v, v.element[0], given)
}

/** El HTML de una vista. Antes hay que llamar a `settleFluid`. */
export function markup(v: View): string { return markupWith(v, nothingMore) }
