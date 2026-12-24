// El dictado en un navegador de verdad, con un micrófono de mentira que oye un tono y luego silencio.
// Con examples/remote/build/server en marcha:  node test/browser/dictado.cjs <dirección> <clave>   (Playwright)
const fs = require("fs"), os = require("os"), path = require("path");
const { chromium } = require("playwright");
const [url, key] = process.argv.slice(2);
function wav(seconds, tone) {
  const rate = 48000, n = rate * seconds, b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(i < rate * tone ? Math.round(12000 * Math.sin(i / rate * 2 * Math.PI * (300 + 200 * Math.sin(i / 9000)))) : 0, 44 + i * 2);
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "dictado-")), "voz.wav"); fs.writeFileSync(file, b); return file;
}
let failures = 0;
const check = (name, ok, detail) => { console.log((ok ? "ok   " : "FALLO ") + name + (ok ? "" : ": " + detail)); if (!ok) failures++; };
async function open(args, permissions) {
  const browser = await chromium.launch({ channel: "chromium", args: ["--use-fake-device-for-media-stream", ...args] });
  const context = await browser.newContext({ permissions }); const page = await context.newPage();
  await page.goto(url); await page.fill("#clave", key); await page.click("button"); await page.waitForSelector("text=dictado:");
  const says = async (pattern, ms = 12000) => { const end = Date.now() + ms; let text = ""; while (Date.now() < end) { text = await page.textContent("body"); if (pattern.test(text)) return [true, text]; await page.waitForTimeout(50); } return [false, text.slice(-200)]; };
  return { browser, page, says };
}
(async () => {
  let t = await open([`--use-file-for-fake-audio-capture=${wav(20, 1.5)}%noloop`], ["microphone"]);
  await t.page.keyboard.press("Control+t"); check("empieza a escuchar", ...(await t.says(/dictado: listening/)));
  let r = await t.says(/dictado: done 16000 (\d+)/); const size = Number((r[1].match(/done 16000 (\d+)/) || [])[1]);
  check("termina solo al callar y llega un WAV de 16 kHz", r[0] && size > 44 + 32000 * 2 && size < 44 + 32000 * 6, r[1] + size);
  await t.browser.close();
  t = await open([`--use-file-for-fake-audio-capture=${wav(20, 20)}%noloop`], ["microphone"]);
  await t.page.keyboard.press("Control+t"); await t.says(/dictado: listening/); await t.page.waitForTimeout(700); await t.page.keyboard.press("Control+g"); check("o cuando se pide", ...(await t.says(/dictado: done 16000/)));
  await t.page.keyboard.press("Control+t"); await t.says(/dictado: listening/); await t.page.keyboard.press("Control+k"); await t.page.waitForTimeout(1500); check("cancelado no llega nada", ...(await t.says(/dictado: cancelado/, 100)));
  await t.browser.close();
  t = await open([`--use-file-for-fake-audio-capture=${wav(20, 0)}%noloop`], ["microphone"]);
  await t.page.keyboard.press("Control+t"); check("si no se dice nada, lo cuenta", ...(await t.says(/dictado: error no te he oído/, 15000)));
  await t.browser.close();
  t = await open([], []);
  await t.page.keyboard.press("Control+t"); check("sin permiso, también", ...(await t.says(/dictado: error no hay permiso/)));
  await t.browser.close();
  console.log(failures ? failures + " fallo(s)" : "todo bien"); process.exit(failures ? 1 : 0);
})().catch((e) => { console.log("FALLO", e.message); process.exit(1); });
