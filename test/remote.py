"""examples/remote de extremo a extremo: la entrada con clave, la web y dos terminales conectados.

Antes: cd examples/remote; etsc build server.ts --binary build/server; etsc build client.ts --binary build/client;
       etsc build entry.ts --binary build/entry
Uso: python3 test/remote.py
"""
import base64, fcntl, http.client, os, pty, re, select, socket, struct, subprocess, sys, termios, time

here = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../examples/remote/build")
KEY = "clave-de-prueba-0123456789"
failures = 0

def check(name, ok, detail=""):
    global failures
    print(("ok   " if ok else "FALLO ") + name)
    if not ok: failures += 1; print("  ", detail)

with socket.socket() as s: s.bind(("127.0.0.1", 0)); PORT = s.getsockname()[1]
def launch():
    p = subprocess.Popen([here + "/server", str(PORT), KEY], stdout=subprocess.PIPE, text=True)
    p.first = p.stdout.readline(); return p
server = launch()

def ask(method, path, body=None, **headers):
    c = http.client.HTTPConnection("127.0.0.1", PORT, timeout=10)
    c.request(method, path, body, {k.replace("_", "-"): v for k, v in headers.items()})
    r = c.getresponse(); text = r.read().decode(); c.close()
    return r.status, r.headers, text

# --- La entrada ---
check("la dirección no lleva la clave", KEY not in server.first and "http" in server.first, server.first)
status, _, text = ask("GET", "/"); check("sin entrar, la página de entrada", status == 200 and 'type="password"' in text and "app.js" not in text)
check("sin entrar no hay nada más", ask("GET", "/events?size=80,24")[0] == 403 and ask("POST", "/event", "x")[0] == 403 and ask("GET", "/terminal")[0] == 403)
check("la clave en la dirección no vale", 'type="password"' in ask("GET", "/?t=" + KEY)[2])
check("el navegador dirá de dónde viene el formulario", ask("GET", "/")[1]["Referrer-Policy"] == "same-origin" and ask("POST", "/login", "x", Origin="null")[0] == 403)
status, _, text = ask("POST", "/login", "clave=otra\r\n"); check("una clave mala no entra", status == 403 and "no vale" in text)
status, headers, _ = ask("POST", "/login", "clave=%s\r\n" % KEY); cookie = headers["Set-Cookie"] or ""
check("la buena da una cookie que la página no puede leer", status == 303 and "HttpOnly" in cookie and "SameSite=Lax" in cookie and "Secure" not in cookie and KEY not in cookie, cookie)
check("por HTTPS, solo para HTTPS", "; Secure" in ask("POST", "/login", "clave=%s\r\n" % KEY, X_Forwarded_Proto="https")[1]["Set-Cookie"])
pass_ = cookie.split(";")[0]
check("con ella se entra", "app.js" in ask("GET", "/", Cookie=pass_)[2])
name, value = pass_.split("=", 1); until, sign = value.split(".")
check("no se puede alargar ni inventar", all('type="password"' in ask("GET", "/", Cookie=name + "=" + v)[2] for v in ["%d.%s" % (int(until) + 1, sign), until + ".", "", "9" * 14 + "." + "0" * 64]))
check("desde otra web no", ask("POST", "/event", "x", Cookie=pass_, Origin="http://malo.example")[0] == 403 and ask("GET", "/", Cookie=pass_, Host="malo.example")[0] == 403)
check("quien no ha entrado no manda mucho", ask("POST", "/login", "x" * 5000)[0] == 413)
for _ in range(10): ask("POST", "/login", "clave=mala\r\n", X_Forwarded_For="1.1.1.1, 9.9.9.9")
check("tras diez fallos se espera, aunque acierte", ask("POST", "/login", "clave=%s\r\n" % KEY, X_Forwarded_For="2.2.2.2, 9.9.9.9")[0] == 429)
check("los demás no", ask("POST", "/login", "clave=%s\r\n" % KEY, X_Forwarded_For="8.8.8.8")[0] == 303)

# --- La API ---
bearer = {"Authorization": "Bearer " + KEY}
check("la API pide la clave", ask("GET", "/api/saludo")[0] == 403 and ask("GET", "/api/saludo", Authorization="Bearer mala-mala-mala-mala")[0] == 403)
status, headers, text = ask("POST", "/api/saludo?a=1&nombre=%C3%91u+%26%zz", "cuerpo", **bearer); check("y contesta, con los valores descifrados", status == 200 and text == '{"hola":"Ñu &%zz","cuerpo":6}' and "json" in headers["Content-Type"], text)
check("también con la cookie", ask("GET", "/api/saludo", Cookie=pass_)[0] == 200 and ask("GET", "/api/nada", Cookie=pass_)[0] == 404)
check("espera a lo que tarda", ask("GET", "/api/espera", **bearer)[::2] == (201, "ya"))
c = http.client.HTTPConnection("127.0.0.1", PORT, timeout=5); c.connect(); c.request("GET", "/api/cuenta", headers=bearer); r = c.getresponse(); got = [r.readline().decode().strip() for _ in range(3)]; r.close(); c.close()
time.sleep(0.4); a = ask("GET", "/api/van", **bearer)[2]; time.sleep(0.4); check("lo que va llegando llega, y para al irse", got == ["1", "2", "3"] and a == ask("GET", "/api/van", **bearer)[2], (got, a))

# --- Terminales ---
class Term:
    def __init__(self, columns, rows, key=KEY):
        self.pid, self.fd = pty.fork()
        if self.pid == 0: os.environ["TERM"] = "xterm"; time.sleep(0.2); os.execv(here + "/client", ["client", "http://127.0.0.1:%d/" % PORT, key])
        self.size(columns, rows)
    def size(self, columns, rows):
        self.W, self.H, self.data, self.rows = columns, rows, b"", {}
        fcntl.ioctl(self.fd, termios.TIOCSWINSZ, struct.pack("HHHH", rows, columns, 0, 0))
    def read(self, seconds):
        end = time.time() + seconds
        while time.time() < end:
            if not select.select([self.fd], [], [], 0.05)[0]: continue
            try: self.data += os.read(self.fd, 65536)
            except OSError: return
            for m in re.finditer(rb"\x1b\[2J|\x1b\[(\d+);1H(.*?)(?=\x1b\[\d+;1H|\x1b\[2J|$)", self.data, re.S):
                if m.group(1) is None: self.rows = {}
                else: self.rows[int(m.group(1))] = re.sub(r"\x1b\[[?0-9;]*[A-Za-z]", "", m.group(2).decode(errors="replace"))
    def text(self): return "\n".join(self.rows.get(i, "").rstrip() for i in range(1, self.H + 1))
    def wait(self, needle, seconds=5):
        end = time.time() + seconds
        while time.time() < end:
            self.read(0.1)
            if needle in self.text(): return True
        return False
    def type(self, text): os.write(self.fd, text.encode())
    def ended(self, seconds=3):
        end = time.time() + seconds
        while time.time() < end:
            self.read(0.05)
            if os.waitpid(self.pid, os.WNOHANG)[0]: return True
        return False

a = Term(80, 24); check("un terminal se conecta y pinta", a.wait("hechas") or a.wait("Tareas"), a.text())
b = Term(60, 20); b.wait("areas")
a.type("ñandú\r"); check("lo que hace uno lo ve el otro", a.wait("ñandú") and b.wait("ñandú"), b.text())
b.type("\x1b[200~uno 😀 dos\x1b[201~\r"); check("lo pegado llega entero", b.wait("uno 😀 dos") and a.wait("uno 😀 dos"), b.text())
a.size(100, 30); a.type("largo\r"); check("y sigue al cambiar de tamaño", a.wait("largo"), a.text())
a.type("\x14"); check("graba con el micrófono de su equipo", a.wait("dictado: done 16000 32044") or a.wait("dictado: done 538976288 32044"), a.text())
events = http.client.HTTPConnection("127.0.0.1", PORT, timeout=5); events.connect(); events.request("GET", "/events?size=80,24", headers={"Cookie": pass_}); reply = events.sock and events.getresponse(); page = reply.readline().decode()
check("la web ve lo mismo", "ñandú" in page, page[:300]); events.close()
b.type("\x03"); check("ctrl+c cierra solo ese", b.ended() and server.poll() is None)
a.type("sigue\r"); check("y el otro sigue", a.wait("sigue"), a.text())
server.kill(); server.wait(); check("si se corta, lo dice", a.wait("Reintentando", 5), a.text())
server = launch(); check("y vuelve solo", a.wait("Tareas", 10) or a.wait("hechas", 5), a.text())
check("la cookie vale tras reiniciar", "app.js" in ask("GET", "/", Cookie=pass_)[2])
a.type("\x03"); check("ctrl+c sale", a.ended())
c = Term(80, 24, "clave-que-no-es-la-buena"); c.ended(5); check("con otra clave no conecta", b"no acepta la clave" in c.data, c.data)

# --- El protocolo, a mano ---
def raw(frame):
    s = socket.create_connection(("127.0.0.1", PORT)); s.settimeout(5)
    s.sendall(("GET /terminal?size=80,24 HTTP/1.1\r\nHost: 127.0.0.1:%d\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nAuthorization: Bearer %s\r\n\r\n" % (PORT, KEY)).encode() + frame)
    out = b""
    try:
        while True:
            part = s.recv(65536)
            if not part: break
            out += part
    except socket.timeout: out += b"SIGUE"
    s.close(); return out
out = raw(b"\x82\x01k"); check("sin máscara se corta", b"s3pPLMBiTxaQ9kYGzzhZRbK+xOo=" in out and not out.endswith(b"SIGUE"), out[-80:])
out = raw(b"\x82\xff" + b"\x7f" * 8 + b"abcd"); check("un mensaje enorme se corta", not out.endswith(b"SIGUE"), out[-80:])
quit_ = lambda data: bytes([0x82, 0x80 + len(data)]) + b"abcd" + bytes(c ^ b"abcd"[i % 4] for i, c in enumerate(data))
out = raw(quit_(b"k\x03")); check("ctrl+c llega y el servidor se despide", b"\x82\x01q" in out and not out.endswith(b"SIGUE"), out[-80:])
check("el servidor sigue en pie", server.poll() is None and ask("GET", "/")[0] == 200)

# --- Una entrada para varios ---
INNER, OUTER = PORT, "otra-clave-de-fuera-0123456789"
with socket.socket() as x: x.bind(("127.0.0.1", 0)); PORT = x.getsockname()[1]
entry = subprocess.Popen([here + "/entry", str(PORT), OUTER, str(INNER), KEY], stdout=subprocess.PIPE, text=True); entry.stdout.readline()
check("lo de dentro también pide la clave", 'type="password"' in ask("GET", "/tareas/")[2] and ask("GET", "/tareas/app.js")[0] == 403 and ask("GET", "/tareas/terminal", Authorization="Bearer " + KEY)[0] == 403)
status, headers, _ = ask("POST", "/tareas/login", "clave=%s\r\n" % OUTER); inside = (headers["Set-Cookie"] or "").split(";")[0]
check("se entra desde cualquiera, y se queda en él", status == 303 and headers["Location"] == "./" and "app.js" in ask("GET", "/tareas/", Cookie=inside)[2])
check("sin la barra, la pone", ask("GET", "/tareas", Cookie=inside)[1]["Location"] == "/tareas/")
check("sus ficheros llegan enteros", len(ask("GET", "/tareas/app.js", Cookie=inside)[2]) > 5000)
c = http.client.HTTPConnection("127.0.0.1", PORT, timeout=5); c.connect(); c.request("GET", "/tareas/events?size=80,24", headers={"Cookie": inside}); r = c.getresponse(); first = r.readline().decode()
client = re.search(r'"client":"(\d+)"', first).group(1); ask("POST", "/tareas/event", "size\x1f\x1f1\x1f90,30", Cookie=inside, X_Client=client)
check("los avisos van y vienen", "ñandú" not in first and '"html"' in first and ask("POST", "/tareas/event", "size\x1f\x1f2\x1f90,30", Cookie=inside, X_Client=client)[0] == 200, first[:200]); r.close(); c.close(); time.sleep(0.5)
check("al irse, el de dentro se entera", ask("POST", "/tareas/event", "x", Cookie=inside, X_Client=client)[0] == 410)
status, _, text = ask("GET", "/roto/", Cookie=inside); check("si uno no puede, lo dice sin colar nada", status == 502 and "está &lt;roto&gt;" in text, text)
d = Term(80, 24, OUTER); check("en el terminal, primero el índice", d.wait("Programas"), d.text())
d.type("\r"); check("y se pasa a otro sin salir", d.wait("Nueva tarea"), d.text()); d.type("desde el índice\r"); check("y se usa", d.wait("desde el índice"), d.text()); d.type("\x03"); check("ctrl+c sale del todo", d.ended())
server.kill(); server.wait(); check("con uno caído, lo demás sigue", ask("GET", "/tareas/", Cookie=inside)[0] == 503 and ask("GET", "/", Cookie=inside)[0] == 200)
entry.kill()

server.kill()
print("todo bien" if not failures else "%d fallo(s)" % failures); sys.exit(1 if failures else 0)
