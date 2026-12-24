// easy-ui con el renderizador web. El programa sigue corriendo en su
// equipo; el navegador solo enseña la página y avisa de lo que se pulsa.
//
//   import { serve } from "easy-ui/html"
//   const url = serve(App, { title: "Mi aplicación" })
//   print(url.isOk() ? url.value() : url.error())

export * from "./ui"
export { serve, ServeOptions } from "./lib/html/server"
export { ApiRequest, ApiReply, param } from "./lib/html/api"
export { Forward } from "./lib/html/forward"
export { renderHtml } from "./lib/html/render"
export { Web, WebStyle } from "./lib/html/element"
