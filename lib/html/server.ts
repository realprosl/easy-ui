// El servidor de la versión web: manda la página y, por un canal de eventos
// (text/event-stream), los trozos que cambian. Lo que hace la persona vuelve en
// peticiones POST. Todo va en el bucle de eventos del programa, el mismo hilo que
// las señales.
//
// Quien puede abrir la página maneja el programa. Por eso, si no se dice otra cosa,
// solo escucha en este equipo, pide un token que va en la dirección y rechaza las
// peticiones que vienen de otra web (Host y Origin). Con `login`, la clave se escribe en una
// página de entrada y a cambio se da una cookie (gate.ts). Con `terminal`, se puede usar también
// desde el terminal de otro equipo (remote.ts).
import net, { Socket, Server } from "estatic:net"
import process from "estatic:process"
import { spawnSync } from "estatic:child_process"
import { appendFileSync, mkdirSync, rmSync, statSync } from "estatic:fs"
import { jsonEscape } from "estatic:json"
import { parseInt } from "estatic:number"
import { makeKey, Key } from "../keys"
import { View, settleFluid } from "../core/view"
import { Root, PastedFile, AudioEvent, dispatchAudio, openRoot, closeRoot, viewsOf, isCovered, dispatchFiles, focusOn, dispatchKey, dispatchShortcut, dispatchPaste, dispatchEvent, boundKeys, useDefaultRenderer } from "../core/component"
import { update, inRoot, startLoop } from "../core/engine"
import { Browser } from "./renderer"
import { markup } from "./markup"
import { escapeHtml, themeCss } from "./css"
import { pageHtml, CSS, SCRIPT } from "./page"
import { callerOf, cookieOf, forgetFailures, headerOf, isBlocked, keyFromForm, loginHtml, noteFailure, passCookie, passWorks, sameText } from "./gate"
import { pingTerminals, serveTerminal } from "./remote"
import { Forward, passOn, waitingHtml } from "./forward"
import { ApiRequest, ApiReply, serveApi } from "./api"

export interface ServeOptions {
    /** 8080 si no se dice. */
    port?: number;
    /** Dónde escucha; "127.0.0.1" (solo este equipo) si no se dice. */
    host?: string;
    /** El de la pestaña. */
    title?: string;
    /** Idioma de la página ("es"). */
    lang?: string;
    /** CSS propio, detrás del de la librería. */
    css?: string;
    /** Clave de la dirección. Sin decirla se inventa una; "" la quita. */
    token?: string;
    /** Otros nombres con los que se llega al servidor, p. ej. "equipo.local:8080". */
    hosts?: string[];
    /** Pedir la clave en una página de entrada en vez de llevarla en la dirección. */
    login?: boolean;
    /** Lo que ven los terminales de otros equipos (easy-ui/remote). Sin él no se admiten. */
    terminal?: () => View;
    /** Qué otro programa de este equipo atiende una ruta, para tener varios detrás de una sola entrada.
     *  `undefined` si es de este. Se pregunta con cada petición de quien ya ha entrado. */
    forward?: (path: string) => Forward | undefined;
    /** Contesta a otros programas, bajo "/api/": ver lib/html/api.ts. Piden con la cabecera
     *  "Authorization: Bearer <clave>". */
    api?: (request: ApiRequest) => ApiReply;
}

// Una ventana del navegador.
class Session {
    id: string
    root: rc<Root>[] = []
    socket: Socket
    outbox: string[] = []
    writing: boolean = false
    /** Último aviso atendido, y el último que se ha dicho que se atendió. */
    done: number = 0
    told: number = 0
    focus: string = ""
    keys: string = ""
    theme: string = ""
    insert: string = ""
    closing: boolean = false
    started: boolean = false
    /** Lo último que se mandó de cada componente. */
    shown: Map<number, string> = new Map<number, string>()
    /** Componentes que hay que mandar aunque no hayan cambiado. */
    forced: number[] = []
    /** Cuántos trozos lleva cada archivo que sube ("subida.archivo"); -1 si falló. */
    parts: Map<string, number> = new Map<string, number>()
    /** Lo que ha subido en total, en base64, para no llenar el disco. */
    uploaded: number = 0

    constructor(id: string, socket: Socket) {
        this.id = id
        this.socket = socket
    }
}

let sessions: Map<string, rc<Session>> = new Map<string, rc<Session>>()
let nextSession = 1
let application: (() => View)[] = []
let token = ""
let login = false
let cookie = ""
let forTerminals: (() => View)[] = []
let forwarding: ((path: string) => Forward | undefined)[] = []
let answering: ((request: ApiRequest) => ApiReply)[] = []
let shownTitle = ""
let shownLang = ""
let allowed: string[] = []
let page = ""
let style = ""

// ── Mandar ──────────────────────────────────────────────────────────────

async function pump(id: string): Promise<void> {
    const found = sessions.get(id)
    if (found === undefined) { return }
    let s: rc<Session> = found
    if (s.writing) { return }
    s.writing = true
    while (s.outbox.length > 0) {
        const data = s.outbox.join("")
        s.outbox = []
        const sent = await s.socket.write(data)
        if (!sent.isOk()) { break }
    }
    s.writing = false
    if (s.closing) { endSession(id) }
}

function post(session: rc<Session>, json: string): void {
    let s: rc<Session> = session
    s.outbox.push("data: " + json + "\n\n")
    pump(s.id)
}

function endSession(id: string): void {
    const found = sessions.get(id)
    if (found === undefined) { return }
    let s: rc<Session> = found
    sessions.delete(id)
    // Lo que se quedó a medio subir.
    for (const [key, n] of s.parts) { rmSync(partPath(id, key)) }
    if (s.root.length > 0) { closeRoot(s.root[0]) }
    s.socket.end()
}

// ── Lo que ha cambiado ──────────────────────────────────────────────────

function quoted(text: string): string { return "\"" + jsonEscape(text) + "\"" }

function patchesFor(session: rc<Session>, root: rc<Root>): string {
    let s: rc<Session> = session
    let r: rc<Root> = root
    const all = [...r.ran, ...s.forced]
    if (all.length == 0) { return "" }
    const forced = s.forced
    r.ran = []
    s.forced = []
    const top = r.top[0]
    // Si algo pasa a ocupar todo el sitio, o deja de hacerlo, cambia también lo de fuera.
    let ids: number[] = []
    let whole = false
    for (const id of all) {
        if (ids.includes(id) || isCovered(id, all)) { continue }
        ids.push(id)
        for (const view of viewsOf(id)) {
            const before = view.fluid
            if (settleFluid(view) != before) { whole = true }
        }
    }
    if (whole) {
        settleFluid(top.view)
        ids = [top.id]
    }
    let out: string[] = []
    let shown: Map<number, string> = new Map<number, string>()
    for (const id of ids) {
        const html = viewsOf(id).map((v: View): string => markup(v)).join("")
        const last = s.shown.get(id) ?? ""
        if (html == last && !forced.includes(id)) { continue }
        shown.set(id, html)
        out.push("[\"c" + numberToString(id) + "\"," + quoted(html) + "]")
    }
    // Lo de dentro de lo que se manda ya no es lo último que se mandó de ello.
    if (out.length > 0) { s.shown = shown }
    return out.join(",")
}

// Manda lo que haya cambiado en esa ventana.
function present(id: string): void {
    const found = sessions.get(id)
    if (found === undefined) { return }
    let s: rc<Session> = found
    if (s.root.length == 0 || s.root[0].top.length == 0 || s.closing) { return }
    const root: rc<Root> = s.root[0]
    let parts: string[] = []
    if (!s.started) {
        s.started = true
        let r: rc<Root> = root
        r.ran = []
        settleFluid(root.top[0].view)
        parts.push("\"client\":" + quoted(s.id))
        parts.push("\"html\":" + quoted(markup(root.top[0].view)))
    } else {
        const patch = patchesFor(s, root)
        if (patch != "") { parts.push("\"patch\":[" + patch + "]") }
    }
    const css = themeCss()
    if (css != s.theme) { s.theme = css; parts.push("\"theme\":" + quoted(css)) }
    const keys = boundKeys(root).map((k: string): string => quoted(k)).join(",")
    if (keys != s.keys) { s.keys = keys; parts.push("\"keys\":[" + keys + "]") }
    const focus = root.focusedId < 0 ? "" : numberToString(root.focusedId) + "." + numberToString(root.focusedSlot)
    if (focus != s.focus) { s.focus = focus; parts.push("\"focus\":" + quoted(focus)) }
    if (s.insert != "") { parts.push("\"insert\":" + quoted(s.insert)); s.insert = "" }
    if (s.done > s.told) { s.told = s.done; parts.push("\"ack\":" + numberToString(s.done)) }
    if (parts.length > 0) { post(s, "{" + parts.join(",") + "}") }
}

// `exit()` en la web cierra la ventana de quien lo pulsa, no el programa.
function leave(id: string): void {
    const found = sessions.get(id)
    if (found === undefined) { return }
    let s: rc<Session> = found
    if (s.closing) { return }
    post(s, "{\"closed\":true}")
    s.closing = true
    // Ahora mismo puede estar ejecutándose algo suyo.
    setTimeout(() => { endSession(id) }, 200)
}

// ── Atender ─────────────────────────────────────────────────────────────

function keyFrom(wire: string): Key {
    const p = wire.split("\n")
    if (p.length < 5) { return makeKey("") }
    return makeKey(p[0], p[1], p[2] == "1", p[3] == "1", p[4] == "1")
}

function firstNumber(name: string): number { return parseInt(name.split(".")[0]) }
function secondNumber(name: string): number {
    const p = name.split(".")
    return p.length > 1 ? parseInt(p[1]) : 0
}

// Un aviso: tipo, destino, número y valor.
function attend(session: rc<Session>, message: string): void {
    let s: rc<Session> = session
    const p = message.split("\x1f")
    if (p.length < 4 || s.root.length == 0 || s.closing) { return }
    const kind = p[0]
    const target = p[1]
    const value = p.slice(3).join("\x1f")
    const root = s.root[0]
    s.done = Math.max(s.done, parseInt(p[2]))
    if (kind == "size") {
        const size = value.split(",")
        if (size.length == 2) { setSize(root, size) }
        update()
        return
    }
    if (kind == "focus" || (kind == "key" && target != "")) {
        focusOn(root, firstNumber(target), secondNumber(target))
        s.focus = target
    }
    if (kind == "focus") { update(); return }
    if (kind == "change") { s.forced.push(firstNumber(target)) }
    if (kind == "event" || kind == "change") {
        inRoot(root, () => { dispatchEvent(firstNumber(target), secondNumber(target), value) })
    }
    if (kind == "key") { inRoot(root, () => { dispatchKey(root, keyFrom(value)) }) }
    if (kind == "shortcut") { inRoot(root, () => { dispatchShortcut(root, keyFrom(value)) }) }
    if (kind == "part") { takePart(s, target, value); return }
    if (kind == "files") { finishUpload(s, target, value); return }
    if (kind == "audio") { heardAudio(s, target, value); return }
    if (kind == "paste") {
        const id = s.id
        inRoot(root, () => { if (!dispatchPaste(root, value)) { insertLater(id, value) } })
    }
}

// ── Archivos ────────────────────────────────────────────────────────────

let folder = ""
let nextFile = 1
const MAX_UPLOAD = 400 * 1024 * 1024

function uploadsFolder(): string {
    if (folder != "") { return folder }
    const made = spawnSync("mktemp", ["-d", "-t", "easy-ui-XXXXXX"])
    folder = made.status == 0 ? made.stdout.trim() : ""
    return folder
}

/** Un nombre que no salga de la carpeta ni lleve nada raro. */
function safeName(name: string): string {
    let out = ""
    for (let i = 0; i < name.length && out.length < 80; i++) {
        const c = name.charCodeAt(i)
        const plain = (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c == 45 || c == 95 || (c == 46 && out.length > 0)
        out += plain ? name.charAt(i) : "_"
    }
    return out == "" ? "archivo" : out
}

function partPath(id: string, key: string): string { return uploadsFolder() + "/s" + id + "-" + safeName(key) + ".b64" }

function isBase64(text: constRef<string>): boolean {
    for (let i = 0; i < text.length; i++) {
        const c = text.charCodeAt(i)
        if (!((c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c == 43 || c == 47 || c == 61)) { return false }
    }
    return true
}

// Un trozo de un archivo: "n\ntotal\nbase64". Solo vale si llega en su orden.
function takePart(session: rc<Session>, key: string, value: string): void {
    let s: rc<Session> = session
    const p = value.split("\n")
    if (p.length < 3 || uploadsFolder() == "") { return }
    const have = s.parts.get(key) ?? 0
    if (parseInt(p[0]) != have || s.uploaded + p[2].length > MAX_UPLOAD || !isBase64(p[2])) { s.parts.set(key, -1); return }
    const written = appendFileSync(partPath(s.id, key), p[2])
    s.parts.set(key, written.isOk() ? have + 1 : -1)
    s.uploaded = s.uploaded + p[2].length
}

// "tipo\ntexto" de una grabación; con "done", el sonido ha subido antes como un archivo.
function heardAudio(session: rc<Session>, upload: string, value: string): void {
    let s: rc<Session> = session
    const eol = value.indexOf("\n")
    const kind = eol < 0 ? value : value.slice(0, eol)
    let event: AudioEvent = { kind: kind, text: eol < 0 ? "" : value.slice(eol + 1, eol + 301), path: "" }
    if (kind == "done") {
        const key = upload + ".0"
        const source = partPath(s.id, key)
        const target = uploadsFolder() + "/dictado-" + numberToString(nextFile) + ".wav"
        nextFile = nextFile + 1
        const complete = (s.parts.get(key) ?? 0) > 0 && spawnSync("/bin/sh", ["-c", "base64 -d < \"$1\" > \"$2\"", "sh", source, target]).status == 0
        rmSync(source)
        s.parts.delete(key)
        event = complete ? { kind: "done", text: "", path: target } : { kind: "error", text: "la grabación no ha llegado entera", path: "" }
    } else if (kind != "listening" && kind != "level" && kind != "error") { return }
    const root = s.root[0]
    const given = event
    inRoot(root, () => { dispatchAudio(root, given) })
}

// Fin de una subida: "índice\tnombre" por archivo ("x" si no se pudo leer). Decodifica los
// completos y se los da a useFiles.
function finishUpload(session: rc<Session>, upload: string, value: string): void {
    let s: rc<Session> = session
    let files: PastedFile[] = []
    for (const line of value.split("\n")) {
        const tab = line.indexOf("\t")
        if (tab < 0 || line.startsWith("x")) { continue }
        const key = upload + "." + line.slice(0, tab)
        const source = partPath(s.id, key)
        // Cada uno en su carpeta, para que conserve su nombre.
        const place = uploadsFolder() + "/" + numberToString(nextFile)
        nextFile = nextFile + 1
        mkdirSync(place, { recursive: true })
        const target = place + "/" + safeName(line.slice(tab + 1))
        const complete = (s.parts.get(key) ?? 0) > 0 && spawnSync("/bin/sh", ["-c", "base64 -d < \"$1\" > \"$2\"", "sh", source, target]).status == 0
        rmSync(source)
        s.parts.delete(key)
        if (!complete) { rmSync(target); continue }
        const info = statSync(target)
        files.push({ name: line.slice(tab + 1), path: target, size: info.isOk() ? info.value().size : 0 })
    }
    if (files.length == 0 || s.root.length == 0) { return }
    const root = s.root[0]
    const given = files
    inRoot(root, () => { dispatchFiles(root, given) })
}

function insertLater(id: string, text: string): void {
    const found = sessions.get(id)
    if (found === undefined) { return }
    let s: rc<Session> = found
    s.insert = text
}

function setSize(root: rc<Root>, size: string[]): void {
    root.columns.set(Math.max(20, Math.min(1000, parseInt(size[0]))))
    root.rows.set(Math.max(5, Math.min(1000, parseInt(size[1]))))
}

// ── HTTP ────────────────────────────────────────────────────────────────

interface Asked { method: string; path: string; query: string; head: string; body: string }

const MAX_BODY = 4194304

function queryOf(query: string, name: string): string {
    for (const part of query.split("&")) {
        if (part.startsWith(name + "=")) { return part.slice(name.length + 1).replaceAll("%2C", ",") }
    }
    return ""
}

const NO_FORMS = "'none'"

// Con no-referrer, un formulario mandaría "Origin: null" y no se sabría de dónde viene.

async function respond(socket: Socket, status: string, media: string, body: string, forms: string, extra: string): Promise<void> {
    await socket.write("HTTP/1.1 " + status + "\r\nContent-Type: " + media + "; charset=utf-8\r\nContent-Length: " + numberToString(body.length) + "\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nX-Frame-Options: DENY\r\nReferrer-Policy: " + (forms == NO_FORMS ? "no-referrer" : "same-origin") + "\r\nContent-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action " + forms + "; frame-ancestors 'none'\r\n" + extra + "Connection: close\r\n\r\n" + body)
    socket.end()
}
async function reply(socket: Socket, status: string, media: string, body: string): Promise<void> { await respond(socket, status, media, body, NO_FORMS, "") }

// ── Quién entra ─────────────────────────────────────────────────────────

function isOurs(head: string): boolean {
    const host = headerOf(head, "host")
    const origin = headerOf(head, "origin")
    return allowed.includes(host) && (origin == "" || origin == "http://" + host || origin == "https://" + host)
}

// La clave que trae la petición, sin contar la cookie; "" si ninguna.
function givenKey(asked: Asked): string {
    const bearer = headerOf(asked.head, "authorization")
    if (bearer.startsWith("Bearer ")) { return bearer.slice(7).trim() }
    if (login) { return "" }
    return asked.method == "POST" ? headerOf(asked.head, "x-token") : queryOf(asked.query, "t")
}

function hasPass(head: string): boolean { return login && passWorks(token, cookieOf(head, cookie), Date.now()) }

async function askForKey(socket: Socket, status: string, problem: string): Promise<void> {
    await respond(socket, status, "text/html", loginHtml(shownTitle, shownLang, problem), "'self'", "")
}

async function enter(socket: Socket, asked: Asked): Promise<void> {
    const caller = callerOf(asked.head)
    if (isBlocked(caller, Date.now())) { await askForKey(socket, "429 Too Many Requests", "Demasiados intentos. Espera diez minutos."); return }
    if (!sameText(keyFromForm(asked.body), token)) {
        noteFailure(caller, Date.now())
        await askForKey(socket, "403 Forbidden", "Esa clave no vale.")
        return
    }
    forgetFailures(caller)
    const secure = headerOf(asked.head, "x-forwarded-proto") == "https"
    await respond(socket, "303 See Other", "text/plain", "", NO_FORMS, "Location: ./\r\nSet-Cookie: " + passCookie(cookie, token, secure) + "\r\n")
}

async function openEvents(socket: Socket, asked: Asked): Promise<void> {
    const id = numberToString(nextSession)
    nextSession = nextSession + 1
    const session: rc<Session> = new Session(id, socket)
    sessions.set(id, session)
    let s: rc<Session> = session
    s.outbox.push("HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\nCache-Control: no-store\r\nX-Accel-Buffering: no\r\nConnection: close\r\n\r\n")
    const size = queryOf(asked.query, "size").split(",")
    const browser: Browser = new Browser((code: number): void => { leave(id) })
    browser.travel = (path: string): void => { post(session, "{\"go\":" + quoted(path) + "}") }
    browser.visit = (url: string): boolean => { post(session, "{\"open\":" + quoted(url) + "}"); return true }
    browser.hear = (action: string): boolean => { if (action != "") { post(session, "{\"listen\":" + quoted(action) + "}") } return true }
    const root = openRoot(application[0], browser, () => { present(id) }, 80, 24, true)
    if (size.length == 2) { setSize(root, size) }
    s.root = [root]
    update()
    pump(id)
    // No manda nada más: si se lee algo, o nada, es que se ha ido.
    await socket.read()
    endSession(id)
}

function findSession(id: string): rc<Session>[] {
    const found = sessions.get(id)
    return found === undefined ? [] : [found]
}

// Lo que se espera a que arranque otro programa quien no es una página.
const START = 20000

async function toOther(socket: Socket, asked: Asked, found: Forward): Promise<void> {
    let to = found
    const page = asked.method == "GET" && asked.path.endsWith("/")
    const limit = Date.now() + START
    while (!page && to.port == 0 && to.problem == "" && Date.now() < limit) {
        await sleep(100)
        const find = forwarding[0]
        const now = find(asked.path)
        if (now !== undefined) { to = now }
    }
    if (to.port > 0 && to.problem == "") {
        // "/p/tienda" sin la barra: las rutas de la página son relativas.
        if (asked.path == to.base) { await respond(socket, "303 See Other", "text/plain", "", NO_FORMS, "Location: " + to.base + "/\r\n"); return }
        const target = asked.query == "" ? asked.path : asked.path + "?" + asked.query
        if (await passOn(socket, asked.method, target, asked.head, asked.body, to)) { return }
    }
    if (asked.method == "GET" && asked.path.endsWith("/")) { await reply(socket, to.problem == "" ? "503 Service Unavailable" : "502 Bad Gateway", "text/html", waitingHtml(shownTitle, shownLang, to.problem)); return }
    await reply(socket, to.problem == "" ? "503 Service Unavailable" : "502 Bad Gateway", "text/plain", to.problem)
}

async function answer(socket: Socket, asked: Asked): Promise<void> {
    if (!isOurs(asked.head)) { await reply(socket, "403 Forbidden", "text/plain", "Origen no permitido"); return }
    // Quien abre directamente la dirección de otro programa entra también por aquí.
    if (login && forwarding.length > 0 && asked.method == "POST" && asked.path.endsWith("/login")) { await enter(socket, asked); return }
    if (asked.method == "GET" && asked.path == "/style.css") { await reply(socket, "200 OK", "text/css", style); return }
    if (asked.method == "GET" && asked.path == "/app.js") { await reply(socket, "200 OK", "text/javascript", SCRIPT); return }
    if (login && asked.method == "POST" && asked.path == "/login") { await enter(socket, asked); return }
    if (!hasPass(asked.head)) {
        const given = givenKey(asked)
        const caller = callerOf(asked.head)
        if (given == "" && login) {
            if (asked.method == "GET" && (asked.path == "/" || (forwarding.length > 0 && asked.path.endsWith("/")))) { await askForKey(socket, "200 OK", "") } else { await reply(socket, "403 Forbidden", "text/plain", "Hay que entrar") }
            return
        }
        if (given != "" && isBlocked(caller, Date.now())) { await reply(socket, "429 Too Many Requests", "text/plain", "Demasiados intentos"); return }
        if (!sameText(given, token)) {
            if (given != "") { noteFailure(caller, Date.now()) }
            await reply(socket, "403 Forbidden", "text/plain", "Falta la clave: abre la dirección completa que enseña el programa")
            return
        }
    }
    if (forwarding.length > 0) {
        const find = forwarding[0]
        const to = find(asked.path)
        if (to !== undefined) { await toOther(socket, asked, to); return }
    }
    if (answering.length > 0 && asked.path.startsWith("/api/")) {
        await serveApi(socket, { method: asked.method, path: asked.path, query: asked.query, body: asked.body, next: "" }, answering[0])
        return
    }
    if (asked.method == "GET" && asked.path == "/terminal" && forTerminals.length > 0) {
        const key = headerOf(asked.head, "sec-websocket-key")
        if (key == "" || headerOf(asked.head, "upgrade").toLowerCase() != "websocket") { await reply(socket, "426 Upgrade Required", "text/plain", "Se usa con un terminal"); return }
        await serveTerminal(socket, forTerminals[0], key, queryOf(asked.query, "size"), asked.body)
        return
    }
    if (asked.method == "GET" && asked.path == "/") { await reply(socket, "200 OK", "text/html", page); return }
    if (asked.method == "GET" && asked.path == "/events") { await openEvents(socket, asked); return }
    if (asked.method == "POST" && asked.path == "/event") {
        const found = findSession(headerOf(asked.head, "x-client"))
        if (found.length == 0) { await reply(socket, "410 Gone", "text/plain", ""); return }
        for (const message of asked.body.split("\x1e")) { attend(found[0], message) }
        // Por si ningún aviso ha cambiado nada: hay que decir que se han atendido.
        present(found[0].id)
        await reply(socket, "200 OK", "text/plain", "")
        return
    }
    await reply(socket, "404 Not Found", "text/plain", "No existe")
}

// Lo que se espera a que alguien acabe de pedir, y lo que puede mandar quien aún no ha entrado.
const PATIENCE = 30000
const MAX_STRANGER = 4096

async function handle(socket: Socket): Promise<void> {
    const source: CancellationSource = createCancellation()
    let data = ""
    let end = -1
    while (end < 0) {
        const more = await socket.readUntil(65536, PATIENCE, cancellationToken(source))
        if (!more.isOk() || more.value() == "" || data.length > 32768) { socket.end(); return }
        data += more.value()
        end = data.indexOf("\r\n\r\n")
    }
    const head = data.slice(0, end)
    const first = head.slice(0, head.indexOf("\r\n") < 0 ? head.length : head.indexOf("\r\n")).split(" ")
    if (first.length < 3) { await reply(socket, "400 Bad Request", "text/plain", ""); return }
    const lengthText = headerOf(head, "content-length")
    const length = lengthText == "" ? 0 : parseInt(lengthText)
    const bearer = headerOf(head, "authorization")
    const known = hasPass(head) || sameText(headerOf(head, "x-token"), token) || (bearer.startsWith("Bearer ") && sameText(bearer.slice(7).trim(), token))
    const most = known ? MAX_BODY : MAX_STRANGER
    if (length > most) { await reply(socket, "413 Content Too Large", "text/plain", ""); return }
    let parts: string[] = [data.slice(end + 4)]
    let have = parts[0].length
    while (have < length) {
        const more = await socket.readUntil(65536, PATIENCE, cancellationToken(source))
        if (!more.isOk() || more.value() == "") { socket.end(); return }
        have = have + more.value().length
        parts.push(more.value())
    }
    const mark = first[1].indexOf("?")
    const asked: Asked = {
        method: first[0], path: mark < 0 ? first[1] : first[1].slice(0, mark), query: mark < 0 ? "" : first[1].slice(mark + 1),
        head: head, body: parts.join("")
    }
    await answer(socket, asked)
}

async function acceptAll(server: Server): Promise<void> {
    while (true) {
        const socket = await server.accept()
        // Puede ser pasajero (demasiadas conexiones a la vez): se sigue escuchando.
        if (!socket.isOk()) { await sleep(200); continue }
        handle(socket.value())
    }
}

function randomToken(): string {
    const made = spawnSync("/bin/sh", ["-c", "od -An -N16 -tx1 /dev/urandom"])
    return made.status == 0 ? made.stdout.replaceAll(" ", "").replaceAll("\n", "").trim() : ""
}

/**
 * Sirve un componente como página web. Cada ventana que se abre tiene su propio
 * estado y su foco; las señales y los stores de fuera son de todas. Devuelve la
 * dirección que hay que abrir.
 *
 *   const url = serve(App, { title: "Tareas" })
 *   if (url.isOk()) { print(url.value()) } else { printError(url.error()) }
 *
 * Se puede usar a la vez que `mount`: el terminal y la web enseñan lo mismo.
 */
export function serve(app: () => View, options: ServeOptions = {}): Result<string, string> {
    if (application.length > 0) { return err<string>("ya se está sirviendo una aplicación") }
    const port = options.port ?? 8080
    const host = options.host ?? "127.0.0.1"
    const asked = options.token
    token = asked === undefined ? randomToken() : asked
    if (token == "" && asked === undefined) { return err<string>("no se ha podido crear la clave de la dirección") }
    login = options.login ?? false
    if (login && token.length < 16) { return err<string>("la clave de entrada es demasiado corta: 16 letras como poco") }
    cookie = "easy_ui_" + numberToString(port)
    const remote = options.terminal
    if (remote !== undefined) { forTerminals = [remote] }
    const api = options.api
    if (api !== undefined) { answering = [api] }
    const elsewhere = options.forward
    if (elsewhere !== undefined) { forwarding = [elsewhere] }
    const where = ":" + numberToString(port)
    const others: string[] = options.hosts ?? []
    allowed = ["127.0.0.1" + where, "localhost" + where, host + where, ...others]
    shownTitle = escapeHtml(options.title ?? "easy-ui")
    shownLang = escapeHtml(options.lang ?? "es")
    page = pageHtml(shownTitle, shownLang)
    style = CSS + (options.css ?? "")
    const server = net.listen(port, host)
    if (!server.isOk()) { return err<string>("no se puede escuchar en " + host + where + ": " + server.error().message) }
    application = [app]
    const outside: Browser = new Browser((code: number): void => { process.exit(code) })
    useDefaultRenderer(outside, false)
    startLoop()
    acceptAll(server.value())
    // Mantiene vivo el canal aunque no pase nada.
    setInterval(() => {
        for (const [id, session] of sessions) {
            let s: rc<Session> = session
            s.outbox.push(":\n\n")
            pump(id)
        }
        pingTerminals()
    }, 15000)
    return ok("http://" + (host == "0.0.0.0" ? "127.0.0.1" : host) + where + "/" + (token == "" || login ? "" : "?t=" + token))
}
