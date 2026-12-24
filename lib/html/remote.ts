// Terminales que se conectan desde otro equipo (lib/tui/attach.ts): cada uno es una pantalla
// más, pintada aquí con caracteres. Por un WebSocket, en mensajes binarios:
//
//   del terminal   "k" + lo tecleado, tal cual          "s" + "columnas,filas"
//                  "a" + tipo + "\n" + texto, o el WAV con "done": lo que cuenta una grabación
//   de aquí        "d" + lo que hay que escribir en él   "q": se acabó   "g" + ruta: sigue en esa   "l" + acción: ver `listen`
//                  "u" + dirección: la abre en su navegador
import { Socket } from "estatic:net"
import { parseInt } from "estatic:number"
import { spawnSync } from "estatic:child_process"
import { writeFileSync } from "estatic:fs"
import { isKey, KeyReader } from "../keys"
import { View } from "../core/view"
import { Root, AudioEvent, dispatchAudio, openRoot, closeRoot, dispatchKey } from "../core/component"
import { update, inRoot } from "../core/engine"
import { paint } from "../tui/paint"
import { Terminal } from "../tui/renderer"
import { Frame } from "../tui/frame"
import { acceptHead, serverFrame, FrameReader, OP_BINARY, OP_CLOSE, OP_PING, OP_PONG } from "../net/ws"

// Lo que se pega de una vez, como mucho.
const MAX_MESSAGE = 4194304

class Remote {
    id: number
    socket: Socket
    root: rc<Root>[] = []
    frame: Frame = new Frame()
    keys: KeyReader = new KeyReader()
    outbox: string = ""
    writing: boolean = false
    closing: boolean = false

    constructor(id: number, socket: Socket) {
        this.id = id
        this.socket = socket
    }
}

let remotes: Map<number, rc<Remote>> = new Map<number, rc<Remote>>()
let nextRemote = 1

async function pump(id: number): Promise<void> {
    const found = remotes.get(id)
    if (found === undefined) { return }
    let r: rc<Remote> = found
    if (r.writing) { return }
    r.writing = true
    while (r.outbox != "") {
        const data = r.outbox
        r.outbox = ""
        const sent = await r.socket.write(data)
        if (!sent.isOk()) { break }
    }
    r.writing = false
    // Escribe otra vez lo que haya cambiado mientras tanto.
    if (!r.closing) { present(id) } else { r.socket.destroy() }
}

function post(id: number, opcode: number, data: string): void {
    const found = remotes.get(id)
    if (found === undefined) { return }
    let r: rc<Remote> = found
    r.outbox = r.outbox + serverFrame(opcode, data)
    pump(id)
}

function present(id: number): void {
    const found = remotes.get(id)
    if (found === undefined) { return }
    let r: rc<Remote> = found
    // Con una conexión lenta no se acumulan pantallas viejas: se manda la última al acabar.
    if (r.root.length == 0 || r.root[0].top.length == 0 || r.closing || r.writing) { return }
    const root = r.root[0]
    paint(root.top[0].view, "", root.columns.peek())
    const out = r.frame.changes(root.top[0].view, root.columns.peek(), root.rows.peek())
    if (out != "") { post(id, OP_BINARY, "d" + out) }
}

// `exit()` cierra el terminal de quien lo pide, no el programa.
function leave(id: number): void {
    const found = remotes.get(id)
    if (found === undefined) { return }
    let r: rc<Remote> = found
    if (r.closing) { return }
    r.closing = true
    r.outbox = r.outbox + serverFrame(OP_BINARY, "q") + serverFrame(OP_CLOSE, "")
    pump(id)
}

// `go()`: se conecta allí él solo.
function travel(id: number, path: string): void {
    const found = remotes.get(id)
    if (found === undefined || found.closing) { return }
    let r: rc<Remote> = found
    r.closing = true
    r.outbox = r.outbox + serverFrame(OP_BINARY, "g" + path) + serverFrame(OP_CLOSE, "")
    pump(id)
}

function typed(id: number, chunk: string): void {
    const found = remotes.get(id)
    if (found === undefined) { return }
    let r: rc<Remote> = found
    for (const key of r.keys.read(chunk)) {
        if (isKey(key, "ctrl+c")) { leave(id); return }
        if (r.closing || r.root.length == 0) { return }
        const root = r.root[0]
        inRoot(root, () => { dispatchKey(root, key) })
    }
}

function heard(id: number, data: string): void {
    const found = remotes.get(id)
    const eol = data.indexOf("\n")
    if (found === undefined || eol < 0) { return }
    const r: rc<Remote> = found
    if (r.root.length == 0) { return }
    const kind = data.slice(0, eol)
    let event: AudioEvent = { kind: kind, text: "", path: "" }
    if (kind == "done") {
        const made = spawnSync("mktemp", ["-t", "easy-ui-dictado-XXXXXX.wav"])
        const path = made.stdout.trim()
        const saved = made.status == 0 && writeFileSync(path, data.slice(eol + 1)).isOk()
        event = saved ? { kind: "done", text: "", path: path } : { kind: "error", text: "no se puede guardar la grabación", path: "" }
    } else if (kind == "listening" || kind == "level" || kind == "error") {
        event = { kind: kind, text: data.slice(eol + 1, eol + 301), path: "" }
    } else { return }
    const root = r.root[0]
    const given = event
    inRoot(root, () => { dispatchAudio(root, given) })
}

function between(text: string, low: number, high: number): number { return Math.max(low, Math.min(high, parseInt(text))) }

function resized(id: number, text: string): void {
    const found = remotes.get(id)
    const size = text.split(",")
    if (found === undefined || found.root.length == 0 || size.length != 2) { return }
    const root = found.root[0]
    root.columns.set(between(size[0], 20, 1000))
    root.rows.set(between(size[1], 5, 1000))
    update()
}

/** Atiende a un terminal hasta que se va. `key` es su Sec-WebSocket-Key; `early`, lo que ya se ha leído. */
export async function serveTerminal(socket: Socket, app: () => View, key: string, size: string, early: string): Promise<void> {
    const id = nextRemote
    nextRemote = nextRemote + 1
    let r: rc<Remote> = new Remote(id, socket)
    remotes.set(id, r)
    r.outbox = acceptHead(key)
    const parts = size.split(",")
    const columns = parts.length == 2 ? between(parts[0], 20, 1000) : 80
    const rows = parts.length == 2 ? between(parts[1], 5, 1000) : 24
    const terminal: Terminal = new Terminal((code: number): void => { leave(id) })
    terminal.travel = (path: string): void => { travel(id, path) }
    terminal.visit = (url: string): boolean => { post(id, OP_BINARY, "u" + url); return true }
    terminal.hear = (action: string): boolean => { if (action != "") { post(id, OP_BINARY, "l" + action) } return true }
    const root = openRoot(app, terminal, () => { present(id) }, columns, rows, false)
    r.root = [root]
    pump(id)
    update()
    let frames: FrameReader = new FrameReader(MAX_MESSAGE)
    let data = early
    let open = true
    while (open) {
        for (const message of frames.read(data)) {
            if (message.opcode == OP_CLOSE) { open = false }
            else if (message.opcode == OP_PING) { post(id, OP_PONG, message.data) }
            else if (message.data.startsWith("k")) { typed(id, message.data.slice(1)) }
            else if (message.data.startsWith("a")) { heard(id, message.data.slice(1)) }
            else if (message.data.startsWith("s")) { resized(id, message.data.slice(1)) }
        }
        if (!open || frames.broken) { break }
        const more = await socket.read()
        if (!more.isOk() || more.value() == "") { break }
        data = more.value()
    }
    remotes.delete(id)
    closeRoot(root)
    update()
    socket.end()
}

/** Mantiene vivas las conexiones aunque no pase nada. */
export function pingTerminals(): void {
    for (const [id, remote] of remotes) { post(id, OP_PING, "") }
}
