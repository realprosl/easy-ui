// El renderizador web, sin navegador. Con uno de verdad: browser/gallery.cjs.
import { View, Style, FILL, percent, signal, Text, Paragraph, Empty, Lines, Column, Row, Box, Divider, Button, Checkbox, TextInput, List, Table, ProgressBar, Layers, Modal, Tint, host, useFocus, component, render, sendInput, theme, Key, useUnmount } from "easy-ui/tui"
import { renderHtml, Web } from "easy-ui/html"
import { App } from "../examples/todo/app"
import { check, same, log, logged } from "./check"

// Sin las marcas de los componentes, que no se ven.
function html(view: () => View): string {
    let out = renderHtml(view)
    while (out.includes("<ui-c")) {
        const at = out.indexOf("<ui-c")
        const end = out.indexOf(">", at)
        out = out.slice(0, at) + out.slice(end + 1)
    }
    return out.replaceAll("</ui-c>", "")
}

function testMarkup(): void {
    same("texto escapado", html(() => Text("<b>\"a\" & b")), "<span class=\"ui-text\">&lt;b&gt;&quot;a&quot; &amp; b</span>")
    same("color del tema, como variable", html(() => Text("a", { color: theme().primary, bold: true })), "<span class=\"ui-text\" style=\"color:var(--ui-primary);font-weight:600;\">a</span>")
    check("ANSI dentro de un texto", html(() => Text("a\x1b[31mb\x1b[0mc\x1b[2J")).includes("a<span style=\"color:#c53030;\">b</span>c</span>"))
    check("ANSI de 24 bits y de 256 colores", html(() => Lines(["\x1b[38;2;1;2;3ma\x1b[48;5;196mb"])).includes("color:rgb(1,2,3);background:rgb(255,0,0);"))
    same("nada que enseñar", html(() => Empty()), "")
    check("Row y Column", html(() => Row({ gap: 2 }, Column({}, Text("a")))).startsWith("<div class=\"ui-row\" style=\"gap:calc(var(--ui-gap-x)*2);\"><div class=\"ui-col\""))
    check("los anchos", html(() => Column({ width: 20 }, Text("a"))).includes("width:20ch;") && html(() => Column({ width: percent(50) }, Text("a"))).includes("width:50%;"))
    check("lo que ocupa el sitio, y quien lo contiene", html(() => Box({}, Divider({}))).startsWith("<section class=\"ui-box ui-border-rounded ui-fill\""))
    check("ProgressBar", html(() => ProgressBar({ value: 0.25 })).includes("aria-valuenow=\"25\"") && html(() => ProgressBar({ value: 0.25 })).includes("width:25%"))
    check("lo pintado a mano con host, como texto", html(() => host([], (self: View) => { let v: View = self; v.lines = ["a<", "b"]; v.width = 2 })).includes("<pre class=\"ui-lines\">a&lt;\nb</pre>"))
}

function testWebStyles(): void {
    const card: Style[] = [new Web({ className: "card", css: "color:red" }), new Web({ className: "big", id: "uno", title: "a \"b\"" })]
    const box = html(() => Box({ style: card }, Text("a")))
    check("en una etiqueta", box.startsWith("<section class=\"ui-box ui-border-rounded card big\" style=\"color:red\" id=\"uno\" title=\"a &quot;b&quot;\">"))
    check("en un control, en su elemento", html(() => Button({ style: card }, Text("a"))).startsWith("<button class=\"ui-button ui-primary card big\""))
    check("en un texto", html(() => Text("a", { style: card })).startsWith("<span class=\"ui-text card big\" style=\"color:red\""))
    check("solo en el de fuera", !html(() => Box({ style: card }, Box({}, Text("a")))).slice(60).includes("card"))
}

function testControls(): void {
    const on = signal(true)
    check("casilla", html(() => Checkbox({ bind: on }, Text("a"))).includes("type=\"checkbox\"") && html(() => Checkbox({ bind: on }, Text("a"))).includes(" checked=\"\""))
    check("campo", html(() => TextInput({ value: "a\"b", placeholder: "p", maxLength: 5 })).includes("value=\"a&quot;b\" placeholder=\"p\"") && html(() => TextInput({ maxLength: 5 })).includes("maxlength=\"5\""))
    check("contraseña", html(() => TextInput({ mask: "•" })).includes("type=\"password\""))
    check("un botón desactivado no avisa", !html(() => Button({ disabled: true }, Text("a"))).includes("data-click"))
    let many: string[] = []
    for (let i = 0; i < 5000; i++) { many.push("fila " + numberToString(i)) }
    const items = many
    const list = html(() => List({ items: items, height: 10 }))
    check("de una lista enorme solo va una parte", list.includes("fila 399<") && !list.includes("fila 400<") && list.includes("… 4600 más"))
    check("un diálogo se marca", html(() => Layers(Text("a"), Modal({ title: "T" }, Text("b")))).includes("ui-dims ui-dialog") && html(() => Layers(Text("a"), Modal({}, Text("b")))).includes("data-trap"))
    check("una celda no puede meter HTML", html(() => Table({ columns: [{ title: "<i>" }], rows: [["<img src=x>"]], height: 4 })).includes("&lt;img src=x&gt;"))
    check("useFocus propio: se puede enfocar", renderHtml(() => component(() => { useFocus((k: Key): boolean => true); return Text("a") })).includes("tabindex=\"0\" data-keys data-f="))
}

function testTogether(): void {
    check("el ejemplo todo, tal cual", html(App).includes("Nueva tarea (enter)"))
    // Montar algo en la web no toca lo que hay en el terminal.
    const n = signal(0)
    const counter = (): View => {
        useUnmount(() => { log("fuera") })
        return Button({ onPress: () => { n.set(n.peek() + 1) } }, Text(() => "n" + numberToString(n.get())))
    }
    render(counter)
    logged()
    check("la web ve la misma señal", html(counter).includes("n0"))
    same("y al desmontarla se limpia solo ella", logged(), "fuera")
    check("el terminal sigue con su foco", sendInput("\r").join("").includes("n1"))
}

export function testHtml(): void {
    testMarkup()
    testWebStyles()
    testControls()
    testTogether()
}
