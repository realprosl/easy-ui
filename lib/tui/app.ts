// Arranque: montar un componente en el terminal, o en memoria para probarlo.
import process from "estatic:process"
import { readKeys, isKey } from "../keys"
import { callVoid } from "../core/call"
import { noop } from "../core/signal"
import { View, painted } from "../core/view"
import { Root, openRoot, closeRoot, openRoots, dispatchKey, useDefaultRenderer } from "../core/component"
import { update, inRoot, startLoop } from "../core/engine"
import { paint } from "./paint"
import { Terminal } from "./renderer"
import { enterScreen, leaveScreen, draw, pollSize, columnsNow, rowsNow } from "./screen"

// La pantalla del terminal (una como mucho).
let mounted: rc<Root>[] = []
let onFrame: () => void = noop

/** Termina el programa: desmonta todo, restaura el terminal y sale. */
function leave(code: number): void {
    for (const root of openRoots()) { closeRoot(root) }
    mounted = []
    leaveScreen()
    stopLoop()
    // stopLoop no cierra el proceso mientras viven stdin y el intervalo.
    process.exit(code)
}

const terminal: Terminal = new Terminal(leave)
// Lo que se crea fuera de una pantalla es para el terminal.
useDefaultRenderer(terminal, true)

function frameLines(): string[] {
    if (mounted.length == 0 || mounted[0].top.length == 0) { return [] }
    return painted(mounted[0].top[0].view).lines
}

// Pinta lo que haya cambiado y enseña el frame.
function present(): void {
    if (mounted.length == 0) { return }
    const root = mounted[0]
    paint(root.top[0].view, "", root.columns.peek())
    callVoid(onFrame)
}

function start(app: () => View, frame: () => void): void {
    if (mounted.length > 0) { closeRoot(mounted[0]) }
    onFrame = frame
    mounted = [openRoot(app, terminal, present, columnsNow(), rowsNow(), false)]
    update()
}

// Cada tecla ve los handlers del estado que dejó la anterior.
function handleInput(chunk: string): void {
    const keys = readKeys(chunk)
    for (let i = 0; i < keys.length; i++) {
        if (isKey(keys[i], "ctrl+c")) {
            leave(0)
            return
        }
        if (mounted.length == 0) { return }
        const root = mounted[0]
        const key = keys[i]
        inRoot(root, () => { dispatchKey(root, key) })
    }
}

/**
 * Monta un componente a pantalla completa. Se actualiza cuando cambia alguna
 * señal, con el tamaño del terminal y mientras haya animaciones. ctrl+c sale
 * siempre.
 */
export function mount(app: () => View): void {
    enterScreen()
    startLoop()
    start(app, () => { draw(mounted[0].top[0].view, mounted[0].columns.peek(), mounted[0].rows.peek()) })
    process.stdin.on("data", (chunk: string) => { handleInput(chunk) })
    setInterval(() => { if (mounted.length > 0) { pollSize(mounted[0]) } }, 80)
}

// ── Sin terminal ────────────────────────────────────────────────────────

/**
 * Monta `app` en memoria (desmonta lo anterior) y devuelve sus líneas. Sirve
 * para imprimir una vista suelta y para probar componentes; sigue con
 * `sendInput` y `flush`.
 */
export function render(app: () => View): string[] {
    start(app, noop)
    return frameLines()
}

/** Igual; `onPaint` recibe cada frame antes de que corran sus efectos. */
export function render(app: () => View, onPaint: (lines: string[]) => void): string[] {
    start(app, () => { onPaint(frameLines()) })
    return frameLines()
}

/** Simula teclas (tal como llegan de stdin) y devuelve las líneas. */
export function sendInput(chunk: string): string[] {
    handleInput(chunk)
    return frameLines()
}

/** Aplica los cambios pendientes y devuelve las líneas. */
export function flush(): string[] {
    update()
    return frameLines()
}
