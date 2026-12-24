// Componentes: instancias, hooks, foco y atajos.
//
// Cada `component(...)` es una instancia con su estado y su vista. Mientras se
// ejecuta queda suscrita a las señales que lee; cuando una cambia se vuelve a
// ejecutar solo esa instancia, no la pantalla.
//
// El estado del motor vive en variables de nivel superior porque en el dialecto
// una closure que sobrevive a la función no puede modificar variables locales.
import { Key, isKey } from "../keys"
import { call, callVoid, outlives } from "./call"
import { Cell, Signal, Observer, Computed, ComputedCell, computedCell, replaceComputed, disposeObserver, unsubscribeAll, beginTracking, endTracking, requestUpdate, settleComputed, noop } from "./signal"
import { Store } from "./store"
import { View, componentView, adopt, invalidate, painted } from "./view"
import { Renderer } from "./renderer"
import { signal } from "./signal"

/** Un archivo que llega de la pantalla (en la web: pegado, soltado o elegido). Ya está en
 *  este equipo, en `path`. */
export interface PastedFile { name: string; path: string; size: number }

/** Lo que cuenta una pantalla que está grabando (ver `listen`): "listening" cuando ya escucha, "level" con el
 *  volumen (0 a 8) en `text`, "done" con el fichero en `path` (WAV de 16 kHz, mono) y "error" con el motivo en `text`. */
export interface AudioEvent { kind: string; text: string; path: string }

export class Instance {
    id: number
    /** La pantalla en la que está. */
    root: number
    segment: string
    parent: number
    depth: number
    view: View
    render: () => View
    observer: rc<Observer>
    stale: boolean = false
    keep: boolean = false
    /** Su padre la ha incluido en su último render. */
    shown: boolean = true
    kids: rc<Instance>[] = []
    previous: rc<Instance>[] = []
    // Hooks, por orden de llamada.
    slots: number[] = []
    drops: (() => void)[] = []
    hookCursor: number = 0
    childCursor: number = 0
    effectDeps: string[] = []
    effectCursor: number = 0
    cleanups: (() => void)[] = []
    cleanupCursor: number = 0
    // Teclado.
    focusHandlers: ((k: Key) => boolean)[] = []
    keyNames: string[] = []
    keyHandlers: (() => void)[] = []
    pasteHandlers: ((text: string) => boolean)[] = []
    fileHandlers: ((files: PastedFile[]) => void)[] = []
    audioHandlers: ((event: AudioEvent) => void)[] = []
    animated: boolean = false
    // Web: lo que hacer cuando el navegador avisa, y si el foco lo tiene un
    // elemento de dentro (un <button>) en vez del componente.
    eventHandlers: ((value: string) => void)[] = []
    ownFocus: boolean = false
    // Contexto que había al crearla: hace falta al repetirla sola.
    contextNames: string[] = []
    contextValues: string[] = []

    constructor(id: number, root: number, segment: string, parent: number, depth: number, render: () => View, observer: rc<Observer>) {
        this.id = id
        this.root = root
        this.segment = segment
        this.parent = parent
        this.depth = depth
        this.view = componentView(id)
        this.render = render
        this.observer = observer
    }
}

// Nunca se llenan: ver `outlives` en call.ts.
let never = false
let keptHandlers: ((k: Key) => boolean)[] = []
let keptRenders: (() => View)[] = []
let keptPastes: ((text: string) => boolean)[] = []
let keptFiles: ((files: PastedFile[]) => void)[] = []
let keptAudio: ((event: AudioEvent) => void)[] = []
let keptEvents: ((value: string) => void)[] = []

/**
 * Una pantalla: el terminal, o una ventana del navegador. Cada una tiene su árbol,
 * su foco y su renderizador; las señales y los stores son comunes.
 */
export class Root {
    id: number
    /** Siempre uno. */
    renderer: Renderer[]
    /** La instancia raíz (ninguna mientras se monta). */
    top: rc<Instance>[] = []
    /** Enseña lo que haya cambiado. */
    present: () => void
    columns: Signal<number>
    rows: Signal<number>
    staleIds: number[] = []
    /** Lo que se ha repetido desde la última vez; solo si `tracks`. */
    ran: number[] = []
    tracks: boolean = false
    treeChanged: boolean = false
    // Foco.
    focusIds: number[] = []        // instancia de cada elemento enfocable
    focusSlots: number[] = []      // cuál de sus useFocus
    focusIndex: number = 0
    focusedId: number = -1
    focusedSlot: number = 0
    keyIds: number[] = []
    animatedIds: number[] = []
    trapView: number = -1          // diálogo que retiene el foco, o -1
    savedIds: number[] = []        // foco anterior a cada diálogo abierto
    savedSlots: number[] = []
    traps: number[] = []

    constructor(id: number, renderer: Renderer[], present: () => void, columns: number, rows: number) {
        this.id = id
        this.renderer = renderer
        this.present = present
        this.columns = signal<number>(columns)
        this.rows = signal<number>(rows)
    }
}

let nextId = 0
let nextSlot = 0
let nextRoot = 1
let instances: Map<number, rc<Instance>> = new Map<number, rc<Instance>>()
let running: rc<Instance>[] = []
let pendingEffects: (() => void)[] = []
let contextNames: string[] = []
let contextValues: string[] = []

// La pantalla número 0 es para lo que se crea fuera de una: ver useDefaultRenderer.
const noRenderer: Renderer[] = []
let roots: rc<Root>[] = [new Root(0, noRenderer, noop, 80, 24)]
// La que se está renderizando o atendiendo.
let active: rc<Root> = roots[0]

/** El renderizador de lo que se crea fuera de una pantalla. Sin `replace`, solo si
 *  aún no hay ninguno. */
export function useDefaultRenderer(renderer: Renderer, replace: boolean): void {
    let loose: rc<Root> = roots[0]
    if (replace || loose.renderer.length == 0) { loose.renderer = [renderer] }
}

/** La pantalla que se está renderizando o atendiendo. */
export function activeRoot(): rc<Root> { return active }

/** Cambia de pantalla y devuelve la anterior. */
export function enterRoot(root: rc<Root>): rc<Root> {
    const before = active
    active = root
    return before
}

/** La pantalla para la que se está pintando: "tui" o "web". Para lo poco que tenga que
 *  ser distinto del todo; lo demás, en `style`. */
export function surface(): string { return active.renderer[0].surface() }

/** Las pantallas abiertas. */
export function openRoots(): rc<Root>[] { return roots.slice(1) }

function rootOf(id: number): rc<Root> {
    for (let i = 1; i < roots.length; i++) {
        if (roots[i].id == id) { return roots[i] }
    }
    return roots[0]
}

/** Columnas de la pantalla. Suscribe a quien lo lee. */
export function screenColumns(): number { return active.columns.get() }

/** Filas de la pantalla. Suscribe a quien lo lee. */
export function screenRows(): number { return active.rows.get() }

/** Tamaño de la pantalla: [columnas, filas]. El componente se repite si cambia. */
export function useScreenSize(): [number, number] { return [screenColumns(), screenRows()] }

function markStale(id: number): void {
    const found = instances.get(id)
    if (found === undefined) { return }
    let inst: rc<Instance> = found
    if (inst.stale) { return }
    inst.stale = true
    let root: rc<Root> = rootOf(inst.root)
    root.staleIds.push(id)
    requestUpdate()
}

function current(): rc<Instance> {
    return running[running.length - 1]
}

function createInstance(segment: string, render: () => View): rc<Instance> {
    const id = nextId
    nextId = nextId + 1
    const observer: rc<Observer> = new Observer(() => { markStale(id) }, noop)
    const depth = running.length == 0 ? 0 : current().depth + 1
    const parent = running.length == 0 ? -1 : current().id
    let inst: rc<Instance> = new Instance(id, active.id, segment, parent, depth, render, observer)
    inst.contextNames = contextNames
    inst.contextValues = contextValues
    instances.set(id, inst)
    return inst
}

function unmount(target: rc<Instance>): void {
    let inst: rc<Instance> = target
    for (let i = 0; i < inst.kids.length; i++) { unmount(inst.kids[i]) }
    for (let i = 0; i < inst.cleanups.length; i++) { callVoid(inst.cleanups[i]) }
    for (let i = 0; i < inst.drops.length; i++) { callVoid(inst.drops[i]) }
    disposeObserver(inst.observer)
    inst.kids = []
    inst.cleanups = []
    inst.drops = []
    instances.delete(inst.id)
}

/** Ejecuta el componente y sustituye su contenido. */
function run(target: rc<Instance>): void {
    let inst: rc<Instance> = target
    inst.stale = false
    inst.hookCursor = 0
    inst.childCursor = 0
    inst.effectCursor = 0
    inst.cleanupCursor = 0
    inst.focusHandlers = []
    inst.keyNames = []
    inst.keyHandlers = []
    inst.pasteHandlers = []
    inst.fileHandlers = []
    inst.audioHandlers = []
    inst.eventHandlers = []
    inst.ownFocus = false
    inst.animated = false
    inst.previous = inst.kids
    inst.kids = []
    for (let i = 0; i < inst.previous.length; i++) {
        let kid: rc<Instance> = inst.previous[i]
        kid.shown = false
    }

    const names = contextNames
    const values = contextValues
    contextNames = inst.contextNames
    contextValues = inst.contextValues
    unsubscribeAll(inst.observer)
    running.push(inst)
    beginTracking(inst.observer)
    const content = call<View>(inst.render)
    endTracking()
    running.pop()
    contextNames = names
    contextValues = values

    for (let i = 0; i < inst.previous.length; i++) {
        const kid: rc<Instance> = inst.previous[i]
        if (kid.shown) { continue }
        if (kid.keep) { inst.kids.push(kid) } else { unmount(kid) }
    }
    inst.previous = []
    let view: View = inst.view
    view.children = [content]
    adopt(view)
    invalidate(view)
    let root: rc<Root> = active
    root.treeChanged = true
    if (root.tracks) { root.ran.push(inst.id) }
}

function findKid(parent: rc<Instance>, segment: string, hint: number): rc<Instance> | undefined {
    if (hint < parent.previous.length && parent.previous[hint].segment == segment) { return parent.previous[hint] }
    for (let i = 0; i < parent.previous.length; i++) {
        if (parent.previous[i].segment == segment) { return parent.previous[i] }
    }
    return undefined
}

function hasKid(parent: rc<Instance>, segment: string): boolean {
    for (let i = 0; i < parent.kids.length; i++) {
        if (parent.kids[i].segment == segment) { return true }
    }
    return false
}

function child(segment: string, unique: boolean, keep: boolean, render: () => View): View {
    if (never) { keptRenders.push(render) }
    if (running.length == 0) {
        const alone = createInstance(segment, render)
        run(alone)
        return alone.view
    }
    let parent: rc<Instance> = current()
    let name = segment
    const at = parent.kids.length
    const same = at < parent.previous.length && parent.previous[at].segment == segment && !parent.previous[at].shown
    if (!unique && !same) {
        // Dos hermanos con la misma key no deben compartir estado.
        let n = 2
        while (hasKid(parent, name)) {
            name = segment + "~" + numberToString(n)
            n = n + 1
        }
    }
    const found = findKid(parent, name, at)
    if (found !== undefined) {
        let inst: rc<Instance> = found
        inst.render = render
        inst.shown = true
        inst.contextNames = contextNames
        inst.contextValues = contextValues
        parent.kids.push(inst)
        run(inst)
        return inst.view
    }
    let inst: rc<Instance> = createInstance(name, render)
    inst.keep = keep
    parent.kids.push(inst)
    run(inst)
    return inst.view
}

/**
 * Componente con estado propio, identificado por `key`:
 *
 *   ...tareas.map((t: Tarea): View => component(t.id, () => Fila(t)))
 *
 * Usa una key estable (un id, no la posición) en listas y en componentes que
 * aparecen y desaparecen.
 */
export function component(key: string, render: () => View): View {
    return child("=" + key, false, false, render)
}

/** Igual, identificado por su posición entre los hermanos sin key. */
export function component(render: () => View): View {
    return control("", render)
}

/** Como `component(render)`, para los componentes de la librería: `kind` evita
 *  que uno herede el estado de otro de distinta clase. */
export function control(kind: string, render: () => View): View {
    let n = 0
    if (running.length > 0) {
        let parent: rc<Instance> = current()
        n = parent.childCursor
        parent.childCursor = n + 1
    }
    return child("?" + kind + numberToString(n), true, false, render)
}

/**
 * Como `component`, pero conserva su estado aunque deje de mostrarse (p. ej. la
 * selección de una tabla en una pestaña oculta), mientras viva su padre.
 */
export function keepAlive(key: string, render: () => View): View {
    return child("=" + key, false, true, render)
}

// ═══ Estado ═════════════════════════════════════════════════════════════

@cppgen function native(text: string): string { return text }

// Guarda un objeto de cualquier tipo por número de hook. El dialecto no tiene
// variables globales genéricas: una por tipo, dentro de la plantilla de C++.
function slotObject<C>(slot: number, fresh: rc<C>, drop: boolean): rc<C> {
    native("static std::unordered_map<long long, std::decay_t<decltype(fresh)>> all; const long long k = static_cast<long long>(slot); if (drop) { all.erase(k); return fresh; } return all.try_emplace(k, fresh).first->second;")
    return fresh
}

/** Lo que esta instancia guardó en esta posición; la primera vez, `fresh`. */
function persist<C>(fresh: rc<C>): rc<C> {
    let inst: rc<Instance> = current()
    const n = inst.hookCursor
    inst.hookCursor = n + 1
    if (n < inst.slots.length) { return slotObject<C>(inst.slots[n], fresh, false) }
    const slot = nextSlot
    nextSlot = nextSlot + 1
    inst.slots.push(slot)
    inst.drops.push(() => { slotObject<C>(slot, fresh, true) })
    return slotObject<C>(slot, fresh, false)
}

/**
 * Señal propia del componente. Leerla con `get()` suscribe a quien la lee, que
 * puede ser solo un trozo: Text(() => `n = ${n.get()}`) se actualiza sin
 * volver a ejecutar el componente.
 */
export function useSignal<T>(initial: T): Signal<T> {
    const fresh: rc<Cell<T>> = new Cell<T>(initial)
    return new Signal<T>(persist<Cell<T>>(fresh))
}

/**
 * Estado al estilo React, de cualquier tipo: el valor y la función que lo
 * cambia. Por debajo es una señal.
 *
 *   const [count, setCount] = useState(0)
 */
export function useState<T>(initial: T): [T, (value: T) => void] {
    const s = useSignal<T>(initial)
    return [s.get(), (value: T) => { s.set(value) }]
}

/** Objeto mutable que se conserva entre renders; cambiarlo no repinta. */
export function useRef<C>(initial: rc<C>): rc<C> {
    return persist<C>(initial)
}

/** Caja para compartir un valor sin copiarlo en cada closure que lo usa. */
export class Shared<T> {
    value: T

    constructor(value: T) {
        this.value = value
    }
}

export function share<T>(value: T): rc<Shared<T>> {
    const box: rc<Shared<T>> = new Shared<T>(value)
    return box
}

/** Valor derivado de señales; el componente solo se repite si el valor cambia. */
export function useComputed<T>(fn: () => T): T {
    const created = current().hookCursor >= current().slots.length
    if (created) {
        const fresh = computedCell<T>(fn)
        let inst: rc<Instance> = current()
        inst.drops.push(() => { disposeObserver(fresh.observer) })
        const cell = persist<ComputedCell<T>>(fresh)
        return new Computed<T>(cell).get()
    }
    const empty: rc<ComputedCell<T>> = new ComputedCell<T>(fn, new Observer(noop, noop))
    const cell = persist<ComputedCell<T>>(empty)
    replaceComputed<T>(cell, fn)
    return new Computed<T>(cell).get()
}

/**
 * Lee una parte de un store. El componente solo se repite si cambia lo que
 * devuelve `select` (números, strings y booleanos; un array u objeto cuenta
 * como cambio cada vez que cambia el store).
 */
export function useStore<T, U>(store: Store<T>, select: (state: T) => U): U {
    return useComputed<U>(() => select(store.get()))
}

// ═══ Efectos ════════════════════════════════════════════════════════════

/**
 * Ejecuta `effect` después de pintar, la primera vez y cada vez que cambie
 * algún valor de `deps`. Con `[]`, solo al montar.
 */
export function useEffect(effect: () => void, deps: string[]): void {
    let inst: rc<Instance> = current()
    const n = inst.effectCursor
    inst.effectCursor = n + 1
    let joined = "#"
    for (let i = 0; i < deps.length; i++) { joined += numberToString(deps[i].length) + ":" + deps[i] }
    if (n < inst.effectDeps.length) {
        if (inst.effectDeps[n] == joined) { return }
        inst.effectDeps[n] = joined
    } else {
        inst.effectDeps.push(joined)
    }
    pendingEffects.push(effect)
}

/** Ejecuta `cleanup` cuando el componente se desmonta (o al salir). */
export function useUnmount(cleanup: () => void): void {
    let inst: rc<Instance> = current()
    outlives(cleanup)
    const n = inst.cleanupCursor
    inst.cleanupCursor = n + 1
    if (n < inst.cleanups.length) { inst.cleanups[n] = cleanup } else { inst.cleanups.push(cleanup) }
}

// ═══ Contexto ═══════════════════════════════════════════════════════════

/**
 * Da un valor a todo lo que se cree dentro de `render`, sin pasarlo por props:
 *
 *   provide("usuario", "ana", () => Cabecera())     // dentro: useContext("usuario", "")
 */
export function provide(name: string, value: string, render: () => View): View {
    const names = contextNames
    const values = contextValues
    contextNames = [...names, name]
    contextValues = [...values, value]
    const view = render()
    contextNames = names
    contextValues = values
    return view
}

/** El valor de `name` del `provide` más cercano, o `fallback`. */
export function useContext(name: string, fallback: string): string {
    for (let i = contextNames.length - 1; i >= 0; i--) {
        if (contextNames[i] == name) { return contextValues[i] }
    }
    return fallback
}

// ═══ Teclado y foco ═════════════════════════════════════════════════════

/** Ejecuta `handler` cuando se pulsa `key` ("q", "ctrl+r", "up"…). */
export function useKey(key: string, handler: () => void): void {
    let inst: rc<Instance> = current()
    outlives(handler)
    inst.keyNames.push(key)
    inst.keyHandlers.push(handler)
}

/**
 * Recibe lo que se pega antes que el control con foco, con sus saltos de línea.
 * Devuelve true si se queda con ello; si no, sigue su camino. Como en useKey,
 * los de fuera van antes que los de dentro.
 */
export function usePaste(handler: (text: string) => boolean): void {
    let inst: rc<Instance> = current()
    if (never) { keptPastes.push(handler) }
    inst.pasteHandlers.push(handler)
}

/**
 * Recibe los archivos que llegan de la pantalla. En la web, los que se pegan, se sueltan
 * sobre la página o se eligen con `FilePicker`; en el terminal no llega ninguno (allí lo
 * soltado se pega como una ruta: ver `usePaste`).
 */
export function useFiles(handler: (files: PastedFile[]) => void): void {
    let inst: rc<Instance> = current()
    if (never) { keptFiles.push(handler) }
    inst.fileHandlers.push(handler)
}

/** Recibe lo que cuenta la pantalla que está grabando: ver `listen`. */
export function useAudio(handler: (event: AudioEvent) => void): void {
    let inst: rc<Instance> = current()
    if (never) { keptAudio.push(handler) }
    inst.audioHandlers.push(handler)
}

/**
 * Hace enfocable el componente. `handler` recibe las teclas cuando tiene el
 * foco y devuelve true si las consumió. Devuelve si tiene el foco ahora.
 */
export function useFocus(handler: (k: Key) => boolean): boolean {
    let inst: rc<Instance> = current()
    if (never) { keptHandlers.push(handler) }
    inst.focusHandlers.push(handler)
    return inst.id == active.focusedId && inst.focusHandlers.length - 1 == active.focusedSlot
}

function setFocus(root: rc<Root>, id: number, slot: number): void {
    let r: rc<Root> = root
    if (id == r.focusedId && slot == r.focusedSlot) { return }
    const before = r.focusedId
    r.focusedId = id
    r.focusedSlot = slot
    markStale(before)
    markStale(id)
}

function firstFocus(root: rc<Root>): void {
    let r: rc<Root> = root
    r.focusIndex = 0
    setFocus(r, -1, 0)
    r.treeChanged = true
}

/** Devuelve el foco al primer elemento enfocable (fuera de una pantalla, en todas). */
export function resetFocus(): void {
    if (active.id != 0) { firstFocus(active) } else { for (const root of openRoots()) { firstFocus(root) } }
    requestUpdate()
}

/** Pasa el foco a ese elemento, si puede tenerlo. */
export function focusOn(root: rc<Root>, id: number, slot: number): void {
    let r: rc<Root> = root
    const at = findFocus(r, id, slot)
    if (at < 0) { return }
    r.focusIndex = at
    setFocus(r, id, slot)
}

// ═══ Avisos del navegador ═══════════════════════════════════════════════

/**
 * Registra qué hacer cuando el navegador avisa y devuelve el nombre del aviso,
 * para ponerlo en un atributo (ver html/markup.ts). `handler` recibe su valor.
 */
export function useEvent(handler: (value: string) => void): string {
    let inst: rc<Instance> = current()
    if (never) { keptEvents.push(handler) }
    inst.eventHandlers.push(handler)
    return numberToString(inst.id) + "." + numberToString(inst.eventHandlers.length - 1)
}

/** El nombre del último useFocus, para el elemento de dentro que tendrá el foco. */
export function useOwnFocus(): string {
    let inst: rc<Instance> = current()
    inst.ownFocus = true
    return numberToString(inst.id) + "." + numberToString(Math.max(0, inst.focusHandlers.length - 1))
}

/** Atiende un aviso. Si el componente ya no está, no hace nada. */
export function dispatchEvent(id: number, index: number, value: string): void {
    const found = instances.get(id)
    if (found === undefined || index < 0 || index >= found.eventHandlers.length) { return }
    const handler = found.eventHandlers[index]
    handler(value)
}

/** Las vistas de un componente: una, o ninguna si ya no está. */
export function viewsOf(id: number): View[] {
    const found = instances.get(id)
    return found === undefined ? [] : [found.view]
}

/** Si un componente no se ve, o está dentro de alguno de `ids`. */
export function isCovered(id: number, ids: constRef<number[]>): boolean {
    const found = instances.get(id)
    return found === undefined ? true : isInside(found, ids)
}

function isInside(inst: rc<Instance>, ids: constRef<number[]>): boolean {
    if (!inst.shown) { return true }
    if (inst.parent < 0) { return false }
    return ids.includes(inst.parent) || isCovered(inst.parent, ids)
}

export function findInstance(id: number): rc<Instance> | undefined { return instances.get(id) }

/** Mientras el componente la llame, se repite en cada tick (spinners). */
export function useAnimation(): number {
    let inst: rc<Instance> = current()
    inst.animated = true
    return Date.now()
}

function collectInstance(root: rc<Root>, inst: rc<Instance>, reachable: boolean): void {
    let r: rc<Root> = root
    if (inst.animated) { r.animatedIds.push(inst.id) }
    if (!reachable) { return }
    for (let i = 0; i < inst.focusHandlers.length; i++) {
        r.focusIds.push(inst.id)
        r.focusSlots.push(i)
    }
    if (inst.keyNames.length > 0 || inst.pasteHandlers.length > 0 || inst.fileHandlers.length > 0 || inst.audioHandlers.length > 0) { r.keyIds.push(inst.id) }
}

// Recorre lo que se ve, en el orden en que se ve: quién puede tener el foco,
// los atajos y las animaciones.
//
// `scope` es el diálogo en el que estamos (-1 fuera). Solo cuenta lo del último
// diálogo abierto; lo demás no recibe teclas, aunque sigue animándose.
function collect(root: rc<Root>, v: View, scope: number, wrapper: boolean): void {
    let r: rc<Root> = root
    if (!v.interactive) { return }
    let here = scope
    let wraps = false
    if (v.instance >= 0) {
        // El componente que devuelve un diálogo es parte de él: sus atajos valen.
        wraps = painted(v).trap
        if (wraps && !wrapper) {
            here = v.instance
            r.trapView = here
            r.focusIds = []
            r.focusSlots = []
            r.keyIds = []
        }
        const found = instances.get(v.instance)
        if (found !== undefined) { collectInstance(root, found, here == r.trapView) }
    }
    for (let i = 0; i < v.children.length; i++) { collect(root, v.children[i], here, wraps) }
}

function findFocus(root: rc<Root>, id: number, slot: number): number {
    let r: rc<Root> = root
    for (let i = 0; i < r.focusIds.length; i++) {
        if (r.focusIds[i] == id && r.focusSlots[i] == slot) { return i }
    }
    return -1
}

// El foco sigue al elemento aunque cambie de posición; si ha desaparecido, pasa
// al que ocupa su sitio. Al abrir un diálogo va a su primer elemento y al
// cerrarlo vuelve a donde estaba.
function settleFocus(root: rc<Root>): void {
    let r: rc<Root> = root
    const before = r.trapView
    r.trapView = -1
    r.focusIds = []
    r.focusSlots = []
    r.keyIds = []
    r.animatedIds = []
    collect(root, root.top[0].view, -1, false)
    if (r.trapView != before) {
        let level = -1
        for (let i = 0; i < r.traps.length; i++) {
            if (r.traps[i] == r.trapView) { level = i }
        }
        if (r.trapView >= 0 && level < 0) {
            r.traps.push(r.trapView)
            r.savedIds.push(r.focusedId)
            r.savedSlots.push(r.focusedSlot)
            r.focusIndex = 0
            setFocus(root, -1, 0)
        } else {
            while (r.traps.length > level + 1) {
                const at = findFocus(root, r.savedIds[r.savedIds.length - 1], r.savedSlots[r.savedSlots.length - 1])
                r.traps.pop()
                r.savedIds.pop()
                r.savedSlots.pop()
                if (at >= 0) { setFocus(root, r.focusIds[at], r.focusSlots[at]) }
            }
        }
    }
    if (r.focusIds.length == 0) { return }
    const at = findFocus(root, r.focusedId, r.focusedSlot)
    if (at >= 0) {
        r.focusIndex = at
        return
    }
    if (r.focusIndex >= r.focusIds.length) { r.focusIndex = r.focusIds.length - 1 }
    setFocus(root, r.focusIds[r.focusIndex], r.focusSlots[r.focusIndex])
}

function moveFocus(root: rc<Root>, delta: number): void {
    let r: rc<Root> = root
    const n = r.focusIds.length
    if (n == 0) { return }
    r.focusIndex = (r.focusIndex + delta + n) % n
    setFocus(root, r.focusIds[r.focusIndex], r.focusSlots[r.focusIndex])
}

function runShortcut(inst: rc<Instance>, k: Key): boolean {
    for (let i = 0; i < inst.keyNames.length; i++) {
        if (isKey(k, inst.keyNames[i])) {
            callVoid(inst.keyHandlers[i])
            return true
        }
    }
    return false
}

function runPaste(inst: rc<Instance>, text: string): boolean {
    for (let i = 0; i < inst.pasteHandlers.length; i++) {
        const handler = inst.pasteHandlers[i]
        if (handler(text)) { return true }
    }
    return false
}

/**
 * Reparte una tecla. Lo pegado pasa antes por usePaste. Prioridad: tab mueve el foco; después el elemento
 * enfocado; después los atajos de useKey; y por último las flechas mueven el foco.
 */
export function dispatchKey(root: rc<Root>, k: Key): void {
    if (k.name == "tab") {
        moveFocus(root, k.shift ? -1 : 1)
        return
    }
    if (k.name == "paste") {
        for (let i = 0; i < root.keyIds.length; i++) {
            const found = instances.get(root.keyIds[i])
            if (found !== undefined && runPaste(found, k.ch)) { return }
        }
    }
    if (root.focusIndex < root.focusIds.length) {
        const found = instances.get(root.focusIds[root.focusIndex])
        if (found !== undefined) {
            const handler = found.focusHandlers[root.focusSlots[root.focusIndex]]
            if (handler(k)) { return }
        }
    }
    for (let i = 0; i < root.keyIds.length; i++) {
        const found = instances.get(root.keyIds[i])
        if (found !== undefined && runShortcut(found, k)) { return }
    }
    if (k.name == "left" || k.name == "up") { moveFocus(root, -1); return }
    if (k.name == "right" || k.name == "down") { moveFocus(root, 1) }
}

/** Solo los atajos de useKey, para cuando nada tiene el foco. */
export function dispatchShortcut(root: rc<Root>, k: Key): void {
    for (let i = 0; i < root.keyIds.length; i++) {
        const found = instances.get(root.keyIds[i])
        if (found !== undefined && runShortcut(found, k)) { return }
    }
}

/** Lo pegado, a los usePaste. Devuelve si alguno se ha quedado con ello. */
export function dispatchPaste(root: rc<Root>, text: string): boolean {
    for (let i = 0; i < root.keyIds.length; i++) {
        const found = instances.get(root.keyIds[i])
        if (found !== undefined && runPaste(found, text)) { return true }
    }
    return false
}

function addKeys(out: string[], inst: rc<Instance>): string[] {
    const pastes = inst.pasteHandlers.length > 0 ? [...inst.keyNames, "paste"] : inst.keyNames
    const added = inst.fileHandlers.length > 0 ? [...pastes, "files"] : pastes
    return [...out, ...added.filter((name: string): boolean => !out.includes(name))]
}

/** Los archivos, al primer useFiles que se vea. Devuelve si alguno los ha recibido. */
export function dispatchFiles(root: rc<Root>, files: PastedFile[]): boolean {
    for (let i = 0; i < root.keyIds.length; i++) {
        const found = instances.get(root.keyIds[i])
        if (found !== undefined && found.fileHandlers.length > 0) {
            const handler = found.fileHandlers[0]
            handler(files)
            return true
        }
    }
    return false
}

/** Lo que cuenta una grabación, al primer useAudio que se vea. */
export function dispatchAudio(root: rc<Root>, event: AudioEvent): boolean {
    for (let i = 0; i < root.keyIds.length; i++) {
        const found = instances.get(root.keyIds[i])
        if (found !== undefined && found.audioHandlers.length > 0) {
            const handler = found.audioHandlers[0]
            handler(event)
            return true
        }
    }
    return false
}

/** Las teclas que atiende ahora algún useKey, y "paste" si hay un usePaste. */
export function boundKeys(root: rc<Root>): string[] {
    let out: string[] = []
    for (let i = 0; i < root.keyIds.length; i++) {
        const found = instances.get(root.keyIds[i])
        if (found !== undefined) { out = addKeys(out, found) }
    }
    return out
}

// ═══ Motor ══════════════════════════════════════════════════════════════

/** Abre una pantalla y monta en ella `app`. */
export function openRoot(app: () => View, renderer: Renderer, present: () => void, columns: number, rows: number, tracks: boolean): rc<Root> {
    outlives(present)
    let root: rc<Root> = new Root(nextRoot, [renderer], present, columns, rows)
    root.tracks = tracks
    nextRoot = nextRoot + 1
    roots.push(root)
    const before = enterRoot(root)
    const top = createInstance("root", app)
    root.top = [top]
    run(top)
    enterRoot(before)
    return root
}

/** Cierra una pantalla: ejecuta todos sus useUnmount. */
export function closeRoot(root: rc<Root>): void {
    let r: rc<Root> = root
    if (r.top.length == 0) { return }
    const before = enterRoot(r)
    unmount(r.top[0])
    enterRoot(before)
    r.top = []
    r.staleIds = []
    r.present = noop
    roots = roots.filter((one: rc<Root>): boolean => one.id != r.id)
    if (active.id == r.id) { active = roots[0] }
    if (roots.length == 1) { pendingEffects = [] }
}

/** Vuelve a ejecutarlo todo (p. ej. al cambiar de tema). */
export function refreshRoots(): void {
    for (let i = 1; i < roots.length; i++) { markStale(roots[i].top[0].id) }
}

// Lo que conserva keepAlive sin mostrarse no se repite hasta que vuelve.
function isHidden(inst: rc<Instance>): boolean {
    let i: rc<Instance> = inst
    while (i.shown) {
        const up = instances.get(i.parent)
        if (up === undefined) { return false }
        i = up
    }
    return true
}

// Repite el componente si está a esa profundidad o por encima. Devuelve la suya
// si queda para otra vuelta, o -1.
function runAtDepth(inst: rc<Instance>, depth: number): number {
    if (!inst.stale || isHidden(inst)) { return -1 }
    if (inst.depth > depth) { return inst.depth }
    run(inst)
    return -1
}

// De arriba abajo: al repetirse un componente ya repite a los de dentro.
function runStale(ids: number[]): void {
    let depth = 0
    while (depth >= 0) {
        let next = -1
        for (let i = 0; i < ids.length; i++) {
            const found = instances.get(ids[i])
            const left = found !== undefined ? runAtDepth(found, depth) : -1
            if (left >= 0 && (next < 0 || left < next)) { next = left }
        }
        depth = next
    }
}

/** Vuelve a ejecutar los componentes cuyas señales cambiaron. */
export function updateStale(root: rc<Root>): void {
    let r: rc<Root> = root
    // Tope por si un componente cambia su propio estado sin parar.
    for (let pass = 0; pass < 25; pass++) {
        settleComputed()
        if (r.staleIds.length == 0 && !r.treeChanged) { return }
        if (r.staleIds.length > 0) {
            const ids = r.staleIds
            r.staleIds = []
            runStale(ids)
        }
        if (r.treeChanged) {
            r.treeChanged = false
            settleFocus(r)
        }
    }
}

/** Ejecuta los useEffect pendientes. Devuelve si había alguno. */
export function runPendingEffects(): boolean {
    if (pendingEffects.length == 0) { return false }
    const effects = pendingEffects
    pendingEffects = []
    for (let i = 0; i < effects.length; i++) { callVoid(effects[i]) }
    return true
}

/** Repite los componentes animados que se ven en alguna pantalla. */
export function tickAnimations(): void {
    for (let i = 1; i < roots.length; i++) {
        const ids = roots[i].animatedIds
        for (let j = 0; j < ids.length; j++) { markStale(ids[j]) }
    }
}
