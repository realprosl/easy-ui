// Pruebas sin terminal: `render` monta un componente en memoria, `sendInput`
// simula teclas y `flush` aplica los cambios hechos desde fuera.
import process from "estatic:process"
import { render, sendInput } from "easy-ui/tui"
import { App } from "../examples/todo/app"
import { check, plain, failed } from "./check"
import { testEngine } from "./engine"
import { testWidgets } from "./widgets"
import { testStylesAndWidths } from "./styles"
import { testHtml } from "./html"

// El ejemplo de tareas de principio a fin.
function testTodo(): void {
    render(App)
    sendInput("pan\r")
    let s = plain(sendInput("leche\r"))
    check("añade tareas al store", s.includes("pan") && s.includes("leche") && s.includes("0/2 hechas"))
    s = plain(sendInput("\t "))
    check("marca una tarea", s.includes("1/2 hechas") && s.includes("▣ pan"))
    s = plain(sendInput("\t\r"))
    check("la fila pide confirmación", s.includes("¿Seguro?"))
    s = plain(sendInput("\r"))
    check("borra la fila y la confirmación no salta a otra", !s.includes("pan") && s.includes("leche") && !s.includes("¿Seguro?"))
}

testEngine()
testWidgets()
testTodo()
testStylesAndWidths()
testHtml()
print(failed() == 0 ? "TODO BIEN" : numberToString(failed()) + " fallos")
process.exit(failed() == 0 ? 0 : 1)
