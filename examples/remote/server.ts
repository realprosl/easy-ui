// Las tareas de examples/todo, para usarlas desde otros equipos: por la web y desde un terminal.
//
//   ./build/server 8080 una-clave-de-16-letras-o-mas
//   ./build/client http://127.0.0.1:8080 una-clave-de-16-letras-o-mas
import { serve } from "easy-ui/html"
import { argument, argumentCount } from "estatic:process"
import { parseInt } from "estatic:number"
import { App } from "../todo/app"

if (argumentCount() < 3) {
    printError("uso: server <puerto> <clave>")
} else {
    const url = serve(App, { port: parseInt(argument(1)), token: argument(2), title: "Tareas", login: true, terminal: App })
    if (url.isOk()) { print("Abre " + url.value()) } else { printError(url.error()) }
}
