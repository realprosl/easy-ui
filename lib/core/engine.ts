// El bucle común a todas las pantallas: repite lo que ha cambiado, lo enseña y
// ejecuta los efectos.
import { Theme, replaceTheme } from "../theme"
import { callVoid } from "./call"
import { onWake, runEffects } from "./signal"
import { View } from "./view"
import { Root, activeRoot, enterRoot, openRoots, refreshRoots, updateStale, runPendingEffects, tickAnimations } from "./component"

let updating = false
let scheduled = false
let started = false

/** Pone al día todas las pantallas. */
export function update(): void {
    if (updating) { return }
    updating = true
    // Tope por si un efecto cambia el estado sin parar.
    for (let pass = 0; pass < 10; pass++) {
        for (const root of openRoots()) {
            if (root.top.length == 0) { continue }
            const before = enterRoot(root)
            updateStale(root)
            // Primero se ve y después corren los efectos, para que una carga lenta
            // deje en pantalla su "Cargando…".
            callVoid(root.present)
            enterRoot(before)
        }
        const some = runPendingEffects()
        if (!runEffects() && !some) { break }
    }
    updating = false
}

/** Ejecuta `work` en esa pantalla y lo pone todo al día. */
export function inRoot(root: rc<Root>, work: () => void): void {
    const before = enterRoot(root)
    callVoid(work)
    enterRoot(before)
    update()
}

/** Cambios hechos fuera de una tecla (timers, red…): se agrupan y se enseñan en la
 *  siguiente vuelta del bucle de eventos. Mueve también las animaciones. */
export function startLoop(): void {
    if (started) { return }
    started = true
    onWake(() => {
        if (scheduled || updating) { return }
        scheduled = true
        setTimeout(() => {
            scheduled = false
            update()
        }, 0)
    })
    setInterval(() => { tickAnimations() }, 80)
}

/** Cambia el tema en todas las pantallas. */
export function setTheme(theme: Theme): void {
    replaceTheme(theme)
    refreshRoots()
}

/** Termina: en el terminal, el programa; en la web, solo esa ventana. */
export function exit(code: number = 0): void { activeRoot().renderer[0].quit(code) }

/**
 * Lleva la pantalla a otra ruta del mismo servidor ("/p/tienda/"), para pasar de un programa a otro
 * (serve con `forward`). La página se carga de nuevo; un terminal remoto se conecta allí.
 */
export function go(path: string): void {
    // Nunca a otro sitio.
    if (path.startsWith("/") && !path.startsWith("//") && !path.includes("\\")) { activeRoot().renderer[0].go(path) }
}

/**
 * Graba con el micrófono del equipo de quien mira la pantalla, un navegador o un terminal remoto. `action` es
 * "start" (termina solo al callar), "stop" (termina ya) o "cancel" (y no manda nada). Lo que pasa se recibe con
 * `useAudio`. Devuelve false si esta pantalla no puede: el terminal del propio equipo. Con "" solo lo dice.
 */
export function listen(action: string): boolean { return activeRoot().renderer[0].listen(action) }

/**
 * Abre una página web en el navegador del equipo de quien mira la pantalla: en la web se le ofrece un enlace, y un
 * terminal remoto la abre en su equipo. Devuelve false en el terminal del propio equipo, que puede hacerlo él. Solo https.
 */
export function openUrl(url: string): boolean {
    if (!url.startsWith("https://") || url.includes(" ") || url.includes("\n") || url.includes("\"")) { return false }
    return activeRoot().renderer[0].open(url)
}
