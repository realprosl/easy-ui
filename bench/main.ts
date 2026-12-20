// Rendimiento: coste por tecla de una pantalla llena (tabla, lista, 10
// contadores, barra y gráfico), incluido el volcado al terminal.
//
//   etsc build main.ts --config estatic.config.json --release && ./build/bench > /dev/null
import { View, component, useState, signal, Column, Row, Box, Text, Button, Table, TableColumn, List, ProgressBar, TextInput, Sparkline, render, sendInput, flush } from "easy-tui/tui"
import { draw, columnsNow, rowsNow } from "easy-tui/lib/tui/screen"

const columns: TableColumn[] = [{ title: "Id" }, { title: "Nombre" }, { title: "Estado" }]
let rows: string[][] = []
let items: string[] = []
let values: number[] = []
for (let i = 0; i < 200; i++) {
    rows.push([numberToString(i), "Elemento numero " + numberToString(i), i % 2 == 0 ? "activo" : "parado"])
    items.push("linea " + numberToString(i))
    values.push(i % 13)
}
const clock = signal(0)

function Field(): View {
    const [text, setText] = useState("")
    return TextInput({ value: text, width: 40, label: "Buscar", onChange: (s: string) => { setText(s) } })
}

function Counter(id: string): View {
    const [n, setN] = useState(0)
    return Row({ gap: 2 }, Text("contador " + id + " = " + numberToString(n)), Button({ onPress: () => { setN(n + 1) } }, Text("+1")))
}

let root: View[] = []

function App(): View {
    const ids: string[] = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]
    const view = Column({ gap: 1 },
        component(Field),
        Row({ gap: 2 },
            Box({ title: "Tabla" }, Table({ columns: columns, rows: rows, width: 60, height: 24 })),
            Box({ title: "Lista" }, List({ items: items, width: 40, height: 20 })),
            Box({ title: "Contadores" },
                ...ids.map((id: string): View => component(id, () => Counter(id))),
                ProgressBar({ value: 0.4, width: 30 }),
                Sparkline({ values: values, width: 30 }),
                Text(() => "reloj " + numberToString(clock.get())))))
    root = [view]
    return view
}

function report(name: string, ms: number, n: number): void {
    printError(name + ": " + numberToString(Math.round(ms * 1000 / n)) + " us")
}

function bench(name: string, key: string, n: number): void {
    const start = Date.now()
    for (let i = 0; i < n; i++) { sendInput(key) }
    report(name, Date.now() - start, n)
}

render(App, (lines: string[]) => { if (root.length > 0) { draw(root[0], columnsNow(), rowsNow()) } })
bench("teclear en el campo", "a", 5000)
sendInput("\t")
// Baja y sube, para que cada tecla cambie algo.
bench("mover en la tabla", "\x1b[B", 100)
const moves = Date.now()
for (let i = 0; i < 2500; i++) { sendInput("\x1b[B"); sendInput("\x1b[A") }
report("mover en la tabla (ida y vuelta)", Date.now() - moves, 5000)
sendInput("\t\t")
bench("pulsar un contador", "\r", 5000)
const start = Date.now()
for (let i = 1; i <= 5000; i++) { clock.set(i); flush() }
report("cambiar una señal", Date.now() - start, 5000)
const again = Date.now()
for (let i = 0; i < 1000; i++) { render(App) }
report("montar la pantalla entera", Date.now() - again, 1000)
