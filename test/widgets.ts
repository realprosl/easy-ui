// Todos los componentes: lo que pintan y cómo responden a las teclas.
import { View, signal, usePaste, render, sendInput, flush, toast, stripAnsi, fitWidth, split, Text, Heading, Muted, Paragraph, Empty, Lines, Column, Row, Fit, Center, Screen, Spread, Surface, Box, Panel, Divider, VDivider, Layers, Button, Badge, Tag, Pill, Kbd, Avatar, KeyHints, ProgressBar, Meter, Gauge, Spinner, Sparkline, BarChart, BarItem, ColumnChart, Header, StatusBar, Breadcrumb, KeyValue, Tabs, Scrollbar, Dots, Alert, ConfirmDialog, Toasts, Checkbox, Switch, Slider, RadioGroup, Select, TextInput, List, LogView, Table, TableColumn, Tree, TreeNode, CommandPalette, theme } from "easy-ui/tui"
import { check, same, plain, log, logged } from "./check"

function show(view: () => View): string { return plain(render(view)) }

function testLayout(): void {
    // Una línea larga no debe poner «…» en las cortas al recortar después.
    const loose = render(() => Column({}, Text("corta"), Text("una línea bastante larga")))
    check("el relleno recortado no lleva elipsis", stripAnsi(fitWidth(loose[0], 10)) == "corta     ")
    check("el texto recortado sí la lleva", stripAnsi(fitWidth(loose[1], 10)) == "una línea…")
    same("Column con width recorta cada línea", show(() => Column({ width: 10 }, Text("corta"), Text("una línea bastante larga"))), "corta\nuna línea…")
    same("Column con gap y align", show(() => Column({ gap: 1, align: "right" }, Text("abc"), Text("x"))), "abc\n\n  x")
    same("lo vacío no deja hueco", show(() => Column({ gap: 1 }, Text("a"), Empty(), Text("b"))), "a\n\nb")
    same("Row alinea abajo", show(() => Row({ valign: "bottom" }, Text("a\nb"), Text("c"))), "a\nb c")
    same("Fit centra", show(() => Fit({ width: 5, height: 3, align: "center", valign: "middle" }, Text("x"))), "\n  x\n")
    same("Spread separa a los extremos", show(() => Spread({ width: 9 }, Text("ab"), Text("cd"))), "ab     cd")
    same("Box", show(() => Box({ title: "T", footer: "f", width: 12 }, Text("hola"), Text("x"))), "╭─ T ──────╮\n│ hola     │\n│ x        │\n╰────── f ─╯")
    same("Box con alto, borde y padding", show(() => Box({ height: 5, border: "ascii", paddingY: 1 }, Text("hola"))), "+------+\n|      |\n| hola |\n|      |\n+------+")
    same("Box centra cada hijo", show(() => Box({ align: "center", border: "ascii" }, Text("abc"), Text("x"))), "+-----+\n| abc |\n|  x  |\n+-----+")
    same("Panel mide como Box", show(() => Panel({ border: "single" }, Text("a"))), "┌───┐\n│ a │\n└───┘")
    same("Divider", show(() => Divider({ width: 10, label: "Ab" })), "── Ab ────")
    same("VDivider", show(() => VDivider({ height: 2 })), "│\n│")
    same("Paragraph", show(() => Paragraph({ width: 8 }, "uno dos tres")), "uno dos\ntres")
    same("Layers centra lo de encima", show(() => Layers(Lines(["-----", "-----", "-----"]), Text("x"))), "-----\n--x--\n-----")
    check("Center y Screen llenan el terminal", render(() => Center({}, Text("x"))).length == render(() => Screen(Text("x"))).length)
    const ws = split(11, [1, 1])
    check("split reparte el ancho", ws[0] == 5 && ws[1] == 5)
    check("el texto hereda el color del contenedor", render(() => Button({}, Text("a"))).join("").includes(theme().onAccent))
}

function testPresentation(): void {
    same("etiquetas", show(() => Row({}, Badge({}, Text("N")), Tag({}, Text("on")), Pill({}, Text("p")), Kbd("q"), Avatar({ name: "ana ruiz" }))), " N  ● on ▐p▌  q   AR")
    same("Heading y Muted", show(() => Row({}, Heading("a"), Muted("b"))), "a b")
    same("KeyHints", show(() => KeyHints({ hints: [["q", "salir"], ["?", "ayuda"]] })), "q salir · ? ayuda")
    same("ProgressBar", show(() => ProgressBar({ value: 0.5, width: 9 })), "██    50%")
    same("Meter", show(() => Meter({ value: 0.5, segments: 4 })), "▰▰▱▱")
    same("Gauge", show(() => Gauge({ label: "cpu", value: 0.5, width: 8 })), "cpu  50%\n████")
    check("Spinner", show(() => Spinner({ label: "va" })).endsWith(" va"))
    same("Sparkline", show(() => Sparkline({ values: [0, 7], width: 3 })), " ▁█")
    const bars: BarItem[] = [{ label: "a", value: 4 }, { label: "bb", value: 2 }]
    same("BarChart", show(() => BarChart({ items: bars, width: 9 })), "a  ████ 4\nbb ██   2")
    same("ColumnChart", show(() => ColumnChart({ values: [2, 1], height: 2 })), "█\n█ █")
    same("Header", show(() => Header({ title: "App", width: 14 }, Text("v1"))), " ◆ App     v1")
    same("StatusBar", show(() => StatusBar({ width: 16, right: [Text("fin")] }, Text("a"), Text("b"))), " a │ b      fin")
    same("Breadcrumb", show(() => Breadcrumb({ items: ["a", "b"] })), "a › b")
    same("KeyValue", show(() => KeyValue({ pairs: [["k", "1"], ["kk", "2"]], width: 8 })), "k   1\nkk  2")
    same("Scrollbar", show(() => Scrollbar({ total: 8, visible: 4, offset: 4 })), "│\n│\n┃\n┃")
    same("Dots", show(() => Dots({ count: 3, active: 1 })), "○ ● ○")
    same("Tabs sin onChange solo se dibuja", show(() => Tabs({ labels: ["A", "B"], active: 1, width: 10 })), " A   B\n────━━━───")
    same("Alert", show(() => Alert({ width: 14, title: "Ojo" }, "uno dos")), "▌ ℹ Ojo\n▌   uno dos")
}

const flag = signal(false)
const level = signal(5)
const choice = signal(0)
const name = signal("")

function testFields(): void {
    same("Checkbox", show(() => Checkbox({ bind: flag }, Text("ok"))), "› □ ok")
    same("Checkbox con espacio", plain(sendInput(" ")), "› ▣ ok")
    same("Switch", show(() => Switch({ bind: flag }, Text("wifi"))), "›  ● on  wifi")
    sendInput("\x1b[D")
    check("Switch con ←", !flag.get())
    same("Slider", show(() => Slider({ label: "v", bind: level, max: 10, width: 14 })), "› v  ━━━●── 5")
    sendInput("\x1b[C\x1b[C")
    check("Slider con →", level.get() == 7)
    sendInput("\x1b[F\x1b[C")
    check("Slider no pasa del máximo", level.get() == 10)
    render(() => RadioGroup({ options: ["a", "b"], bind: choice }))
    same("RadioGroup", plain(sendInput("\x1b[B ")), "  ○ a\n› ◉ b")
    choice.set(0)
    same("Select cerrado", show(() => Select({ label: "S", options: ["uno", "dos"], bind: choice, width: 14 })), "› S  uno    ▾")
    check("Select abierto", plain(sendInput("\r\x1b[B")).includes("✔ uno"))
    same("Select elige", plain(sendInput("\r")), "› S  dos    ▾")
    logged()
    render(() => Tabs({ labels: ["A", "B", "C"], active: 0, width: 12, onChange: (i: number) => { log(numberToString(i)) } }))
    sendInput("\x1b[C3\x1b[D")
    same("Tabs con onChange", logged(), "1,2,2")
}

function Catcher(): View {
    usePaste((text: string): boolean => {
        if (!text.startsWith("mío")) { return false }
        log(text.replaceAll("\n", "|"))
        return true
    })
    return TextInput({ bind: name, width: 20 })
}

function testInput(): void {
    logged()
    render(() => TextInput({ bind: name, width: 10, placeholder: "nombre", onSubmit: (v: string) => { log(v) } }))
    sendInput("año")
    check("TextInput escribe UTF-8", name.get() == "año")
    sendInput("\x1b[D\x7f")
    check("TextInput borra un carácter entero", name.get() == "ao")
    sendInput("\x05 dos tres\x17")
    check("TextInput borra palabras", name.get() == "ao dos ")
    sendInput("\x01X\r")
    check("TextInput envía", logged() == "Xao dos ")
    name.set("fuera")
    same("TextInput sigue a la señal", plain(flush()), "fuera")
    sendInput("!")
    check("y deja el cursor al final", name.get() == "fuera!")
    name.set("0123456789abc")
    same("TextInput desplaza el texto", plain(flush()), "456789abc")
    render(() => TextInput({ value: "x", width: 12, label: "Clave", mask: "•" }))
    same("TextInput con caja y máscara", plain(flush()), "╭─ Clave ──╮\n│ •        │\n╰──────────╯")
    name.set("ab")
    render(() => TextInput({ bind: name, width: 8, maxLength: 3 }))
    sendInput("cd")
    check("TextInput respeta maxLength", name.get() == "abc")

    const paste = (text: string): string => "\x1b[200~" + text + "\x1b[201~"
    name.set("ab")
    render(() => TextInput({ bind: name, width: 20, onSubmit: (v: string) => { log(v) } }))
    sendInput("\x1b[D" + paste("uno\r\ndos\ttres\n"))
    check("pegar varias líneas no envía", name.get() == "auno dos tresb" && logged() == "")
    sendInput("\x1b[20")
    sendInput("0~ñ")
    sendInput("u\r")
    check("un pegado a trozos espera a estar entero", name.get() == "auno dos tresb")
    sendInput("\x1b[201~!")
    check("y entra de una vez, sin perder lo que se teclea después", name.get() == "auno dos tresñu!b" && logged() == "")
    sendInput("\x1b[20~z")
    check("otras secuencias parecidas siguen siendo teclas", name.get() == "auno dos tresñu!zb")
    render(() => TextInput({ bind: name, width: 20, maxLength: 4 }))
    name.set("abc")
    flush()
    sendInput(paste("ñoño"))
    check("pegar respeta maxLength", name.get() == "abcñ")
    name.set("")
    render(() => Catcher())
    sendInput(paste("mío\nsí") + paste("otro"))
    check("usePaste va antes que el control con foco", logged() == "mío|sí" && name.get() == "otro")
}

function testViews(): void {
    logged()
    const items: string[] = ["uno", "dos", "tres", "cuatro"]
    let s = show(() => List({ items: items, width: 10, height: 2, onSelect: (i: number) => { log("s" + numberToString(i)) }, onActivate: (i: number) => { log("a" + numberToString(i)) } }))
    same("List", s, "▌ uno    ┃\n  dos    │")
    s = plain(sendInput("\x1b[B\x1b[B\r"))
    check("List deja a la vista lo elegido", s.includes("▌ tres"))
    same("List avisa", logged(), "s1,s2,a2")
    same("List con casillas y detalle", show(() => List({ items: ["a"], details: ["d"], checked: [true], width: 10, height: 1 })), "▌ ◉ a    d")

    const lines = signal<string[]>(["1", "2", "3"])
    same("LogView sigue el final", show(() => LogView({ lines: lines.get(), width: 4, height: 2 })).replaceAll("│", "").replaceAll("┃", "").replaceAll(" ", ""), "2\n3")
    lines.set(["1", "2", "3", "4"])
    check("y al crecer", plain(flush()).includes("4"))
    sendInput("\x1b[A")
    lines.set(["1", "2", "3", "4", "5"])
    check("salvo que te muevas", !plain(flush()).includes("5"))

    const columns: TableColumn[] = [{ title: "N" }, { title: "Edad", align: "right" }]
    const rows: string[][] = [["Luis", "9"], ["Ana", "34"], ["Eva", "27"]]
    render(() => Table({ columns: columns, rows: rows, width: 20, height: 5, onActivate: (r: string[]) => { log(r[0]) } }))
    same("Table", plain(flush()), "  N             Edad\n────────────────────\n▌ Luis             9\n  Ana             34\n  Eva             27")
    s = plain(sendInput("s"))
    check("Table ordena texto", s.indexOf("Ana") < s.indexOf("Eva") && s.includes("N ↑"))
    s = plain(sendInput("s"))
    check("Table ordena números", s.indexOf("Luis") < s.indexOf("Eva") && s.indexOf("Eva") < s.indexOf("Ana"))
    s = plain(sendInput("S"))
    logged()
    sendInput("\r")
    check("Table invierte y activa la fila que se ve", s.indexOf("Ana") < s.indexOf("Eva") && logged() == "Ana")

    const nodes: TreeNode[] = [{ label: "src", depth: 0, expanded: true }, { label: "lib", depth: 1 }, { label: "a.ts", depth: 2 }, { label: "b.ts", depth: 1 }]
    render(() => Tree({ nodes: nodes, width: 16, height: 4, onActivate: (path: string[]) => { log(path.join("/")) } }))
    same("Tree", plain(flush()), " ▾ src\n ├─▸ lib\n └─• b.ts\n")
    sendInput("\x1b[B\x1b[C\x1b[C\r")
    same("Tree despliega y activa", logged(), "src/lib/a.ts")
    s = plain(sendInput("\x1b[D\x1b[D"))
    check("Tree pliega", !s.includes("a.ts"))
}

function testDialogs(): void {
    logged()
    let s = show(() => Layers(Fit({ width: 60, height: 12 }), ConfirmDialog({ title: "Borrar", message: "¿Seguro?", onConfirm: () => { log("sí") }, onCancel: () => { log("no") } })))
    check("ConfirmDialog", s.includes("▲ Borrar") && s.includes("▐ Aceptar ▌"))
    sendInput("\r\t\r\x1b")
    same("ConfirmDialog responde", logged(), "sí,no,no")

    const commands: string[] = ["Abrir archivo", "Guardar", "Salir"]
    s = show(() => Layers(Fit({ width: 70, height: 20 }), CommandPalette({ commands: commands, hints: ["ctrl+o"], onChoose: (i: number) => { log(commands[i]) }, onClose: () => { log("cerrar") } })))
    check("CommandPalette", s.includes("Abrir archivo") && s.includes("3/3"))
    s = plain(sendInput("sa"))
    check("CommandPalette filtra", s.includes("Salir") && !s.includes("Guardar"))
    sendInput("\r\x1b")
    same("CommandPalette elige y cierra", logged(), "Salir,cerrar")
    sendInput("\x15")
    sendInput("\x1b[B\r")
    same("CommandPalette baja con ↓", logged(), "Guardar")

    render(() => Layers(Fit({ width: 50, height: 8 }), Toasts({})))
    toast("Guardado", "success", 60000)
    check("toast aparece en Toasts", plain(flush()).includes("✔ Guardado"))
}

export function testWidgets(): void {
    testLayout()
    testPresentation()
    testFields()
    testInput()
    testViews()
    testDialogs()
}
