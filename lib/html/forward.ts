// Un servidor delante de otros programas de este equipo (serve con `forward`): lo que se pide bajo
// una ruta se le pasa al que toca, y se devuelve lo que conteste, sea una página, los avisos de
// text/event-stream o un WebSocket.
import net, { Socket } from "estatic:net"
import { escapeHtml } from "./css"

/** Quién atiende una ruta. */
export interface Forward {
    /** Dónde escucha, en este equipo; 0 si aún no lo hace. */
    port: number;
    /** Su clave, que nadie más ve. */
    token: string;
    /** Lo que va delante de sus rutas, p. ej. "/p/tienda". */
    base: string;
    /** Por qué no puede atender, o "" si solo hay que esperar a que arranque. */
    problem: string;
}

/** La página mientras arranca, o de por qué no. */
export function waitingHtml(title: string, lang: string, problem: string): string {
    return "<!doctype html><html lang=\"" + lang + "\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">" + (problem == "" ? "<meta http-equiv=\"refresh\" content=\"1\">" : "") + "<title>" + title + "</title><style>"
        + ":root{color-scheme:light dark}body{font:16px system-ui;display:grid;place-content:center;gap:1rem;min-height:90vh;margin:0 1rem;text-align:center}p{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}"
        + "</style></head><body><p>" + (problem == "" ? "Arrancando…" : escapeHtml(problem)) + "</p>" + (problem == "" ? "" : "<p><a href=\"/\">Volver</a></p>") + "</body></html>"
}

// La petición como si se le hiciera a él directamente. La cookie es de este servidor y no sale de él.
function rewritten(method: string, target: string, head: string, to: Forward): string {
    const kept = head.split("\r\n").slice(1).filter((line: string): boolean => {
        const name = line.slice(0, Math.max(0, line.indexOf(":"))).toLowerCase()
        return !["host", "origin", "cookie", "authorization", "x-token", "x-forwarded-for", "x-forwarded-proto", "x-forwarded-host"].includes(name)
    })
    return [method + " " + target.slice(to.base.length) + " HTTP/1.1", "Host: 127.0.0.1:" + numberToString(to.port), "Authorization: Bearer " + to.token, ...kept].join("\r\n") + "\r\n\r\n"
}

async function copy(from: Socket, to: Socket): Promise<void> {
    while (true) {
        const data = await from.read()
        if (!data.isOk() || data.value() == "") { break }
        const sent = await to.write(data.value())
        if (!sent.isOk()) { break }
    }
    // Si se va uno, se corta con el otro: así se entera de que ya no hay nadie.
    to.destroy()
}

/** Devuelve false si no contesta. */
export async function passOn(client: Socket, method: string, target: string, head: string, body: string, to: Forward): Promise<boolean> {
    const made = await net.connect(to.port, "127.0.0.1")
    if (!made.isOk()) { return false }
    const inner = made.value()
    const sent = await inner.write(rewritten(method, target, head, to) + body)
    if (!sent.isOk()) { inner.end(); return false }
    copy(client, inner)
    await copy(inner, client)
    return true
}
