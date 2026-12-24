// Quién puede entrar: la clave, la cookie que se da a cambio y los intentos fallidos.
import { hmacSha256, timingSafeEqual, toHex } from "estatic:crypto"
import { parseInt } from "estatic:number"
import { escapeHtml } from "./css"

const DAY = 86400000
/** Lo que dura una entrada. */
const STAY = 30 * DAY
/** Los fallos que se admiten desde una dirección en `WINDOW`. */
const TRIES = 10
const WINDOW = 600000

export function sameText(a: string, b: string): boolean { return a.length == b.length && timingSafeEqual(a, b) }

/** El valor de una cabecera, o "". */
export function headerOf(head: string, name: string): string {
    for (const line of head.split("\r\n")) {
        const at = line.indexOf(":")
        if (at > 0 && line.slice(0, at).toLowerCase() == name) { return line.slice(at + 1).trim() }
    }
    return ""
}

// ── La cookie ───────────────────────────────────────────────────────────

// "caducidad.firma". No se guarda nada: vale mientras valga la clave con la que se firmó,
// también tras reiniciar, y cambiar la clave echa a todo el mundo.
function sign(token: string, until: string): string { return toHex(hmacSha256(token, "easy-ui " + until)) }

export function makePass(token: string, now: number): string {
    const until = numberToString(now + STAY)
    return until + "." + sign(token, until)
}

export function passWorks(token: string, pass: string, now: number): boolean {
    const at = pass.indexOf(".")
    if (at < 1 || at > 15) { return false }
    const until = pass.slice(0, at)
    return sameText(pass.slice(at + 1), sign(token, until)) && parseInt(until) > now
}

export function cookieOf(head: string, name: string): string {
    for (const part of headerOf(head, "cookie").split(";")) {
        const one = part.trim()
        if (one.startsWith(name + "=")) { return one.slice(name.length + 1) }
    }
    return ""
}

export function passCookie(name: string, token: string, secure: boolean): string {
    return name + "=" + makePass(token, Date.now()) + "; Path=/; Max-Age=" + numberToString(STAY / 1000) + "; HttpOnly; SameSite=Lax" + (secure ? "; Secure" : "")
}

// ── Los intentos ────────────────────────────────────────────────────────

class Tries { count: number = 0; since: number = 0 }
let tries: Map<string, rc<Tries>> = new Map<string, rc<Tries>>()

/** Desde dónde se pide. Detrás de un proxy, lo último que él apunta; lo de antes lo pone quien quiera. */
export function callerOf(head: string): string {
    const all = headerOf(head, "x-forwarded-for").split(",")
    return all[all.length - 1].trim().slice(0, 64)
}

export function isBlocked(caller: string, now: number): boolean {
    const found = tries.get(caller)
    return found !== undefined && found.count >= TRIES && now - found.since < WINDOW
}

export function noteFailure(caller: string, now: number): void {
    if (tries.size > 5000) { tries = new Map<string, rc<Tries>>() }
    const found = tries.get(caller)
    if (found === undefined || now - found.since >= WINDOW) {
        let fresh: rc<Tries> = new Tries()
        fresh.count = 1
        fresh.since = now
        tries.set(caller, fresh)
        return
    }
    let known: rc<Tries> = found
    known.count = known.count + 1
}

export function forgetFailures(caller: string): void { tries.delete(caller) }

// ── La página de entrada ────────────────────────────────────────────────

/** `title` y `lang` ya van escapados. El formulario manda "clave=…" como texto. */
export function loginHtml(title: string, lang: string, problem: string): string {
    return "<!doctype html><html lang=\"" + lang + "\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>" + title + "</title><style>"
        + ":root{color-scheme:light dark}body{font:16px system-ui;display:grid;place-items:center;min-height:90vh;margin:0 1rem}form{display:grid;gap:.8rem;width:min(22rem,100%)}h1{font-size:1.2rem;margin:0}input,button{font:inherit;padding:.6rem .8rem;border-radius:.5rem;border:1px solid #8888}button{cursor:pointer;background:#2563eb;color:#fff;border:0}p{margin:0;color:#dc2626}"
        + "</style></head><body><form method=\"post\" action=\"login\" enctype=\"text/plain\"><h1>" + title + "</h1><label for=\"clave\">Clave</label><input id=\"clave\" name=\"clave\" type=\"password\" autocomplete=\"current-password\" required autofocus>"
        + (problem == "" ? "" : "<p role=\"alert\">" + escapeHtml(problem) + "</p>") + "<button>Entrar</button></form></body></html>"
}

export function keyFromForm(body: string): string {
    for (const line of body.replaceAll("\r", "").split("\n")) {
        if (line.startsWith("clave=")) { return line.slice(6).trim() }
    }
    return ""
}
