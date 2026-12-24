// La página: su CSS y el JavaScript que aplica los cambios y devuelve lo que hace
// la persona. Es siempre el mismo, sea cual sea la aplicación.

export const CSS = `
*,*::before,*::after{box-sizing:border-box}
:root{--ui-font:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--ui-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace;--ui-radius:.5rem;--ui-line:1.5rem;--ui-row:1.9rem;--ui-gap-x:.6rem;--ui-gap-y:.75rem;--ui-pad-x:.75rem;--ui-pad-y:.5rem}
html,body{margin:0;min-height:100%}
body{background:var(--ui-bg);color:var(--ui-fg);font:1rem/1.5 var(--ui-font);padding:1rem}
ui-c{display:contents}
ui-c.ui-focusable{display:block}
#app{display:flex;flex-direction:column;align-items:flex-start}
.ui-col{display:flex;flex-direction:column;align-items:flex-start;max-width:100%}
.ui-row{display:flex;gap:var(--ui-gap-x);align-items:flex-start;flex-wrap:wrap;max-width:100%}
.ui-row.ui-fill{flex-wrap:nowrap}
.ui-middle{align-items:center}
.ui-col>*,.ui-row>*,.ui-col>ui-c>*,.ui-row>ui-c>*{flex-shrink:0;max-width:100%}
.ui-fill{width:100%;min-width:0}
.ui-row>.ui-fill,.ui-row>ui-c>.ui-fill{flex-shrink:1!important}
.ui-grow{flex:1 1 0;min-width:0}
.ui-text{white-space:pre-wrap;min-height:1lh;overflow-wrap:anywhere}
.ui-wrap{width:auto}
.ui-paragraph{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
.ui-fit{overflow:hidden}
.ui-screen{min-height:calc(100dvh - 2rem)}
.ui-center{align-items:center;justify-content:center}
.ui-spread{justify-content:space-between;align-items:center}
.ui-lines{margin:0;font-family:var(--ui-mono);line-height:1.3;max-width:100%;overflow:auto}
.ui-shadow{box-shadow:0 .25rem 1.25rem rgb(0 0 0/.35)}
.ui-box{border:1px solid var(--ui-subtle);border-radius:var(--ui-radius);display:flex;flex-direction:column;max-width:100%}
.ui-body{flex:1;width:100%}
.ui-border-single,.ui-border-ascii{border-radius:0}
.ui-border-double{border-width:3px;border-style:double}
.ui-border-heavy{border-width:2px}
.ui-border-none{border-color:transparent!important}
.ui-focused,.ui-box:focus-within:has(>.ui-body>.ui-bare){border-color:var(--ui-primary)!important}
.ui-title,.ui-footer{padding:.35rem var(--ui-pad-x) 0}
.ui-footer{padding:0 var(--ui-pad-x) .35rem;font-size:.85em}
.ui-divider{display:flex;align-items:center;gap:.75rem;color:var(--ui-subtle);min-height:var(--ui-line)}
.ui-divider::before,.ui-divider::after{content:"";flex:1;border-top:1px solid currentColor}
.ui-divider:not(:has(*))::after{display:none}
.ui-divider-left:has(*)::before,.ui-divider-right::after{flex:0 0 1rem}
.ui-vdivider{width:0;border-left:1px solid;color:var(--ui-subtle)}
.ui-pressable{cursor:pointer;max-width:100%;width:100%}
.ui-layers{position:relative;width:100%}
.ui-layer:empty,.ui-layer:not(:has(*:not(ui-c))){display:none}
.ui-layer{position:fixed;inset:0;display:grid;place-items:center;padding:1rem;pointer-events:none;z-index:10}
.ui-layer *{pointer-events:auto}
.ui-layer:has(.ui-dims){background:rgb(0 0 0/.5);pointer-events:auto}
.ui-dialog{box-shadow:0 1rem 3rem rgb(0 0 0/.45);max-height:100%;overflow:auto}
.ui-at-top{align-self:start;margin-top:8vh}
.ui-at-bottom-right{place-self:end;gap:.5rem}
button,input,select{font:inherit;color:inherit}
.ui-button{border:1px solid transparent;border-radius:var(--ui-radius);padding:.35rem .9rem;background:var(--ui-selection);color:var(--ui-fg);cursor:pointer;--c:var(--ui-primary)}
.ui-button.ui-success{--c:var(--ui-success)}.ui-button.ui-warning{--c:var(--ui-warning)}.ui-button.ui-danger{--c:var(--ui-danger)}.ui-button.ui-info{--c:var(--ui-info)}.ui-button.ui-neutral{--c:var(--ui-muted)}
.ui-row:has(>ui-c>.ui-button,>.ui-button){align-items:center}
.ui-button:is(.ui-success,.ui-warning,.ui-danger,.ui-info){color:var(--c)}
.ui-button:hover:not(:disabled),.ui-button:focus-visible{background:var(--c);color:var(--ui-on-accent)}
.ui-button:active:not(:disabled){filter:brightness(.9)}
.ui-open{position:fixed;left:50%;top:1rem;transform:translateX(-50%);z-index:50;padding:.7rem 1.2rem;border-radius:.6rem;background:var(--ui-primary);color:var(--ui-bg);text-decoration:none;font-weight:600;box-shadow:0 .4rem 1.6rem rgb(0 0 0/.4)}
.ui-ghost{background:none;color:var(--c)}
.ui-button:disabled{opacity:.5;cursor:default}
.ui-button>*{display:inline}
:focus-visible{outline:2px solid var(--ui-primary);outline-offset:2px}
.ui-picker input{display:none}
.ui-picker{display:inline-flex;gap:.4rem;align-items:center}
body.ui-dropping::after{content:"Suelta para adjuntar";position:fixed;inset:.5rem;border:2px dashed var(--ui-primary);border-radius:1rem;display:grid;place-items:center;background:rgb(0 0 0/.45);color:var(--ui-fg);font-size:1.2rem;z-index:30;pointer-events:none}
.ui-toggle{display:inline-flex;gap:.5rem;align-items:center;cursor:pointer}
.ui-toggle input{accent-color:var(--ui-primary);width:1.05rem;height:1.05rem;margin:0;flex:none}
.ui-switch input{appearance:none;width:2.1rem;height:1.2rem;border-radius:1rem;background:var(--ui-track);position:relative;transition:background .15s;cursor:pointer}
.ui-switch input::after{content:"";position:absolute;inset:.15rem auto .15rem .15rem;width:.9rem;border-radius:50%;background:var(--ui-fg);transition:translate .15s}
.ui-switch input:checked{background:var(--ui-success)}
.ui-switch input:checked::after{translate:.9rem 0;background:var(--ui-bg)}
.ui-label{display:inline-flex;gap:.5rem}
.ui-field{display:flex;gap:.75rem;align-items:center}
.ui-field>.ui-text{flex:none}
.ui-field input,.ui-field select{flex:1;min-width:0;accent-color:var(--ui-primary)}
.ui-input{background:var(--ui-surface);border:1px solid var(--ui-subtle);border-radius:var(--ui-radius);padding:.35rem .6rem;min-width:0;margin:.25rem 0}
.ui-input::placeholder{color:var(--ui-muted);opacity:.8}
.ui-bare{background:none;border:0;padding:0;margin:0;outline:none}
.ui-tabs{display:flex;gap:.25rem;border-bottom:1px solid var(--ui-subtle);overflow-x:auto}
.ui-tab{background:none;border:0;border-bottom:2px solid transparent;padding:.4rem .8rem;color:var(--ui-muted);flex:none}
button.ui-tab{cursor:pointer;outline-offset:-2px}
.ui-tab[aria-selected=true]{color:var(--ui-primary);border-color:var(--ui-primary);font-weight:600}
.ui-scroll{overflow:auto;border-radius:calc(var(--ui-radius) - .15rem);overscroll-behavior:contain}
.ui-item{display:flex;gap:.6rem;align-items:center;min-height:var(--ui-row);padding:0 .5rem;cursor:pointer;color:var(--ui-muted);border-radius:calc(var(--ui-radius) - .15rem)}
.ui-item:hover,.ui-table tbody tr:hover{background:var(--ui-surface)}
.ui-item[aria-selected=true],.ui-table tr[aria-selected=true]{background:var(--ui-selection)!important;color:var(--ui-fg)}
.ui-detail{color:var(--ui-muted);font-size:.9em}
.ui-more{color:var(--ui-accent)}
.ui-twist{width:1rem;text-align:center;color:var(--ui-accent);flex:none}
.ui-log{font-family:var(--ui-mono);font-size:.9em;white-space:pre-wrap;overflow-wrap:anywhere}
.ui-table table{border-collapse:collapse;width:100%}
.ui-table th{position:sticky;top:0;background:var(--ui-surface);color:var(--ui-muted);cursor:pointer;border-bottom:1px solid var(--ui-subtle);white-space:nowrap}
.ui-table th,.ui-table td{padding:.25rem .6rem;height:var(--ui-row)}
.ui-table th[aria-sort=ascending]::after{content:" ↑"}.ui-table th[aria-sort=descending]::after{content:" ↓"}
.ui-table th[aria-sort=ascending],.ui-table th[aria-sort=descending]{color:var(--ui-primary)}
.ui-table tbody tr{cursor:pointer;color:var(--ui-muted)}
.ui-table td:first-child{color:var(--ui-fg)}
.ui-progress{display:flex;gap:.6rem;align-items:center;min-height:var(--ui-line)}
.ui-bar{flex:1;height:.6rem;border-radius:1rem;background:var(--ui-track);overflow:hidden}
.ui-bar i{display:block;height:100%;background:currentColor;border-radius:inherit;transition:width .2s}
.ui-meter{display:inline-flex;gap:2px;align-items:center;min-height:var(--ui-line)}
.ui-meter i{width:.5rem;height:.8rem;background:var(--ui-track);border-radius:2px}
.ui-meter .on{background:currentColor}
.ui-spinner{width:1rem;height:1rem;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:ui-spin .8s linear infinite}
@keyframes ui-spin{to{rotate:1turn}}
.ui-spark{display:block}
.ui-spark svg{display:block;width:100%;height:var(--ui-line)}
.ui-spark polyline{fill:none;stroke:currentColor;stroke-width:1.5;vector-effect:non-scaling-stroke}
.ui-bars{display:grid;grid-template-columns:auto 1fr auto;gap:.25rem .75rem;align-items:center}
.ui-columns{display:flex;gap:3px;align-items:flex-end}
.ui-columns i{width:.8rem;background:currentColor;border-radius:2px 2px 0 0}
.ui-badge{border-radius:.3rem;padding:0 .45rem;font-size:.85em;font-weight:600;display:inline-flex;gap:.3rem;align-items:center}
.ui-badge .ui-text{min-height:0}
.ui-pill{border-radius:1rem;padding:0 .7rem}
.ui-alert{display:flex;gap:.6rem;border-left:3px solid;padding:.4rem .75rem;background:var(--ui-surface);border-radius:.2rem}
#off{position:fixed;inset:auto 1rem 1rem auto;background:var(--ui-danger);color:var(--ui-on-accent);padding:.4rem .9rem;border-radius:var(--ui-radius);z-index:20}
@media(max-width:40rem){body{padding:.6rem}:root{--ui-row:2.4rem}.ui-row:has(>.ui-box,>ui-c>.ui-box){flex-wrap:wrap}.ui-row>.ui-box,.ui-row>ui-c>.ui-box{width:100%!important}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
`

export const SCRIPT = `
(() => {
  const params = new URLSearchParams(location.search);
  const token = params.get("t") || "";
  const app = document.getElementById("app");
  const off = document.getElementById("off");
  const touch = matchMedia("(pointer:coarse)").matches;
  let client = "", sent = 0, acked = 0, bound = new Set(), outbox = [], busy = false, applying = false, waiting = null;

  // ── Hacia el programa ──
  const clean = (text) => String(text).replace(/[\\x1c-\\x1f]/g, " ");
  function send(type, target, value) {
    outbox.push([type, target, ++sent, clean(value)].join("\\x1f"));
    if (!busy) flush();
    return sent;
  }
  async function flush() {
    busy = true;
    while (outbox.length && client) {
      // Los trozos de un archivo van de uno en uno: el servidor admite 4 MB por petición.
      let size = 0, n = 0;
      while (n < outbox.length && (n === 0 || size + outbox[n].length < 1500000)) size += outbox[n++].length;
      const body = outbox.splice(0, n).join("\\x1e");
      try {
        await fetch("event", { method: "POST", headers: { "X-Client": client, "X-Token": token }, body });
      } catch { break; }
    }
    busy = false;
  }

  // ── Desde el programa ──
  function parse(html) {
    const t = document.createElement("template");
    t.innerHTML = html;
    return t.content;
  }
  // Lo escrito manda hasta que el programa contesta a ello.
  function setValue(el, value) {
    if ((el._n || 0) > acked) return;
    if (el.value !== value) el.value = value;
  }
  function syncAttributes(from, to) {
    for (const a of [...from.attributes]) if (!to.hasAttribute(a.name) && a.name !== "inert") from.removeAttribute(a.name);
    for (const a of to.attributes) if (from.getAttribute(a.name) !== a.value) from.setAttribute(a.name, a.value);
    if (from.localName === "input") {
      if (from.type === "checkbox" || from.type === "radio") { if ((from._n || 0) <= acked) from.checked = to.hasAttribute("checked"); }
      else setValue(from, to.getAttribute("value") || "");
    }
  }
  function morph(from, to) {
    syncAttributes(from, to);
    if (from.localName !== "input") morphChildren(from, to);
    if (from.localName === "select") setValue(from, to.dataset.value);
  }
  const same = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.id || "") === (b.id || "");
  function morphChildren(from, to) {
    let at = from.firstChild;
    const byId = new Map();
    for (const c of from.children) if (c.id) byId.set(c.id, c);
    for (const next of [...to.childNodes]) {
      let match = next.id && byId.get(next.id) || null;
      if (match && match !== at) from.insertBefore(match, at);
      else if (!match && at && same(at, next)) match = at;
      if (!match) { from.insertBefore(next, at); continue; }
      if (match === at) at = at.nextSibling;
      if (match.nodeType === 1) morph(match, next);
      else if (match.data !== next.data) match.data = next.data;
    }
    while (at) { const gone = at; at = at.nextSibling; gone.remove(); }
  }
  function settle() {
    // Con un diálogo abierto, lo de detrás no se puede usar.
    const open = [...document.querySelectorAll("[data-trap]")];
    const top = open[open.length - 1] || null;
    for (const base of document.querySelectorAll(".ui-base")) base.inert = !!base.parentElement.querySelector(":scope > .ui-layer [data-trap]");
    for (const d of open) d.inert = d !== top;
    for (const el of document.querySelectorAll("[data-follow]")) if (el._end !== false) el.scrollTop = el.scrollHeight;
    for (const el of document.querySelectorAll("[data-at]")) {
      if (el._at === el.dataset.at) continue;
      el._at = el.dataset.at;
      const row = el.querySelector("[aria-selected=true]");
      if (!row) continue;
      const a = el.getBoundingClientRect(), b = row.getBoundingClientRect(), head = el.querySelector("thead");
      const top = a.top + (head ? head.offsetHeight : 0);
      if (b.top < top) el.scrollTop -= top - b.top;
      else if (b.bottom > a.bottom) el.scrollTop += b.bottom - a.bottom;
    }
  }
  function focusOn(name, first) {
    if (first && touch) return;
    const el = [...document.querySelectorAll("[data-f]")].find((e) => e.dataset.f === name);
    if (el && el !== document.activeElement) el.focus({ preventScroll: first, focusVisible: !first });
  }
  function receive(m) {
    if (m.ack) acked = m.ack;
    if (m.theme) document.getElementById("theme").textContent = m.theme;
    if (m.keys) bound = new Set(m.keys);
    const first = !!m.client;
    applying = true;
    if (first) {
      client = m.client;
      sent = acked = 0;
      outbox = [];
      off.hidden = true;
      app.replaceChildren(parse(m.html));
    }
    for (const [id, html] of m.patch || []) {
      const el = document.getElementById(id), next = parse(html).firstElementChild;
      if (el && next) morph(el, next);
    }
    settle();
    if (m.focus) focusOn(m.focus, first);
    applying = false;
    resume();
    if (m.insert) document.execCommand("insertText", false, m.insert);
    if (m.listen) listen(m.listen);
    if (m.open && m.open.startsWith("https://")) {
      // El navegador no deja abrir otra página sin que se pulse algo.
      const link = document.createElement("a");
      link.href = m.open; link.target = "_blank"; link.rel = "noopener noreferrer"; link.className = "ui-open";
      link.textContent = "Abrir " + new URL(m.open).host + " ↗";
      link.onclick = () => link.remove();
      document.querySelectorAll(".ui-open").forEach((old) => old.remove());
      document.body.append(link);
    }
    if (m.go) { source.close(); location.href = m.go; }
    if (m.closed) { source.close(); off.textContent = "Cerrado"; off.hidden = false; app.inert = true; }
  }

  // ── Teclado ──
  const names = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", PageUp: "pageup", PageDown: "pagedown", Home: "home", End: "end", Escape: "escape", Enter: "enter", Tab: "tab", Backspace: "backspace", Delete: "delete", Insert: "insert", " ": "space" };
  // Como la ve el programa: nombre, carácter, ctrl, alt y shift, y su etiqueta.
  function keyOf(e) {
    let name = names[e.key] || (/^F\\d+$/.test(e.key) ? e.key.toLowerCase() : ""), ch = "";
    const ctrl = e.ctrlKey || e.metaKey;
    if (!name && e.key.length > 2) return null;
    if (!name && ctrl) name = e.key.toLowerCase();
    if (name === "enter" && e.altKey) { name = "char"; ch = "\\r"; }
    if (name === "space") ch = " ";
    if (!name) { name = "char"; ch = e.key; }
    const shift = e.shiftKey && name !== "char" && name !== "space";
    const label = (ctrl ? "ctrl+" : "") + (e.altKey ? "alt+" : "") + (shift ? "shift+" : "") + (name === "char" ? ch : name);
    return { label, wire: [name, ch, +ctrl, +e.altKey, +shift].join("\\n") };
  }
  const editing = (el) => el.matches("input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea");
  // Teclas que son del propio control.
  function belongs(el, e) {
    if (e.ctrlKey || e.metaKey) return editing(el) && "acvxzy".includes(e.key.toLowerCase());
    if (e.altKey) return false;
    if (editing(el)) return e.key.length === 1 || ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key);
    if (el.matches("select")) return e.key !== "Escape";
    if (el.matches("input")) return e.key === " " || e.key.startsWith("Arrow") || ["Home", "End", "PageUp", "PageDown"].includes(e.key);
    return el.matches("button,a") && (e.key === " " || e.key === "Enter");
  }
  document.addEventListener("keydown", (e) => {
    if (e.isComposing || e.defaultPrevented || e.key === "Tab") return;
    const key = keyOf(e), el = document.activeElement || document.body;
    if (!key) return;
    const all = el.closest("[data-keys]");
    if (all && !(e.ctrlKey || e.metaKey) && !belongs(el, e)) {
      const f = el.closest("[data-f]") || all.querySelector("[data-f]");
      e.preventDefault();
      send("key", f ? f.dataset.f : "", key.wire);
      return;
    }
    if (bound.has(key.label) && !belongs(el, e)) {
      e.preventDefault();
      if (!(e.key === "Enter" && el.dataset.submit && key.label === "enter")) { send("shortcut", "", key.wire); return; }
    }
    if (e.key === "Enter" && el.dataset.submit && !e.altKey) { e.preventDefault(); submit(el); }
  });
  // Tras enviar, el programa suele vaciar el campo. Lo que se teclee hasta que
  // conteste se guarda y se escribe después, para que no se pegue a lo de antes.
  function submit(el) { el._n = el._wait = send("event", el.dataset.submit, el.value); el._typed = []; }
  document.addEventListener("keydown", (e) => {
    const el = e.target;
    if (!(el._wait > acked) || e.isComposing || e.ctrlKey || e.metaKey || (e.key.length !== 1 && e.key !== "Enter")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    el._typed.push(e.key);
    waiting = el;
  }, true);
  function resume() {
    const el = waiting;
    if (!el || el._wait > acked) return;
    waiting = null;
    const typed = el._typed.splice(0);
    const at = typed.indexOf("Enter"), text = (at < 0 ? typed : typed.slice(0, at)).join("");
    if (text) { el.focus(); document.execCommand("insertText", false, text); }
    if (at >= 0) { submit(el); el._typed = typed.slice(at + 1); if (el._typed.length) waiting = el; }
  }
  // ── Archivos: pegados, soltados o elegidos. Suben en trozos y llegan a useFiles. ──
  const PART = 1000000, MAX = 25 * 1024 * 1024;
  let uploads = 0;
  function upload(list) {
    const files = [...list].slice(0, 10);
    if (!files.length || !bound.has("files")) return false;
    const id = ++uploads, notes = [];
    let pending = files.length;
    const done = () => { if (--pending === 0) send("files", String(id), notes.join("\\n")); };
    files.forEach((file, i) => {
      if (file.size > MAX) { notes.push("x\\t" + file.name); done(); return; }
      const reader = new FileReader();
      reader.onload = () => {
        const data = String(reader.result), at = data.indexOf(",") + 1, count = Math.max(1, Math.ceil((data.length - at) / PART));
        for (let n = 0; n < count; n++) send("part", id + "." + i, [n, count, data.slice(at + n * PART, at + (n + 1) * PART)].join("\\n"));
        notes.push(i + "\\t" + file.name);
        done();
      };
      reader.onerror = () => { notes.push("x\\t" + file.name); done(); };
      reader.readAsDataURL(file);
    });
    return true;
  }
  document.addEventListener("change", (e) => {
    if (e.target.dataset && "files" in e.target.dataset) { upload(e.target.files); e.target.value = ""; }
  });
  document.addEventListener("keydown", (e) => {
    const el = e.target.closest && e.target.closest("[data-pick]");
    if (el && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); el.querySelector("input").click(); }
  });
  // ── Dictado: graba, termina solo al callar y sube un WAV de 16 kHz. Llega a useAudio. ──
  let tape = null;
  const tellAudio = (kind, text, id) => send("audio", id || "", kind + "\\n" + (text || ""));
  function wavOf(samples) {
    const data = new DataView(new ArrayBuffer(44 + samples.length * 2));
    const text = (at, s) => { for (let i = 0; i < s.length; i++) data.setUint8(at + i, s.charCodeAt(i)); };
    text(0, "RIFF"); data.setUint32(4, 36 + samples.length * 2, true); text(8, "WAVEfmt "); data.setUint32(16, 16, true);
    data.setUint16(20, 1, true); data.setUint16(22, 1, true); data.setUint32(24, 16000, true); data.setUint32(28, 32000, true);
    data.setUint16(32, 2, true); data.setUint16(34, 16, true); text(36, "data"); data.setUint32(40, samples.length * 2, true);
    for (let i = 0; i < samples.length; i++) data.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true);
    return new Blob([data], { type: "audio/wav" });
  }
  function uploadAudio(blob) {
    const id = ++uploads, reader = new FileReader();
    reader.onload = () => {
      const data = String(reader.result), at = data.indexOf(",") + 1, count = Math.ceil((data.length - at) / PART);
      for (let n = 0; n < count; n++) send("part", id + ".0", [n, count, data.slice(at + n * PART, at + (n + 1) * PART)].join("\\n"));
      tellAudio("done", "", String(id));
    };
    reader.onerror = () => tellAudio("error", "no se puede leer la grabación");
    reader.readAsDataURL(blob);
  }
  async function listen(action) {
    if (action !== "start") { if (tape) tape.end(action === "stop"); return; }
    if (tape) return;
    let ended = 0;                 // 1: vale lo grabado; 2: no
    const mine = tape = { end: (keep) => { ended = keep ? 1 : 2; } };
    const leave = (why) => { if (tape === mine) tape = null; if (why && ended !== 2) tellAudio("error", why); };
    if (!navigator.mediaDevices) return leave("el navegador solo deja usar el micrófono en una página con https");
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } }); }
    catch (e) { return leave(e.name === "NotAllowedError" ? "no hay permiso para usar el micrófono: dáselo a esta página en el navegador" : e.name === "NotFoundError" ? "no hay ningún micrófono" : "no se puede usar el micrófono: " + e.message); }
    const release = () => stream.getTracks().forEach((t) => t.stop());
    if (ended) { release(); return leave("no te he oído"); }
    const ctx = new AudioContext(), meter = ctx.createAnalyser(), wave = new Float32Array(2048), chunks = [];
    meter.fftSize = 2048;
    ctx.createMediaStreamSource(stream).connect(meter);
    ctx.resume();
    const recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    let spoke = false, still = 0, quiet = Infinity, shown = -1, last = performance.now();
    const began = last;
    const timer = setInterval(() => {
      const now = performance.now(), passed = (now - last) / 1000;
      last = now;
      // Sin medidor (hay navegadores que lo paran) se termina a mano.
      if (ctx.state === "running") {
        meter.getFloatTimeDomainData(wave);
        const volume = Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length) * 32768;
        quiet = Math.min(quiet, Math.max(volume, 20));
        if (volume > Math.max(250, Math.min(quiet, 1000) * 3)) { spoke = true; still = 0; } else still += passed;
        let level = 0;
        for (let top = 90; top < volume && level < 8; top *= 2) level++;
        if (level !== shown && !ended) tellAudio("level", String(shown = level));
        if ((spoke && still >= 1.4) || (!spoke && now - began > 8000)) ended = ended || 1;
      } else spoke = true;
      if (now - began > 115000) ended = ended || 1;
      if (ended && recorder.state !== "inactive") { clearInterval(timer); recorder.stop(); }
    }, 100);
    recorder.onstop = async () => {
      clearInterval(timer);
      release();
      try {
        if (ended === 2) return leave();
        if (!spoke) return leave("no te he oído");
        const whole = await ctx.decodeAudioData(await new Blob(chunks, { type: recorder.mimeType }).arrayBuffer());
        const flat = new OfflineAudioContext(1, Math.max(1, Math.ceil(whole.duration * 16000)), 16000), source = flat.createBufferSource();
        source.buffer = whole;
        source.connect(flat.destination);
        source.start();
        const done = await flat.startRendering();
        leave();
        if (ended !== 2) uploadAudio(wavOf(done.getChannelData(0)));
      } catch (e) { leave("no se puede preparar la grabación: " + e.message); }
      finally { ctx.close(); }
    };
    recorder.start(250);
    tellAudio("listening");
  }
  let dragging = 0;
  const carries = (e) => bound.has("files") && e.dataTransfer && [...e.dataTransfer.types].includes("Files");
  document.addEventListener("dragenter", (e) => { if (carries(e)) { dragging++; document.body.classList.add("ui-dropping"); } });
  document.addEventListener("dragleave", (e) => { if (carries(e) && --dragging <= 0) { dragging = 0; document.body.classList.remove("ui-dropping"); } });
  document.addEventListener("dragover", (e) => { if (carries(e)) e.preventDefault(); });
  document.addEventListener("drop", (e) => {
    dragging = 0; document.body.classList.remove("ui-dropping");
    if (carries(e)) { e.preventDefault(); upload(e.dataTransfer.files); }
  });
  document.addEventListener("paste", (e) => {
    if (e.clipboardData && e.clipboardData.files.length && upload(e.clipboardData.files)) { e.preventDefault(); return; }
    if (!bound.has("paste") || !e.clipboardData) return;
    const text = e.clipboardData.getData("text/plain");
    if (!text) return;
    e.preventDefault();
    send("paste", "", text);
  });

  // ── Ratón, campos y foco ──
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-click]");
    if (el && !el.disabled) send("event", el.dataset.click, el.dataset.value || "");
  });
  document.addEventListener("input", (e) => {
    const el = e.target;
    if (el.dataset.input && !e.isComposing) el._n = send("change", el.dataset.input, el.value);
  });
  document.addEventListener("compositionend", (e) => {
    const el = e.target;
    if (el.dataset && el.dataset.input) el._n = send("change", el.dataset.input, el.value);
  });
  document.addEventListener("change", (e) => {
    const el = e.target;
    if (el.dataset.change) el._n = send("change", el.dataset.change, el.type === "checkbox" ? +el.checked : el.value);
  });
  document.addEventListener("focusin", (e) => {
    const el = e.target.closest("[data-f]");
    if (el && !applying) send("focus", el.dataset.f, "");
  });
  document.addEventListener("scroll", (e) => {
    const el = e.target;
    if (el.dataset && "follow" in el.dataset) el._end = el.scrollTop + el.clientHeight > el.scrollHeight - 8;
  }, true);

  // ── Tamaño, en columnas y filas ──
  function size() {
    const probe = document.createElement("span");
    probe.textContent = "0".repeat(100);
    probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap";
    document.body.append(probe);
    const width = probe.getBoundingClientRect().width / 100, line = probe.getBoundingClientRect().height;
    probe.remove();
    return [Math.max(20, Math.floor(document.documentElement.clientWidth / (width || 8))), Math.max(5, Math.floor(innerHeight / (line || 24)))];
  }
  let resizing = 0;
  addEventListener("resize", () => { clearTimeout(resizing); resizing = setTimeout(() => send("size", "", size().join(",")), 120); });

  const source = new EventSource("events?t=" + encodeURIComponent(token) + "&size=" + size().join(","));
  source.onmessage = (e) => receive(JSON.parse(e.data));
  // Si se corta, el navegador vuelve a conectar solo; si le contestan otra cosa (el servidor se está
  // reiniciando, hay que entrar otra vez), no: se espera a que haya página y se carga de nuevo.
  function comeBack() {
    fetch(location.href, { cache: "no-store" }).then((r) => { if (r.ok) location.reload(); else setTimeout(comeBack, 3000); }, () => setTimeout(comeBack, 3000));
  }
  source.onerror = () => {
    client = ""; off.textContent = "Sin conexión"; off.hidden = false;
    if (source.readyState === EventSource.CLOSED) setTimeout(comeBack, 1000);
  };
})();
`

/** La página de una aplicación. `title` y `lang` ya van escapados. */
export function pageHtml(title: string, lang: string): string {
    return "<!doctype html><html lang=\"" + lang + "\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"referrer\" content=\"no-referrer\">" + "<title>" + title + "</title><style id=\"theme\"></style><link rel=\"stylesheet\" href=\"style.css\"></head><body><div id=\"app\"></div><div id=\"off\" hidden></div><script src=\"app.js\"></script></body></html>"
}
