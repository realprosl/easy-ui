// Vistas que en la web son una etiqueta, y los estilos propios de la web.
import { Style, Look, lookFor } from "../style"
import { View, Element, HOST, host, want } from "../core/view"

export interface WebStyle {
    /** Clases de CSS, separadas por espacios. */
    className?: string;
    /** CSS suelto: "border-radius: 1rem". */
    css?: string;
    id?: string;
    /** Lo que sale al dejar el ratón encima. */
    title?: string;
    /** Una sombra suave. */
    shadow?: boolean;
    /** Con scroll propio, y sigue el final mientras no te muevas (una conversación). */
    follow?: boolean;
}

/** Estilo de la web: `style: [new Web({ className: "tarjeta", shadow: true })]`. */
export class Web {
    style: WebStyle

    constructor(style: WebStyle) {
        this.style = style
    }

    surface(): string { return "web" }

    apply(look: rc<Look>): void {
        const s = this.style
        if (s.className !== undefined) { look.add("class", s.className, " ") }
        if (s.css !== undefined) { look.add("css", s.css, ";") }
        if (s.id !== undefined) { look.set("id", s.id) }
        if (s.title !== undefined) { look.set("title", s.title) }
        if (s.shadow ?? false) { look.add("class", "ui-shadow", " ") }
        if (s.follow ?? false) { look.add("class", "ui-scroll", " "); look.set("follow", "1") }
    }
}

const noViews: View[] = []
function drawNothing(self: View): void {}

/** Una etiqueta con sus hijos. `attributes` son nombres y valores seguidos. */
export function element(tag: string, classes: string, css: string, attributes: string[], children: constRef<View[]>): View {
    let made = host(children, drawNothing)
    const it: rc<Element> = new Element(tag, classes, css, attributes, "")
    made.element = [it]
    return made
}

/** Una etiqueta con HTML ya hecho. Quien lo escribe se encarga de escaparlo. */
export function rawElement(tag: string, classes: string, css: string, attributes: string[], raw: string): View {
    let made = host(noViews, drawNothing)
    const it: rc<Element> = new Element(tag, classes, css, attributes, raw)
    made.element = [it]
    return made
}

// Lo que unos estilos añaden a una etiqueta, como otra etiqueta sin nombre.
function extraFor(styles: Style[] | undefined): rc<Element> {
    const look = lookFor(styles, "web")
    const id: string[] = look.has("id") ? ["id", look.get("id", "")] : []
    const title: string[] = look.has("title") ? ["title", look.get("title", "")] : []
    const follow: string[] = look.has("follow") ? ["data-follow", ""] : []
    const extra: rc<Element> = new Element("", look.get("class", ""), look.get("css", ""), [...id, ...title, ...follow], "")
    return extra
}

/** Añade a una etiqueta los estilos de la web, si los hay. */
export function decorate(view: View, styles: Style[] | undefined): View {
    if (styles === undefined || view.element.length == 0) { return view }
    const extra = extraFor(styles)
    let it: rc<Element> = view.element[0]
    it.classes = joined(it.classes, extra.classes, " ")
    it.css = joined(it.css, extra.css, ";")
    it.attributes = [...it.attributes, ...extra.attributes]
    return view
}

export function joined(a: string, b: string, separator: string): string {
    return a == "" ? b : (b == "" ? a : a + separator + b)
}

/** Lo mismo para cualquier vista. A un texto o un componente, que aún no tienen su
 *  etiqueta, se los pone markup.ts a la primera que salga de ellos. */
export function within(view: View, styles: Style[] | undefined): View {
    let v: View = view
    if (v.kind == HOST) { return decorate(v, styles) }
    v.element = styles === undefined ? [] : [extraFor(styles)]
    return v
}

/** Le pide un ancho: columnas, FILL, un porcentaje, o -1 el del contenido. */
export function widen(view: View, width: number): View {
    want(view, width)
    return view
}
