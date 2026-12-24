// El terminal: pantalla alternativa, modo raw, tamaño y volcado incremental
// (solo se escriben las líneas que cambian).
import child_process from "estatic:child_process"
import terminal from "estatic:terminal"
import { ALT_SCREEN_ON, ALT_SCREEN_OFF, PASTE_ON, PASTE_OFF, HIDE_CURSOR, SHOW_CURSOR, CLEAR_SCREEN, HOME, RESET } from "../ansi"
import { View } from "../core/view"
import { Root } from "../core/component"
import { Frame } from "./frame"

let savedStty = ""
let active = false
let frame: Frame = new Frame()

/** Columnas del terminal ahora (80 si no es un TTY). */
export function columnsNow(): number {
    const w = terminal.columns()
    return w > 0 ? w : 80
}

/** Filas del terminal ahora (24 si no es un TTY). */
export function rowsNow(): number {
    const h = terminal.rows()
    return h > 0 ? h : 24
}

/** Comprueba si ha cambiado el tamaño del terminal. */
export function pollSize(root: rc<Root>): void {
    root.columns.set(columnsNow())
    root.rows.set(rowsNow())
}

/** Pantalla alternativa, cursor oculto y teclado raw. */
export function enterScreen(): void {
    const saved = child_process.execSync("stty -g < /dev/tty")
    savedStty = saved.isOk() ? saved.value().trim() : ""
    child_process.execSync("stty raw -echo < /dev/tty")
    terminal.write(ALT_SCREEN_ON + PASTE_ON + HIDE_CURSOR + CLEAR_SCREEN + HOME)
    terminal.flush()
    frame.reset()
    active = true
}

/** Restaura el terminal tal como estaba. */
export function leaveScreen(): void {
    if (!active) { return }
    active = false
    terminal.write(RESET + PASTE_OFF + SHOW_CURSOR + ALT_SCREEN_OFF)
    terminal.flush()
    if (savedStty != "") {
        child_process.execSync("stty " + savedStty + " < /dev/tty")
    } else {
        child_process.execSync("stty sane < /dev/tty")
    }
}

/** Escribe las líneas de `top` que no son las que ya hay en pantalla. */
export function draw(top: View, w: number, h: number): void {
    const out = frame.changes(top, w, h)
    if (out != "") {
        terminal.write(out)
        terminal.flush()
    }
}
