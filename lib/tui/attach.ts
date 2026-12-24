// Este terminal como pantalla de un programa que corre en otro equipo (serve con `terminal`).
// Aquí no se pinta nada: se escribe lo que llega y se manda lo que se teclea.
import process from "estatic:process"
import { spawnSync } from "estatic:child_process"
import terminal from "estatic:terminal"
import { WebSocket, connect } from "estatic:websocket"
import { CLEAR_SCREEN, moveTo } from "../ansi"
import { enterScreen, leaveScreen, columnsNow, rowsNow } from "./screen"

let live: WebSocket[] = []
let entered = false
let size = ""
let recorder: ((action: string) => void)[] = []

/** Quién graba con el micrófono de este equipo cuando lo pide el programa (`listen`): recibe "start", "stop" o
 *  "cancel" y contesta con `sendAudio`. Sin él se dice que no se puede. */
export function useRecorder(work: (action: string) => void): void { recorder = [work] }

/** Cuenta cómo va: "listening", "level" (0 a 8), "error" (por qué) o "done" (el WAV entero, de 4 MB como mucho). */
export function sendAudio(kind: string, data: string): void {
    if (live.length > 0) { live[0].sendBytes("a" + kind + "\n" + data) }
}

function visit(url: string): void {
    if (!url.startsWith("https://")) { return }
    spawnSync("/bin/sh", ["-c", "{ xdg-open \"$1\" || open \"$1\"; } >/dev/null 2>&1 </dev/null &", "sh", url])
}

function record(action: string): void {
    if (recorder.length == 0) { if (action == "start") { sendAudio("error", "este terminal no sabe grabar") } return }
    const work = recorder[0]
    work(action)
}

function sizeNow(): string { return numberToString(columnsNow()) + "," + numberToString(rowsNow()) }

function finish(code: number): void {
    leaveScreen()
    process.exit(code)
}

// "https://equipo/p/tienda" + "/p/otra/" -> "https://equipo/p/otra/"
function moved(address: string, path: string): string {
    const start = address.indexOf("://") + 3
    const slash = address.indexOf("/", start)
    return (slash < 0 ? address : address.slice(0, slash)) + path
}

// La dirección del WebSocket: https://equipo/ -> wss://equipo/terminal
function socketUrl(address: string): string {
    let base = address.split("?")[0].split("#")[0]
    while (base.endsWith("/")) { base = base.slice(0, base.length - 1) }
    const at = base.indexOf("://")
    return (base.startsWith("https://") ? "wss" : "ws") + base.slice(at) + "/terminal?size=" + sizeNow()
}

function explain(problem: string): string {
    if (problem.includes(" 403")) { return "el servidor no acepta la clave, o no reconoce ese nombre" }
    if (problem.includes(" 429")) { return "demasiados intentos con una clave que no vale: espera diez minutos" }
    if (problem.includes(" 404")) { return "ahí no hay ningún programa que admita terminales" }
    if (problem.includes(" 502")) { return "ese programa no está en marcha" }
    return problem
}

function enter(): void {
    if (entered) { return }
    entered = true
    enterScreen()
    size = sizeNow()
    process.stdin.on("data", (chunk: string) => {
        // Sale siempre, aunque el servidor no conteste.
        if (chunk == "\x03" || (live.length == 0 && chunk == "q")) { finish(0) }
        if (live.length > 0) { live[0].sendBytes("k" + chunk) }
    })
    setInterval(() => {
        const now = sizeNow()
        if (now == size) { return }
        size = now
        if (live.length > 0) { live[0].sendBytes("s" + now) }
    }, 200)
}

/**
 * Conecta este terminal a `address` (http o https). No vuelve mientras dure. Si la conexión se
 * corta, lo intenta otra vez hasta que vuelva; ctrl+c sale siempre. Solo devuelve algo, el motivo,
 * si no ha llegado a conectar. `opened` se llama cada vez que conecta.
 */
export async function attach(address: string, key: string, opened: () => void): Promise<string> {
    let wait = 1000
    let place = address
    while (true) {
        const made = await connect(socketUrl(place), { headers: { Authorization: "Bearer " + key }, timeout: 15000 })
        if (!made.isOk()) {
            const problem = made.error().message
            // Está arrancando.
            if (problem.includes(" 503")) { await sleep(300); continue }
            // El de esa ruta no puede: se vuelve al principio.
            if (problem.includes(" 502") && entered && place != moved(address, "/")) { place = moved(address, "/"); continue }
            // Si dice que no, dirá que no otra vez.
            const refused = problem.includes(" 403") || problem.includes(" 429") || problem.includes(" 404")
            if (!entered) { return explain(problem) }
            if (refused) { leaveScreen(); return explain(problem) }
            terminal.write(CLEAR_SCREEN + moveTo(1, 1) + "Sin conexión con " + address + ". Reintentando…" + moveTo(2, 1) + "ctrl+c o q para salir")
            terminal.flush()
            await sleep(wait)
            wait = Math.min(15000, wait * 2)
            continue
        }
        wait = 1000
        const socket = made.value()
        live = [socket]
        enter()
        opened()
        let open = true
        let cut = true
        while (open) {
            // El servidor da señales cada 15 s, pero receive las contesta sin contarlo.
            const message = await socket.receive()
            if (!message.isOk()) { open = false; continue }
            const data = message.value().data
            if (data == "q") { finish(0) }
            if (data.startsWith("u")) { visit(data.slice(1)) }
            if (data.startsWith("l")) { record(data.slice(1)) }
            if (data.startsWith("g")) { place = moved(address, data.slice(1)); open = false; cut = false }
            if (data.startsWith("d")) { terminal.write(data.slice(1)); terminal.flush() }
        }
        live = []
        if (!cut) { socket.destroy(); continue }
        terminal.write(CLEAR_SCREEN + moveTo(1, 1) + "Se ha cortado la conexión con " + address + ". Reintentando…" + moveTo(2, 1) + "ctrl+c o q para salir")
        terminal.flush()
        await sleep(500)
    }
    return ""
}
