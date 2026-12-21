// Motor: instancias, señales, stores, efectos, foco y diálogos.
import { View, component, keepAlive, provide, useContext, useState, useSignal, useComputed, useStore, useEffect, useUnmount, useFocus, useKey, resetFocus, signal, computed, effect, createStore, render, sendInput, flush, setTheme, lightTheme, darkTheme, theme, Key, Text, Button, Column, Row, Box, Layers, Modal, Empty, Table, TableColumn } from "easy-ui/tui"
import { check, same, plain, log, logged } from "./check"

// ── Estado por instancia y montaje/desmontaje ───────────────────────────
const order = signal<string[]>(["a", "b", "c"])

function Cell(name: string): View {
    const [n, setN] = useState(0)
    useEffect(() => { log("mount " + name) }, [])
    useUnmount(() => { log("unmount " + name) })
    return Button({ onPress: () => { setN(n + 1) } }, Text(name + "=" + numberToString(n)))
}

function Cells(): View {
    return Column({}, ...order.get().map((name: string): View => component(name, () => Cell(name))))
}

function testInstances(): void {
    render(Cells)
    same("efectos al montar", logged(), "mount a,mount b,mount c")
    sendInput("\t")
    let s = plain(sendInput("\r"))
    check("solo cambia la instancia enfocada", s.includes("a=0") && s.includes("b=1") && s.includes("c=0"))
    order.set(["c", "b", "a"])
    s = plain(flush())
    check("el estado sigue a la key al reordenar", s.includes("b=1") && s.indexOf("c=0") < s.indexOf("a=0"))
    s = plain(sendInput("\r"))
    check("el foco sigue a la key", s.includes("b=2"))
    logged()
    order.set(["c", "a"])
    flush()
    same("useUnmount al desaparecer", logged(), "unmount b")
    order.set(["c", "b", "a"])
    s = plain(flush())
    check("al volver a montar empieza de cero", s.includes("b=0") && logged() == "mount b")
}

// ── Solo se repite quien lee lo que cambia ──────────────────────────────
const shared = signal(0)

function Reader(name: string): View {
    log(name)
    return Text(name + numberToString(shared.get()))
}

function Local(): View {
    log("local")
    const n = useSignal(0)
    return Button({ onPress: () => { n.set(n.peek() + 1) } }, Text(() => { log("texto"); return "n" + numberToString(n.get()) }))
}

function Bystander(): View {
    log("ajeno")
    return Text("quieto")
}

function Parts(): View {
    log("padre")
    return Column({}, component("r", () => Reader("r")), component("l", () => Local()), component("b", () => Bystander()))
}

function testFineGrained(): void {
    logged()
    let s = plain(render(Parts))
    same("primer render", s, "r0\n▐ n0 ▌\nquieto")
    logged()
    shared.set(5)
    s = plain(flush())
    check("una señal solo repite a quien la lee", logged() == "r" && s.includes("r5"))
    s = plain(sendInput("\r"))
    check("Text(() => …) se actualiza sin repetir su componente", logged() == "texto" && s.includes("n1"))
    shared.set(5)
    flush()
    same("escribir el mismo valor no repite nada", logged(), "")
    shared.set(6)
    shared.set(7)
    flush()
    same("varios cambios seguidos, un solo render", logged(), "r")
}

// ── computed, effect, subscribe ─────────────────────────────────────────
const price = signal(10)
const units = signal(2)
const total = computed<number>(() => price.get() * units.get())
const expensive = computed<boolean>(() => total.get() > 50)

function Label(): View {
    log("render")
    return Text(expensive.get() ? "caro" : "barato")
}

function testDerived(): void {
    render(Label)
    logged()
    units.set(3)
    check("computed está al día nada más escribir", total.get() == 30 && !expensive.get())
    flush()
    same("si el computed no cambia, no se repite nadie", logged(), "")
    units.set(6)
    check("computed encadenado al día", expensive.get())
    check("computed que cambia repite a quien lo lee", plain(flush()) == "caro" && logged() == "render")

    const stop = effect(() => { log("efecto " + numberToString(price.get())) })
    price.set(11)
    price.set(12)
    flush()
    stop()
    price.set(13)
    flush()
    same("effect corre al crearse y tras los cambios, hasta pararlo", logged(), "efecto 10,efecto 12")

    const off = price.subscribe((p: number) => { log(numberToString(p)) })
    price.set(1)
    price.update((p: number): number => p + 1)
    off()
    price.set(9)
    same("subscribe avisa en cada cambio hasta darse de baja", logged(), "1,2")
}

// ── Store ───────────────────────────────────────────────────────────────
interface State { name: string; count: number }
const initial: State = { name: "ana", count: 0 }
const store = createStore<State>(initial)

function Name(): View {
    const name = useStore(store, (s: State): string => s.name)
    log("nombre")
    return Text(name)
}

function Count(): View {
    log("cuenta")
    return Text(numberToString(store.get().count))
}

function Both(): View { return Column({}, component(Name), component(Count)) }

function testStore(): void {
    render(Both)
    logged()
    store.update((s: State): State => ({ name: s.name, count: s.count + 1 }))
    same("el store llega a los componentes", plain(flush()), "ana\n1")
    same("useStore solo repite si cambia lo elegido", logged(), "cuenta")
    store.set({ name: "eva", count: 1 })
    check("useStore ve el cambio", plain(flush()).startsWith("eva") && logged().includes("nombre"))
    store.reset()
    same("reset vuelve al inicial", plain(flush()), "ana\n0")
}

// ── useState con tipos propios y useComputed ────────────────────────────
interface Point { x: number; y: number }

function Typed(): View {
    const start: Point = { x: 1, y: 2 }
    const [p, setP] = useState<Point>(start)
    const [tags, setTags] = useState<string[]>(["a"])
    const [on, setOn] = useState(false)
    const double = useComputed<number>(() => shared.get() * 2)
    useKey("p", () => { setP({ x: p.x + 1, y: p.y }); setTags([...tags, "b"]); setOn(!on) })
    return Text(numberToString(p.x) + tags.join("") + (on ? "sí" : "no") + numberToString(double))
}

function testTypes(): void {
    shared.set(4)
    same("useState guarda cualquier tipo", plain(render(Typed)), "1ano8")
    same("y lo cambia", plain(sendInput("p")), "2absí8")
    shared.set(5)
    same("useComputed sigue a su señal", plain(flush()), "2absí10")
}

// ── Contexto ────────────────────────────────────────────────────────────
function Who(): View {
    const [n, setN] = useState(0)
    useKey("x", () => { setN(n + 1) })
    return Text(useContext("user", "nadie") + numberToString(n))
}

function Ctx(): View {
    return Column({}, provide("user", "ana", () => component(Who)), component(Who))
}

function testContext(): void {
    same("contexto dentro y fuera de provide", plain(render(Ctx)), "ana0\nnadie0")
    same("el contexto se mantiene al repetirse solo el hijo", plain(sendInput("x")), "ana1\nnadie0")
}

// ── keepAlive, remontar y resetFocus ────────────────────────────────────
const visible = signal(true)
const keep = signal(true)

function Names(): View {
    const columns: TableColumn[] = [{ title: "Nombre" }]
    const rows: string[][] = [["uno"], ["dos"], ["tres"]]
    return Table({ columns: columns, rows: rows, width: 20, height: 5,
        onHighlight: (row: string[]) => { log(row[0]) }, onActivate: (row: string[]) => { log("enter " + row[0]) } })
}

function Tab(): View {
    if (!visible.get()) { return Text("oculto") }
    return keep.get() ? keepAlive("t", () => Names()) : component("t2", () => Names())
}

function testKeepAlive(): void {
    logged()
    render(Tab)
    same("onHighlight al montar", logged(), "uno")
    sendInput("\x1b[B")
    same("onHighlight al mover", logged(), "dos")
    visible.set(false)
    same("se oculta", plain(flush()), "oculto")
    visible.set(true)
    flush()
    logged()
    sendInput("\r")
    same("keepAlive conserva la selección", logged(), "enter dos")
    keep.set(false)
    flush()
    sendInput("\x1b[B")
    visible.set(false)
    flush()
    visible.set(true)
    flush()
    logged()
    sendInput("\r")
    same("component empieza de cero al remontar", logged(), "enter uno")
}

function Two(): View {
    return Row({}, Button({ onPress: () => { log("A") } }, Text("A")), Button({ onPress: () => { log("B") } }, Text("B")))
}

function testFocus(): void {
    render(Two)
    logged()
    sendInput("\t\r")
    sendInput("\t\r")
    sendInput("\x1b[Z\r")
    sendInput("\x1b[D\r")
    same("tab, shift+tab y flechas mueven el foco", logged(), "B,A,B,A")
    sendInput("\t")
    resetFocus()
    flush()
    sendInput("\r")
    same("resetFocus vuelve al primero", logged(), "A")
}

// ── Efectos después de pintar ───────────────────────────────────────────
function Loader(): View {
    const [data, setData] = useState("")
    useEffect(() => {
        log("efecto")
        setData("listo")
    }, [])
    return Text(data == "" ? "cargando" : data)
}

function testEffectOrder(): void {
    logged()
    render(Loader, (lines: string[]) => { log("pinta " + plain(lines)) })
    same("pinta, corre el efecto y vuelve a pintar", logged(), "pinta cargando,efecto,pinta listo")
}

// ── Diálogos ────────────────────────────────────────────────────────────
const open = signal(false)

function Dialog(): View {
    useKey("s", () => { log("sí") })
    return Modal({ title: "¿Seguro?", onClose: () => { open.set(false) } }, Button({ onPress: () => { log("dentro") } }, Text("Vale")))
}

function Page(): View {
    useKey("d", () => { open.set(true) })
    useKey("z", () => { log("fondo") })
    return Layers(
        Box({ width: 40, height: 9 }, Button({ onPress: () => { log("uno") } }, Text("Uno")), Button({ onPress: () => { log("dos") } }, Text("Dos"))),
        open.get() ? component(Dialog) : Empty())
}

function testModal(): void {
    logged()
    render(Page)
    sendInput("\t\r")
    let s = plain(sendInput("d"))
    check("el diálogo se pinta encima", s.includes("¿Seguro?") && s.includes("Uno"))
    sendInput("\r\t\r")
    same("el foco no sale del diálogo", logged(), "dos,dentro,dentro")
    sendInput("zs")
    same("sus atajos funcionan y los del fondo no", logged(), "sí")
    s = plain(sendInput("\x1b"))
    sendInput("\rz")
    check("escape lo cierra y el foco vuelve a donde estaba", !s.includes("¿Seguro?") && logged() == "dos,fondo")
}

// ── Tema ────────────────────────────────────────────────────────────────
function Themed(): View { return Text(theme().name) }

function testTheme(): void {
    render(() => Column({}, component(Themed)))
    setTheme(lightTheme)
    same("setTheme repinta todo", plain(flush()), "light")
    setTheme(darkTheme)
}

// ── Un componente propio enfocable ──────────────────────────────────────
function Star(): View {
    const on = useSignal(false)
    const focused = useFocus((k: Key): boolean => {
        if (k.name != "space") { return false }
        on.set(!on.peek())
        return true
    })
    return Text((focused ? ">" : " ") + (on.get() ? "★" : "☆"))
}

function testCustom(): void {
    render(() => Row({}, component(Star), component(Star)))
    same("useFocus en componentes propios", plain(sendInput("\t ")), " ☆ >★")
}

export function testEngine(): void {
    testInstances()
    testFineGrained()
    testDerived()
    testStore()
    testTypes()
    testContext()
    testKeepAlive()
    testFocus()
    testEffectOrder()
    testModal()
    testTheme()
    testCustom()
}
