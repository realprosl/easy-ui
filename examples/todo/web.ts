// Las mismas tareas, en la web. main.ts es la versión de terminal.
import { serve } from "easy-ui/html"
import { App } from "./app"

const url = serve(App, { title: "Tareas" })
if (url.isOk()) { print("Abre " + url.value()) } else { printError(url.error()) }
