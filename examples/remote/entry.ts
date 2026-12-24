// Una sola entrada para varios programas: un índice en "/" y, en "/tareas", el de server.ts.
//
//   ./build/server 8081 clave-de-dentro-0123456789
//   ./build/entry 8080 una-clave-de-16-letras-o-mas 8081 clave-de-dentro-0123456789
import { serve, Forward } from "easy-ui/html"
import { View, Button, Column, Heading, Text, go } from "easy-ui/ui"
import { argument, argumentCount } from "estatic:process"
import { parseInt } from "estatic:number"

function Index(): View {
    return Column({ gap: 1 }, Heading("Programas"), Button({ onPress: () => { go("/tareas/") } }, Text("Tareas")))
}

function find(path: string): Forward | undefined {
    if (path == "/roto/" || path == "/roto/terminal") { return { port: 0, token: "", base: "/roto", problem: "está <roto>" } }
    if (path != "/tareas" && !path.startsWith("/tareas/")) { return undefined }
    return { port: parseInt(argument(3)), token: argument(4), base: "/tareas", problem: "" }
}

if (argumentCount() < 5) {
    printError("uso: entry <puerto> <clave> <puerto del otro> <clave del otro>")
} else {
    const url = serve(Index, { port: parseInt(argument(1)), token: argument(2), title: "Programas", login: true, terminal: Index, forward: find })
    if (url.isOk()) { print("Abre " + url.value()) } else { printError(url.error()) }
}
