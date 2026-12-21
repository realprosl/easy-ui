// El árbol de vistas: lo que devuelve un componente. Lo pinta el renderizador de
// la pantalla que sea: el de terminal (tui/paint.ts) deja en cada vista sus
// líneas, y el web (html/markup.ts) la convierte en HTML.
//
// Al cambiar algo se marca esa vista y sus antepasados, y solo se rehacen esas.
import { isFluid } from "../style"

/** Texto: lo pinta el renderizador directamente. */
export const TEXT = 0
/** Contenedor: en el terminal pinta con `draw`; en la web es su `element`. */
export const HOST = 1
/** Componente: transparente, es lo que haya devuelto. */
export const COMPONENT = 2

/** Lo que es una vista en la web. */
export class Element {
    tag: string
    classes: string
    css: string
    /** Nombre y valor, uno detrás de otro. */
    attributes: string[]
    /** HTML ya hecho, delante de los hijos. */
    raw: string

    constructor(tag: string, classes: string, css: string, attributes: string[], raw: string) {
        this.tag = tag
        this.classes = classes
        this.css = css
        this.attributes = attributes
        this.raw = raw
    }
}

export class ViewNode {
    kind: number
    children: rc<ViewNode>[]
    up: weak<ViewNode>[] = []
    lines: string[] = []
    width: number = 0
    dirty: boolean = true
    draw: (self: rc<ViewNode>) => void
    /** Instancia del componente (COMPONENT), o -1. */
    instance: number = -1
    /** Hay algún componente debajo: puede tener foco o atajos. */
    interactive: boolean = false
    /** El foco y los atajos no salen de aquí (diálogos). */
    trap: boolean = false
    /** Dónde la coloca `Layers`: "center", "top" o "bottom-right". */
    anchor: string = "center"
    /** `Layers` atenúa lo que queda detrás. */
    dims: boolean = false
    text: string = ""
    /** Secuencias de estilo del texto. */
    style: string = ""
    /** El texto no fija color: usa el que le dé su contenedor. */
    inherits: boolean = false
    /** Color heredado con el que se pintó. */
    inherited: string = ""
    /** Color que este contenedor da a los textos de dentro ("" = el suyo). */
    gives: string = ""
    /** Texto que se ajusta al sitio que haya. */
    wraps: boolean = false
    /** Ancho pedido: columnas, -1 el del contenido, FILL o un porcentaje. */
    wanted: number = -1
    /** Columnas que gasta el contenedor por su cuenta (borde y márgenes). */
    padding: number = 0
    /** Hueco entre los hijos de una fila, o -1 si no lo es. */
    rowGap: number = -1
    /** Su ancho, o el de alguno de dentro, depende del sitio que haya. */
    fluid: boolean = false
    fluidKids: boolean = false
    /** Sitio con el que se pintó. */
    room: number = -1
    /** El ancho pedido, ya en columnas (-1 el del contenido). */
    columns: number = -1
    /** En la web, uno; en el terminal, ninguno. */
    element: rc<Element>[] = []

    constructor(kind: number, children: constRef<rc<ViewNode>[]>, draw: (self: rc<ViewNode>) => void) {
        this.kind = kind
        this.children = children
        this.draw = draw
    }
}

/** Lo que devuelve un componente y reciben como hijos los contenedores. */
export type View = rc<ViewNode>

const none: View[] = []
function drawNothing(self: rc<ViewNode>): void {}

/** Pone `children` como hijos de `parent`. */
export function adopt(parent: View): void {
    let p: View = parent
    p.interactive = p.kind == COMPONENT
    for (let i = 0; i < p.children.length; i++) {
        let c: View = p.children[i]
        const w: weak<ViewNode> = p
        c.up = [w]
        if (c.interactive) { p.interactive = true }
    }
}

/**
 * Vista con pintado propio, para componentes que no salen de componer otros.
 * `draw` deja en `self.lines` el resultado y en `self.width` su ancho; los hijos
 * ya están pintados (`painted(self.children[i])`).
 */
export function host(children: constRef<View[]>, draw: (self: rc<ViewNode>) => void): View {
    const n: View = new ViewNode(HOST, children, draw)
    adopt(n)
    return n
}

export function textView(value: constRef<string>, style: constRef<string>, inherits: boolean): View {
    let n: View = new ViewNode(TEXT, none, drawNothing)
    n.text = value
    n.style = style
    n.inherits = inherits
    return n
}

export function componentView(instance: number): View {
    let n: View = new ViewNode(COMPONENT, none, drawNothing)
    n.instance = instance
    n.interactive = true
    return n
}

/** La vista que tiene las líneas: salta los componentes. */
export function painted(v: View): View {
    let n: View = v
    while (n.kind == COMPONENT && n.children.length > 0) { n = n.children[0] }
    return n
}

/** Marca la vista y sus antepasados para repintar. */
export function invalidate(v: View): void {
    let n: View = v
    n.dirty = true
    while (n.up.length > 0) {
        const p = n.up[0].deref()
        if (p === undefined) { return }
        n = p
        if (n.dirty) { return }
        n.dirty = true
    }
}

// Mientras nadie pida un ancho que dependa del sitio no hay nada que calcular.
let anyFluid = false

/** Pide un ancho para la vista. */
export function want(v: View, width: number): void {
    let n: View = v
    n.wanted = width
    if (isFluid(width)) { anyFluid = true }
}

/** Las columnas que gasta el contenedor además de sus hijos. */
export function padded(v: View, columns: number): void {
    let n: View = v
    n.padding = columns
}

/** Declara que el texto se ajusta al sitio que haya. */
export function wrapped(v: View): void {
    let n: View = v
    n.wraps = true
    anyFluid = true
}

export function hasFluid(): boolean { return anyFluid }

/** Recalcula si el ancho de `v` depende del sitio, si ha cambiado algo dentro. */
export function settleFluid(v: View): boolean {
    let n: View = v
    if (!n.dirty) { return n.fluid }
    let kids = false
    for (let i = 0; i < n.children.length; i++) {
        if (settleFluid(n.children[i])) { kids = true }
    }
    n.fluidKids = kids
    n.fluid = n.wraps || isFluid(n.wanted) || (n.wanted < 0 && kids)
    return n.fluid
}
