// Para programas en vez de personas: lo que se pide bajo "/api/" lo contesta la función `api` de serve.
//
// Una respuesta que aún no está lista, o que va llegando a trozos, lleva `next`: se vuelve a preguntar cada
// poco con ese mismo valor hasta que venga vacío, y se manda lo que vaya trayendo `body`.
import { Socket } from "estatic:net"
import { fromHex } from "estatic:crypto"

export interface ApiRequest {
    method: string;
    /** Sin lo que va tras "?": "/api/tareas/3". */
    path: string;
    /** Lo que va tras "?", tal cual. Ver `param`. */
    query: string;
    body: string;
    /** El `next` de la respuesta anterior; "" la primera vez. */
    next: string;
}

export interface ApiReply {
    /** Cuenta el de la primera que traiga algo, o el de la última. */
    status: number;
    body: string;
    /** "application/json" si no se dice. */
    media?: string;
    next?: string;
}

/** Un valor de la dirección, ya descifrado ("%C3%B1" y "+"); "" si no está. */
export function param(query: string, name: string): string {
    for (const part of query.split("&")) {
        if (!part.startsWith(name + "=")) { continue }
        const pieces = part.slice(name.length + 1).replaceAll("+", " ").split("%")
        let out = pieces[0]
        for (let i = 1; i < pieces.length; i++) {
            const byte = fromHex(pieces[i].slice(0, 2))
            out += pieces[i].length >= 2 && byte.isOk() ? byte.value() + pieces[i].slice(2) : "%" + pieces[i]
        }
        return out
    }
    return ""
}

const names: string[][] = [["200", "OK"], ["201", "Created"], ["202", "Accepted"], ["204", "No Content"], ["400", "Bad Request"], ["404", "Not Found"], ["405", "Method Not Allowed"], ["409", "Conflict"], ["422", "Unprocessable Content"], ["503", "Service Unavailable"]]
function statusLine(status: number): string {
    const code = numberToString(status)
    for (const pair of names) { if (pair[0] == code) { return code + " " + pair[1] } }
    return code + " " + (status < 400 ? "OK" : "Error")
}

function headOf(reply: ApiReply, length: string): string {
    return "HTTP/1.1 " + statusLine(reply.status) + "\r\nContent-Type: " + (reply.media ?? "application/json") + "; charset=utf-8\r\n" + length + "Cache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nX-Accel-Buffering: no\r\nConnection: close\r\n\r\n"
}

class Listener { gone: boolean = false }

// Quien se va deja de contar: no se sigue preguntando por él.
async function watch(socket: Socket, listener: rc<Listener>): Promise<void> {
    let l: rc<Listener> = listener
    while (!l.gone) {
        const more = await socket.read()
        if (!more.isOk() || more.value() == "") { l.gone = true }
    }
}

const STEP = 50

export async function serveApi(socket: Socket, request: ApiRequest, handler: (request: ApiRequest) => ApiReply): Promise<void> {
    const first = handler(request)
    let next = first.next ?? ""
    if (next == "") {
        await socket.write(headOf(first, "Content-Length: " + numberToString(first.body.length) + "\r\n") + first.body)
        socket.end()
        return
    }
    let listener: rc<Listener> = new Listener()
    watch(socket, listener)
    let started = first.body != ""
    let open = true
    if (started) { const sent = await socket.write(headOf(first, "") + first.body); open = sent.isOk() }
    while (open && next != "" && !listener.gone) {
        await sleep(STEP)
        const reply = handler({ method: request.method, path: request.path, query: request.query, body: request.body, next: next })
        next = reply.next ?? ""
        if (reply.body == "" && next != "") { continue }
        const length = started || next != "" ? "" : "Content-Length: " + numberToString(reply.body.length) + "\r\n"
        const data = (started ? "" : headOf(reply, length)) + reply.body
        started = true
        if (data != "") { const sent = await socket.write(data); open = sent.isOk() }
    }
    listener.gone = true
    socket.end()
}
