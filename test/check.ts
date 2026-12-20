// Utilidades de las pruebas.
import { stripAnsi } from "easy-ui/tui"

let failures = 0
let events: string[] = []

/** Las líneas sin colores ni espacios al final. */
export function plain(lines: constRef<string[]>): string {
    let out: string[] = []
    for (let i = 0; i < lines.length; i++) { out.push(stripAnsi(lines[i]).trimEnd()) }
    return out.join("\n")
}

export function check(name: string, ok: boolean): void {
    if (ok) { print("ok   " + name) } else { print("FAIL " + name); failures = failures + 1 }
}

/** Como `check`, pero enseña lo que salió si no coincide. */
export function same(name: string, got: string, expected: string): void {
    check(name, got == expected)
    if (got != expected) { print("  esperado:\n" + expected + "\n  obtenido:\n" + got) }
}

export function log(event: string): void { events.push(event) }

/** Lo anotado con `log` desde la última vez. */
export function logged(): string {
    const out = events.join(",")
    events = []
    return out
}

export function failed(): number { return failures }
