import { serve } from "easy-ui/html"
import { argument, argumentCount } from "estatic:process"
import { parseInt } from "estatic:number"
import { App } from "./app"

const url = serve(App, {
    title: "Galería",
    port: argumentCount() > 1 ? parseInt(argument(1)) : 8080,
    css: ".card{border-radius:1rem;border-color:transparent;background:var(--ui-surface)}"
})
if (url.isOk()) { print("Abre " + url.value()) } else { printError(url.error()) }
