// Pintado en el terminal: cada vista guarda sus líneas, y `paint` solo rehace las
// que han cambiado y sus contenedores.
//
// Invariante: tras `paint`, todas las líneas de una vista miden `width`
// columnas. Así los contenedores colocan a sus hijos sin volver a medirlos.
import { callWith } from "../core/call"
import { View, TEXT, HOST, host, painted, want, hasFluid, settleFluid } from "../core/view"
import { columnsFor, isFluid, FILL } from "../style"
import { visibleWidth, fitWidth, wrapLines, RESET } from "../ansi"

function paintText(v: View): void {
    let n: View = v
    if (n.text == "") {
        n.lines = [""]
        n.width = 0
        return
    }
    if (!n.wraps && !n.text.includes("\n")) {
        let line: string = n.style
        if (n.inherits) { line += n.inherited }
        line += n.text
        line += RESET
        n.lines = [line]
        n.width = visibleWidth(n.text)
        return
    }
    const style = n.inherits ? n.style + n.inherited : n.style
    const parts = n.wraps ? wrapLines(n.text, Math.max(1, n.room)) : n.text.split("\n")
    let w = 0
    for (let i = 0; i < parts.length; i++) { w = Math.max(w, visibleWidth(parts[i])) }
    let out: string[] = []
    for (let i = 0; i < parts.length; i++) { out.push(style + fitWidth(parts[i], w) + RESET) }
    n.lines = out
    n.width = w
}

// Los hijos de una fila: primero los que miden lo suyo, y el resto se reparte lo
// que quede. Un porcentaje lo es de la fila entera.
function paintRow(n: View, color: string, room: number): void {
    let left = room
    let shown = 0
    let sharing = 0
    for (let i = 0; i < n.children.length; i++) {
        const c: View = n.children[i]
        if (c.fluid) {
            shown++
            const part = painted(c).wanted
            if (part <= -1000) { left = left - columnsFor(part, room) } else { sharing++ }
            continue
        }
        paint(c, color, room)
        if (painted(c).lines.length == 0) { continue }
        shown++
        left = left - painted(c).width
    }
    left = left - n.rowGap * Math.max(0, shown - 1)
    for (let i = 0; i < n.children.length; i++) {
        const c: View = n.children[i]
        if (!c.fluid) { continue }
        if (painted(c).wanted <= -1000) { paint(c, color, room); continue }
        const part = Math.max(1, Math.floor(left / sharing))
        paint(c, color, part)
        left = left - part
        sharing--
    }
}

/** Pinta lo que haya cambiado debajo de `v`, que tiene `room` columnas. */
export function paint(v: View, inherited: string, room: number): void {
    let n: View = v
    if (n.inherited != inherited) {
        n.inherited = inherited
        n.dirty = true
    }
    if (hasFluid() && settleFluid(n) && n.room != room) { n.dirty = true }
    if (!n.dirty) { return }
    n.dirty = false
    n.room = room
    if (n.kind == TEXT) {
        paintText(n)
        return
    }
    const color = n.gives == "" ? inherited : n.gives
    n.columns = columnsFor(n.wanted, room)
    const inside = Math.max(0, (n.columns >= 0 ? n.columns : room) - n.padding)
    if (n.rowGap >= 0 && n.fluidKids) {
        paintRow(n, color, inside)
    } else {
        for (let i = 0; i < n.children.length; i++) { paint(n.children[i], color, inside) }
    }
    if (n.kind == HOST) { callWith<View>(n.draw, n) }
}

/**
 * Lo que devuelve `build` con `width` columnas. Si el ancho depende del sitio que
 * haya, se construye al pintar; ahí no puede haber componentes con estado.
 */
export function sized(width: number | undefined, build: (width: number) => View): View {
    const asked = width ?? FILL
    if (!isFluid(asked)) { return build(asked) }
    const none: View[] = []
    const made = host(none, (me: View) => {
        let self: View = me
        const content = build(self.columns)
        paint(content, self.inherited, self.columns)
        self.lines = painted(content).lines
        self.width = painted(content).width
    })
    want(made, asked)
    return made
}
