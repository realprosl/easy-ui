// Todos los componentes, para verlos en el terminal y en la web con el mismo código.
// Solo importa de easy-ui/ui y de `estilos`, que se elige al compilar.
import { View, PastedFile, useFiles, FilePicker, component, signal, computed, useSignal, useKey, exit, setTheme, theme, darkTheme, lightTheme, toast, FILL, percent, Text, Heading, Muted, Paragraph, Empty, Lines, Column, Row, Box, Panel, Spread, Divider, Layers, Button, Checkbox, Switch, Slider, RadioGroup, Select, TextInput, Tabs, List, Table, Tree, LogView, KeyValue, ProgressBar, Meter, Gauge, Spinner, Sparkline, BarChart, ColumnChart, Badge, Tag, Pill, Avatar, Kbd, KeyHints, Dots, Alert, Header, StatusBar, Breadcrumb, ConfirmDialog, CommandPalette, Toasts } from "easy-ui/ui"
import { card, quiet } from "estilos"

const tab = signal(0)
const dialog = signal("")
const name = signal("Ana")
const volume = signal(40)
const on = signal(true)
const color = signal(1)
const log = signal<string[]>(["arranca"])
const greeting = computed<string>(() => `Hola, ${name.get()}`)

const sections: string[] = ["Controles", "Datos", "Estado"]
const colors: string[] = ["Rojo", "Verde", "Azul"]

function note(text: string): void { log.set([...log.peek(), text]) }

function Controls(): View {
    useFiles((files: PastedFile[]) => { for (const f of files) { note(`archivo: ${f.name} (${f.size} bytes)`) } })
    return Row({ gap: 2 },
        Box({ title: "Campos", gap: 1, width: percent(50), style: card },
            TextInput({ bind: name, label: "Nombre", onSubmit: (text: string) => { note("nombre: " + text); toast("Guardado", "success") } }),
            component(() => Text(greeting.get(), { bold: true })),
            Slider({ label: "Volumen", bind: volume }),
            Select({ label: "Color", options: colors, bind: color }),
            RadioGroup({ options: colors, bind: color }),
            Checkbox({ bind: on }, Text("Avisos")),
            Switch({ bind: on }, Text("Los mismos avisos"))),
        Box({ title: "Botones", gap: 1, width: FILL, style: card },
            Row({}, Button({ onPress: () => { note("guardar") } }, Text("Guardar")), Button({ variant: "danger", onPress: () => { dialog.set("borrar") } }, Text("Borrar…")), Button({ disabled: true }, Text("No disponible"))),
            Button({ ghost: true, onPress: () => { dialog.set("comandos") } }, Text("Comandos (p)")),
            FilePicker({}, Text("Adjuntar…")),
            Button({ ghost: true, onPress: () => { setTheme(theme().name == "dark" ? lightTheme : darkTheme) } }, Text("Cambiar el tema")),
            Divider({ label: "Texto" }),
            Paragraph({}, "Este párrafo no dice su ancho: ocupa el sitio que le toca y se ajusta solo, en el terminal y en el navegador."),
            Text("y este conserva    sus espacios", { wrap: true, style: quiet })))
}

function People(): View {
    const chosen = useSignal("nadie")
    const rows: string[][] = [["1", "Ana", "Madrid"], ["2", "Luis", "Sevilla"], ["3", "Eva", "Bilbao"], ["10", "Iván", "Vigo"]]
    return Box({ title: "Tabla", gap: 1, width: FILL, style: card },
        Table({ columns: [{ title: "Id", align: "right" }, { title: "Nombre" }, { title: "Ciudad" }], rows: rows, height: 7, onActivate: (row: string[]) => { chosen.set(row[1]) } }),
        Text(() => `Abierto: ${chosen.get()}`))
}

function Data(): View {
    return Column({ gap: 1, width: FILL },
        Row({ gap: 2 },
            component("personas", People),
            Box({ title: "Lista", width: FILL, style: card },
                List({ items: ["uno", "dos", "tres", "cuatro", "cinco", "seis", "siete"], details: ["1", "2", "3"], height: 5, onActivate: (i: number) => { note("abre " + i) } }))),
        Row({ gap: 2 },
            Box({ title: "Árbol", width: FILL, style: card },
                Tree({ nodes: [{ label: "lib", depth: 0, expanded: true }, { label: "core", depth: 1 }, { label: "signal.ts", depth: 2 }, { label: "html", depth: 1 }, { label: "ui.ts", depth: 0 }], height: 5, onActivate: (path: string[]) => { note(path.join("/")) } })),
            Box({ title: "Registro", width: FILL, style: card }, component(() => LogView({ lines: log.get(), height: 5 })))))
}

function Status(): View {
    return Row({ gap: 2 },
        Box({ title: "Progreso", gap: 1, width: FILL, style: card },
            component(() => ProgressBar({ value: volume.get() / 100 })),
            Gauge({ label: "Disco", value: 0.92 }),
            Row({}, Meter({ value: 0.6 }), Spinner({ label: "trabajando" })),
            Sparkline({ values: [3, 5, 2, 8, 6, 9, 4, 7] }),
            BarChart({ items: [{ label: "cpu", value: 72 }, { label: "memoria", value: 31.5 }] }),
            ColumnChart({ values: [2, 5, 3, 8, 6], height: 4 })),
        Box({ title: "Etiquetas", gap: 1, width: FILL, style: card },
            Row({}, Badge({ variant: "success" }, Text("NUEVO")), Pill({}, Text("beta")), Tag({ variant: "warning" }, Text("pendiente")), Avatar({ name: "Ana Ruiz" }), Kbd("ctrl+p")),
            Alert({ variant: "warning", title: "Cuidado" }, "Un aviso largo, que también se ajusta al sitio que haya."),
            KeyValue({ pairs: [["Versión", "1.0"], ["Pantalla", "la que sea"]] }),
            Breadcrumb({ items: ["inicio", "ajustes", "red"] }),
            Dots({ count: 4, active: 1 }),
            Lines(["\x1b[32mlíneas\x1b[0m con \x1b[1;35mcolores ANSI\x1b[0m", "  y   espacios"])))
}

function Page(): View {
    const at = tab.get()
    if (at == 0) { return component("controles", Controls) }
    return at == 1 ? component("datos", Data) : component("estado", Status)
}

function Dialog(): View {
    const close = () => { dialog.set("") }
    if (dialog.get() == "borrar") {
        return ConfirmDialog({ title: "¿Borrar?", message: "No se puede deshacer.", variant: "danger", confirmLabel: "Borrar", onConfirm: () => { close(); note("borrado"); toast("Borrado", "danger") }, onCancel: close })
    }
    if (dialog.get() != "comandos") { return Empty() }
    return CommandPalette({ commands: ["Ir a controles", "Ir a datos", "Ir a estado"], hints: ["1", "2", "3"], onChoose: (i: number) => { close(); tab.set(i) }, onClose: close })
}

export function App(): View {
    useKey("q", () => { exit() })
    useKey("p", () => { dialog.set("comandos") })
    return Layers(
        Column({ gap: 1, width: FILL },
            Header({ title: "Galería" }, Muted("easy-ui")),
            component(() => Tabs({ labels: sections, active: tab.get(), onChange: (i: number) => { tab.set(i) } })),
            component("pagina", Page),
            StatusBar({ right: [Muted("easy-ui")] }, KeyHints({ hints: [["tab", "mover"], ["p", "comandos"], ["q", "salir"]] }))),
        component("dialogo", Dialog),
        Toasts({}))
}
