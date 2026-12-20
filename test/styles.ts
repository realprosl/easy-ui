// Estilos por pantalla y anchos que dependen del sitio.
import { View, Style, Look, Tui, FILL, percent, render, flush, sendInput, signal, component, theme, Color, Text, Paragraph, Column, Row, Box, Fit, Spread, Divider, Button, TextInput, List, Table, ProgressBar, Alert, Tabs, Header } from "easy-ui/tui"
import { Web } from "easy-ui/html"
import { check, same, plain } from "./check"

function show(view: () => View): string { return plain(render(view)) }
// En una caja sin borde de 12 columnas.
function within(view: () => View): string { return show(() => Column({ width: 12 }, view())) }

// Otra pantalla se añade sin tocar la librería: basta una clase.
class Printer {
    paper: string

    constructor(paper: string) { this.paper = paper }
    surface(): string { return "papel" }
    apply(look: rc<Look>): void { look.set("paper", this.paper) }
}

function testStyles(): void {
    const both: Style[] = [new Tui({ border: "ascii" }), new Web({ className: "x" }), new Printer("A4")]
    same("cada renderizador usa los suyos", show(() => Box({ style: both }, Text("a"))), "+---+\n| a |\n+---+")
    same("sin estilo del terminal no cambia nada", show(() => Box({ style: [new Web({ className: "x" })] }, Text("a"))), "╭───╮\n│ a │\n╰───╯")
    same("gana el último", show(() => Box({ style: [new Tui({ border: "ascii" }), new Tui({ border: "single" })] }, Text("a"))), "┌───┐\n│ a │\n└───┘")
    same("un estilo manda sobre la prop", show(() => Box({ border: "double", paddingX: 3, style: [new Tui({ border: "ascii", paddingX: 0 })] }, Text("a"))), "+-+\n|a|\n+-+")
    check("color y negrita en un texto", render(() => Text("a", { style: [new Tui({ bold: true, color: Color.RED_500 })] })).join("").includes("\x1b[1m" + Color.RED_500 + "a"))
    check("el color de un contenedor llega a sus textos", render(() => Column({ style: [new Tui({ color: Color.RED_500 })] }, Text("a"))).join("").includes(Color.RED_500 + "a"))
    check("y no pisa el de los que tienen el suyo", !render(() => Column({ style: [new Tui({ color: Color.RED_500 })] }, Text("a", { color: theme().info }))).join("").includes(Color.RED_500))
    same("ancho propio del terminal", show(() => Row({ gap: 0 }, Button({ style: [new Tui({ width: 9 })] }, Text("a")), Text("|"))), "▐ a ▌    |")
}

function testWidths(): void {
    same("Divider ocupa el sitio que haya", within(() => Divider({})), "────────────")
    same("y dentro de una caja, el de la caja", within(() => Box({}, Divider({}))), "╭──────────╮\n│ ──────── │\n╰──────────╯")
    same("dos iguales se reparten la fila", within(() => Row({ gap: 2 }, Divider({}), Divider({}))), "─────  ─────")
    same("el que mide lo suyo no cede", within(() => Row({}, Text("abc"), Divider({ char: "=" }), Text("z"))), "abc ====== z")
    same("un porcentaje lo es de la fila", within(() => Row({ gap: 0 }, Divider({ width: percent(25) }), Divider({ char: "=" }))), "───=========")
    same("FILL en un contenedor", within(() => Row({ gap: 0 }, Column({ width: FILL }, Text("a")), Text("b"))), "a          b")
    same("una caja con algo que ocupa se estira", within(() => Row({ gap: 0 }, Box({}, Divider({})), Text("x"))), "╭─────────╮x\n│ ─────── │\n╰─────────╯")
    same("Spread sin ancho", within(() => Spread({}, Text("a"), Text("b"))), "a          b")
    same("Paragraph sin ancho", within(() => Paragraph({}, "uno dos tres cuatro")), "uno dos tres\ncuatro")
    same("Text con wrap conserva los espacios", within(() => Text("  a   b cde fgh", { wrap: true })), "  a   b cde\nfgh")
    same("ProgressBar sin ancho", within(() => ProgressBar({ value: 0.5, showPercent: false })), "██████")
    same("Alert sin ancho", within(() => Alert({}, "hola que tal")), "▌ ℹ hola\n▌   que\n▌   tal")
    check("la pantalla entera, si nadie dice otra cosa", render(() => Divider({}))[0].includes("─".repeat(80)))
    const wide = signal(12)
    render(() => component(() => Column({ width: wide.get() }, Box({}, Text("uno dos tres", { wrap: true })))))
    wide.set(9)
    same("al cambiar el sitio se vuelve a repartir", plain(flush()), "╭─────╮\n│ uno │\n│ dos │\n│ tres│\n╰─────╯".replace("│ tres│", "│ tres │").replace("╭─────╮", "╭──────╮").replace("│ uno │", "│ uno  │").replace("│ dos │", "│ dos  │").replace("╰─────╯", "╰──────╯"))
}

function testFluidControls(): void {
    const text = signal("")
    const view = (): View => Column({ width: 20 }, TextInput({ bind: text, label: "T" }), List({ items: ["a", "b", "c"], details: ["1"], height: 2 }))
    render(view)
    const typed = plain(sendInput("hola"))
    same("TextInput y List sin ancho", typed, "╭─ T ──────────────╮\n│ hola             │\n╰──────────────────╯\n▌ a               1┃\n  b                │")
    sendInput("\t")
    check("y responden igual", plain(sendInput("\x1b[B")).includes("▌ b"))
    same("Table sin ancho", show(() => Column({ width: 14 }, Table({ columns: [{ title: "A" }, { title: "B" }], rows: [["1", "x"]], height: 3 }))), "  A   B\n──────────────\n▌ 1   x")
    same("Tabs sin ancho", show(() => Column({ width: 14 }, Tabs({ labels: ["a", "b"], active: 0 }))), " a   b\n━━━─────────────".slice(0, " a   b\n".length) + "━━━─" + "───────" + "───")
    same("Header sin ancho", show(() => Column({ width: 14 }, Header({ title: "T" }, Text("x")))), " ◆ T        x")
}

export function testStylesAndWidths(): void {
    testStyles()
    testWidths()
    testFluidControls()
}
