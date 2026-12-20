// El HTML de un componente, sin servidor.
import { View, settleFluid } from "../core/view"
import { openRoot, closeRoot, enterRoot } from "../core/component"
import { noop } from "../core/signal"
import { update } from "../core/engine"
import { Browser } from "./renderer"
import { markup } from "./markup"

function stay(code: number): void {}

/** Monta `app` en memoria, devuelve su HTML y lo desmonta. Para probar componentes
 *  o guardar una página fija; los controles no responden. */
export function renderHtml(app: () => View): string {
    const browser: Browser = new Browser(stay)
    const root = openRoot(app, browser, noop, 80, 24, false)
    update()
    const before = enterRoot(root)
    const view = root.top[0].view
    settleFluid(view)
    const html = markup(view)
    enterRoot(before)
    closeRoot(root)
    return html
}
