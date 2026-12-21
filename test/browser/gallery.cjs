// La galería en un navegador de verdad. Necesita Node y Playwright:
//
//   cd examples/gallery && etsc build web.ts --config estatic.web.json --release
//   ./build/web 8125          (en otro terminal; enseña la dirección)
//   node test/browser/gallery.cjs "http://127.0.0.1:8125/?t=…"
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const url = process.argv[2];
const shots = process.env.SHOTS;
let failures = 0;
function check(name, ok, got) {
  console.log((ok ? "ok   " : "FALLO ") + name + (ok ? "" : ": " + JSON.stringify(got)));
  if (!ok) failures++;
}

(async () => {
  const browser = await chromium.launch();
  const open = async (options) => {
    const page = await browser.newPage(options);
    page.on("pageerror", (e) => check("sin errores de JavaScript", false, e.message));
    page.on("console", (m) => { if (m.type() === "error" && !/403|410/.test(m.text())) check("consola limpia", false, m.text()); });
    await page.goto(url);
    await page.waitForSelector("#app > *");
    return page;
  };
  const pause = (page, ms = 150) => page.waitForTimeout(ms);
  const shot = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
  const page = await open({ viewport: { width: 1100, height: 760 } });
  const text = () => page.innerText("#app");

  // Campos
  const name = page.getByLabel("Nombre");
  await name.fill("");
  await name.pressSequentially("Íñigo & <b>", { delay: 5 });
  await pause(page);
  check("lo escrito llega a la señal y se escapa", (await text()).includes("Hola, Íñigo & <b>"), await text());
  check("el campo conserva lo escrito", (await name.inputValue()) === "Íñigo & <b>", await name.inputValue());
  await name.press("ArrowLeft"); await name.press("ArrowLeft"); await name.press("ArrowLeft");
  await name.pressSequentially("xy", { delay: 5 });
  await pause(page);
  check("se puede escribir en medio", (await name.inputValue()) === "Íñigo & xy<b>", await name.inputValue());
  await name.press("Enter");
  await page.waitForSelector("text=Guardado");
  check("enter envía, y sale un aviso", true);
  await page.getByLabel("Volumen").fill("75");
  await pause(page);
  check("el deslizador cambia su número", (await text()).includes("75"), "");
  await page.getByRole("radio", { name: "Azul" }).click();
  await pause(page);
  check("radio y desplegable comparten la señal", (await page.locator("select").inputValue()) === "2", await page.locator("select").inputValue());
  await page.locator("select").selectOption("0");
  await pause(page);
  check("y al revés", await page.getByRole("radio", { name: "Rojo" }).isChecked(), "");
  await page.getByText("Los mismos avisos").click();
  await pause(page);
  check("casilla e interruptor van a la vez", !(await page.getByRole("checkbox", { name: "Avisos" }).first().isChecked()), "");
  await shot(page, "controles");

  // Archivos: elegidos, pegados y soltados llegan a useFiles con sus bytes.
  const fs = require("fs"), os = require("os");
  const big = Buffer.alloc(2500000, 7); big.write("PNG", 1);
  const sample = os.tmpdir() + "/easy-ui-muestra.bin"; fs.writeFileSync(sample, big);
  await page.locator("input[type=file]").setInputFiles(sample);
  await page.getByRole("tab", { name: "Datos" }).click();
  await page.waitForSelector("text=archivo: easy-ui-muestra.bin (2500000 bytes)", { timeout: 15000 });
  check("un archivo grande sube entero, en trozos", true);
  await page.getByRole("tab", { name: "Controles" }).click();
  await pause(page);
  await page.evaluate(() => {
    const dt = new DataTransfer(); dt.items.add(new File(["hola"], "nota ../x.txt"));
    document.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true }));
    const drop = new DataTransfer(); drop.items.add(new File(["ab"], "soltado.png"));
    document.body.dispatchEvent(new DragEvent("drop", { dataTransfer: drop, bubbles: true, cancelable: true }));
  });
  await page.getByRole("tab", { name: "Datos" }).click();
  await page.waitForSelector("text=archivo: soltado.png (2 bytes)", { timeout: 10000 });
  check("pegado y soltado también", (await text()).includes("archivo: nota ../x.txt (4 bytes)"), await text());
  await page.getByRole("tab", { name: "Controles" }).click();
  await pause(page);

  // Atajos y diálogos
  await name.focus();
  await name.press("p");
  await pause(page);
  check("una letra en un campo no es un atajo", (await page.locator("[data-trap]").count()) === 0, "");
  await page.getByRole("button", { name: "Guardar" }).focus();
  await page.keyboard.press("p");
  await page.waitForSelector("[data-trap]");
  await pause(page);
  check("el diálogo se lleva el foco", await page.evaluate(() => !!document.activeElement.closest("[data-trap]")), "");
  check("y lo de detrás no se puede usar", await page.evaluate(() => document.querySelector(".ui-base").inert), "");
  await shot(page, "comandos");
  await page.keyboard.type("dat");
  await pause(page);
  await page.keyboard.press("Enter");
  await pause(page);
  check("la paleta busca y elige", (await text()).includes("Tabla") && (await page.locator("[data-trap]").count()) === 0, await text());
  check("al cerrar se puede volver a usar todo", !(await page.evaluate(() => document.querySelector(".ui-base").inert)), "");

  // Datos
  const grid = page.getByRole("grid");
  await grid.focus();
  await page.keyboard.press("ArrowDown"); await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await pause(page);
  check("la tabla va con el teclado", (await text()).includes("Abierto: Eva"), await text());
  await page.getByRole("columnheader", { name: "Nombre" }).click();
  await pause(page);
  await page.getByRole("columnheader", { name: "Nombre" }).click();
  await pause(page);
  check("pulsar la cabecera ordena, y otra vez lo invierte", (await grid.locator("tbody tr").first().innerText()).includes("Luis"), await grid.innerText());
  await page.getByText("Vigo").click();
  await pause(page);
  await page.getByText("Vigo").click();
  await pause(page);
  check("un clic elige y otro abre", (await text()).includes("Abierto: Iván"), await text());
  await page.getByRole("treeitem", { name: "core" }).click();
  await pause(page);
  check("el árbol se despliega", (await text()).includes("signal.ts"), "");
  await page.getByRole("listbox").focus();
  for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowDown");
  await pause(page);
  check("la lista baja hasta la elegida", await page.evaluate(() => { const l = document.querySelector("[role=listbox]").getBoundingClientRect(), s = document.querySelector("[role=listbox] [aria-selected=true]").getBoundingClientRect(); return s.bottom <= l.bottom + 1 && s.top >= l.top; }), "");
  await page.keyboard.press("Enter");
  await pause(page);
  check("y la abre", (await text()).includes("abre 6"), await text());
  await shot(page, "datos");

  await page.getByRole("tab", { name: "Datos" }).focus();
  await page.keyboard.press("ArrowRight");
  await pause(page);
  check("las pestañas van con las flechas", (await text()).includes("Disco"), await text());
  check("el progreso tiene su barra", (await page.locator("[role=progressbar] i").first().evaluate((e) => e.getBoundingClientRect().width)) > 50, "");
  await shot(page, "estado");

  // Otra ventana: lo global es de todas, y el foco de cada una
  const other = await open({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
  check("otra ventana ve lo mismo", (await other.innerText("#app")).includes("Disco"), "");
  await other.getByRole("tab", { name: "Controles" }).click();
  await pause(page);
  check("y lo que se cambia en una sale en la otra", (await text()).includes("Campos"), await text());
  check("en el móvil no se sale de lado", await other.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), await other.evaluate(() => document.documentElement.scrollWidth));
  check("y las cajas van una debajo de otra", await other.evaluate(() => { const [a, b] = [...document.querySelectorAll(".card")].map((e) => e.getBoundingClientRect()); return b.top >= a.bottom; }), "");
  await shot(other, "movil");
  await page.getByRole("button", { name: "Cambiar el tema" }).click();
  await pause(page);
  check("el tema cambia en todas", (await other.evaluate(() => getComputedStyle(document.body).backgroundColor)) === "rgb(255, 255, 255)", "");
  await shot(page, "claro");
  await page.getByRole("button", { name: "Cambiar el tema" }).click();

  // Confirmación, y salir
  await page.getByRole("button", { name: "Borrar…" }).click();
  await page.waitForSelector("text=No se puede deshacer");
  await shot(page, "confirmar");
  await page.keyboard.press("Escape");
  await pause(page);
  check("escape cierra el diálogo", (await page.locator("[data-trap]").count()) === 0, "");
  check("y el foco vuelve al botón", (await page.evaluate(() => document.activeElement.textContent)) === "Borrar…", await page.evaluate(() => document.activeElement.outerHTML));
  await page.keyboard.press("q");
  await page.waitForSelector("text=Cerrado");
  await other.getByRole("tab", { name: "Estado" }).click();
  await other.waitForSelector("text=Disco");
  check("salir cierra solo esa ventana", true);

  // Seguridad
  const bare = url.split("?")[0];
  const status = async (path, options) => (await fetch(bare + path, options)).status;
  check("sin clave no entra", (await status("")) === 403, "");
  check("con otra clave tampoco", (await status("?t=0000")) === 403, "");
  check("ni se abre el canal", (await status("events?t=mala")) === 403, "");
  check("ni se mandan avisos", (await status("event", { method: "POST", headers: { "X-Client": "1" }, body: "x" })) === 403, "");
  const key = new URL(url).searchParams.get("t");
  check("ni desde otra web, aunque tenga la clave", (await status("event", { method: "POST", headers: { Origin: "http://malo.example", "X-Token": key, "X-Client": "1" }, body: "x" })) === 403, "");
  const http = require("http");
  const odd = await new Promise((done) => http.get(url, { headers: { Host: "malo.example" } }, (r) => done(r.statusCode)));
  check("ni con otro nombre de servidor", odd === 403, odd);

  await browser.close();
  console.log(failures === 0 ? "TODO BIEN" : failures + " fallos");
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.log("FALLO", e.message.split("\n").slice(0, 8).join("\n")); process.exit(1); });
