// Los estilos de la galería en el terminal. styles.web.ts tiene los mismos nombres.
import { Style } from "easy-ui/ui"
import { Tui } from "easy-ui/tui"

export const card: Style[] = [new Tui({ border: "heavy" })]
export const quiet: Style[] = [new Tui({ dim: true })]
