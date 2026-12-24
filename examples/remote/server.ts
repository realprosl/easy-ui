// Las tareas de examples/todo, para usarlas desde otros equipos: por la web y desde un terminal.
//
//   ./build/server 8080 una-clave-de-16-letras-o-mas
//   ./build/client http://127.0.0.1:8080 una-clave-de-16-letras-o-mas
import { serve, param, ApiRequest, ApiReply } from "easy-ui/html"
import { argument, argumentCount } from "estatic:process"
import { parseInt } from "estatic:number"
import { spawnSync } from "estatic:child_process"
import { View, AudioEvent, Column, Text, component, listen, signal, useAudio, useKey } from "easy-ui/ui"
import { App } from "../todo/app"

// Una pantalla para probar el dictado: ctrl+t graba con el micrófono de quien la mira.
const heard = signal<string>("nada")
function Dictado(): View {
    useKey("ctrl+t", () => { heard.set(listen("start") ? "pedido" : "aquí no") })
    useKey("ctrl+g", () => { listen("stop") })
    useKey("ctrl+k", () => { listen("cancel"); heard.set("cancelado") })
    useAudio((event: AudioEvent) => {
        const about = event.path == "" ? "" : spawnSync("/bin/sh", ["-c", "head -c 44 \"$1\" | od -An -tu4 -j24 -N4 | tr -d ' '; wc -c < \"$1\"; rm \"$1\"", "sh", event.path]).stdout.trim().replaceAll("\n", " ")
        if (event.kind != "level") { heard.set(event.kind + " " + event.text + about) }
    })
    return Column({}, component("tareas", App), Text(() => "dictado: " + heard.get()))
}

// curl -H "Authorization: Bearer <clave>" "http://127.0.0.1:8080/api/saludo?nombre=Ana"
let count = 0
function api(request: ApiRequest): ApiReply {
    if (request.path == "/api/saludo") { return { status: 200, body: "{\"hola\":\"" + param(request.query, "nombre") + "\",\"cuerpo\":" + numberToString(request.body.length) + "}" } }
    // Tarda en estar lista.
    if (request.path == "/api/espera") { return request.next == "xxxx" ? { status: 201, body: "ya" } : { status: 200, body: "", next: request.next + "x" } }
    // Va llegando, hasta que se vaya quien la pide.
    if (request.path == "/api/cuenta") { count = count + 1; return { status: 200, media: "application/x-ndjson", body: numberToString(count) + "\n", next: "sigue" } }
    if (request.path == "/api/van") { return { status: 200, body: numberToString(count) } }
    return { status: 404, body: "{\"error\":\"no existe\"}" }
}

if (argumentCount() < 3) {
    printError("uso: server <puerto> <clave>")
} else {
    const url = serve(Dictado, { port: parseInt(argument(1)), token: argument(2), title: "Tareas", login: true, terminal: Dictado, api: api })
    if (url.isOk()) { print("Abre " + url.value()) } else { printError(url.error()) }
}
