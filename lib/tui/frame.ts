// Lo que hay en un terminal, para escribir solo las líneas que cambian.
import { CLEAR_SCREEN, RESET, moveTo, fitWidth } from "../ansi"
import { View, painted } from "../core/view"

export class Frame {
    previous: string[] = []
    rows: number = 0
    width: number = -1

    /** Olvida lo escrito: la próxima vez va todo. */
    reset(): void { this.previous = [] }

    /** Lo que hay que escribir para que se vea `top`; "" si ya se ve. */
    changes(top: View, w: number, h: number): string {
        const view = painted(top)
        let out = ""
        if (w != this.width || h != this.rows) {
            out = CLEAR_SCREEN
            this.previous = []
            this.width = w
            this.rows = h
        }
        for (let r = 0; r < h; r++) {
            const has = r < view.lines.length
            if (r < this.previous.length) {
                if (has ? this.previous[r] == view.lines[r] : this.previous[r] == "") { continue }
            }
            const line = has ? view.lines[r] : ""
            out += moveTo(r + 1, 1) + RESET + fitWidth(line, w) + RESET
            if (r < this.previous.length) { this.previous[r] = line } else { this.previous.push(line) }
        }
        return out
    }
}
