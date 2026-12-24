// El lado del servidor de un WebSocket (RFC 6455): lo justo para el terminal remoto.
// El cliente es estatic:websocket.
import { fromBytes, hash, toBase64 } from "estatic:crypto"

export const OP_BINARY = 2
export const OP_CLOSE = 8
export const OP_PING = 9
export const OP_PONG = 10

/** Lo que contesta el servidor para aceptar la conexión. */
export function acceptHead(key: string): string {
    return "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + toBase64(hash("sha1", key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11")) + "\r\n\r\n"
}

/** Una trama entera del servidor (sin máscara). */
export function serverFrame(opcode: number, data: string): string {
    const size = data.length
    let head: number[] = [128 + opcode]
    if (size < 126) {
        head.push(size)
    } else if (size < 65536) {
        head.push(126)
        head.push(Math.floor(size / 256))
        head.push(size % 256)
    } else {
        head.push(127)
        for (let k = 7; k >= 0; k--) { head.push(Math.floor(size / 2 ** (8 * k)) % 256) }
    }
    return fromBytes(head) + data
}

export interface Message { opcode: number; data: string }

/** Junta lo que llega del cliente en mensajes enteros. */
export class FrameReader {
    input: string = ""
    parts: string = ""
    opcode: number = 0
    /** Ha llegado algo que no es del protocolo, o demasiado grande: hay que cortar. */
    broken: boolean = false
    limit: number

    constructor(limit: number) { this.limit = limit }

    read(chunk: string): Message[] {
        this.input = this.input + chunk
        let out: Message[] = []
        while (!this.broken && this.input.length >= 2) {
            const first = this.input.charCodeAt(0)
            const second = this.input.charCodeAt(1)
            // Un cliente enmascara siempre, y no se ha negociado ninguna extensión.
            if (second < 128 || Math.floor(first / 16) % 8 != 0) { this.broken = true; break }
            let size = second - 128
            let at = 2
            if (size == 126) {
                if (this.input.length < 4) { break }
                size = this.input.charCodeAt(2) * 256 + this.input.charCodeAt(3)
                at = 4
            } else if (size == 127) {
                if (this.input.length < 10) { break }
                size = 0
                for (let k = 2; k < 10; k++) { size = size * 256 + this.input.charCodeAt(k) }
                at = 10
            }
            if (size + this.parts.length > this.limit) { this.broken = true; break }
            if (this.input.length < at + 4 + size) { break }
            let bytes: number[] = []
            for (let i = 0; i < size; i++) { bytes.push(this.input.charCodeAt(at + 4 + i) ^ this.input.charCodeAt(at + i % 4)) }
            const data = fromBytes(bytes)
            this.input = this.input.slice(at + 4 + size)
            const code = first % 16
            if (code >= 8) { out.push({ opcode: code, data: data }); continue }
            if (code != 0) { this.opcode = code; this.parts = "" }
            this.parts = this.parts + data
            if (first < 128) { continue }
            out.push({ opcode: this.opcode, data: this.parts })
            this.parts = ""
        }
        return out
    }
}
