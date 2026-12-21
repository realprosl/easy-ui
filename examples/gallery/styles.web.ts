// Los estilos de la galería en la web. styles.tui.ts tiene los mismos nombres.
import { Style } from "easy-ui/ui"
import { Web } from "easy-ui/html"

export const card: Style[] = [new Web({ className: "card", shadow: true })]
export const quiet: Style[] = [new Web({ css: "opacity:.7;font-style:italic" })]
