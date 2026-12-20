// Apilar líneas y ponerles fondo.
import { fitWidth, paintBg, Align } from "../ansi"
import { View, host, painted } from "../core/view"

/** Pone `line`, de `have` columnas, en `width`: rellena o recorta. */
export function place(line: constRef<string>, have: number, width: number, align: Align): string {
    if (have == width) { return line }
    if (have > width) { return fitWidth(line, width, align) }
    const free = width - have
    if (align == "right") { return " ".repeat(free) + line }
    if (align == "center") {
        const left = Math.floor(free / 2)
        return " ".repeat(left) + line + " ".repeat(free - left)
    }
    return line + " ".repeat(free)
}

// Apila las líneas de los hijos; con `width` < 0, al ancho del mayor.
export function stack(parent: View, gap: number, align: Align, width: number): void {
    let self: View = parent
    let w = width
    if (w < 0) {
        w = 0
        for (let i = 0; i < self.children.length; i++) { w = Math.max(w, painted(self.children[i]).width) }
    }
    const blank = " ".repeat(Math.max(0, w))
    let out: string[] = []
    let any = false
    for (let i = 0; i < self.children.length; i++) {
        const child = painted(self.children[i])
        if (child.lines.length == 0) { continue }
        if (any) {
            for (let g = 0; g < gap; g++) { out.push(blank) }
        }
        any = true
        // Lo más corriente: ya mide lo que toca, y basta con una copia.
        if (child.width == w) {
            for (let j = 0; j < child.lines.length; j++) { out.push(child.lines[j]) }
            continue
        }
        for (let j = 0; j < child.lines.length; j++) { out.push(place(child.lines[j], child.width, w, align)) }
    }
    self.lines = out
    self.width = w
}

/** Los hijos apilados, con el fondo de esas secuencias ANSI. */
export function drawSurface(bg: string, children: constRef<View[]>): View {
    return host(children, (me: View) => {
        let self: View = me
        stack(self, 0, "left", -1)
        for (let i = 0; i < self.lines.length; i++) { self.lines[i] = paintBg(self.lines[i], bg) }
    })
}
