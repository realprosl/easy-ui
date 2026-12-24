# Terminal y web con el mismo código

## Cómo se reparte

```
app.ts            componentes, estado y lógica      importa de easy-ui/ui
styles.tui.ts     estilos del terminal              importa de easy-ui/tui
styles.web.ts     estilos de la web                 importa de easy-ui/html
tui.ts  web.ts    un arranque para cada una
```

Los componentes importan de `estilos`, y al compilar se dice cuál es:

```ts
import { card } from "estilos"
Box({ title: "Permiso", style: card }, Text("¿Ejecutar?"))
```

```sh
etsc build tui.ts --alias estilos ./styles.tui.ts
etsc build web.ts --alias estilos ./styles.web.ts
```

Así el programa de terminal no lleva nada de la web, ni al revés. `examples/gallery`
está hecho de esta forma. Para un programa con las dos a la vez, pon los dos estilos
en la misma lista y llama a `serve` y a `mount`: enseñan lo mismo, cada una con su
foco y su estado local, y las señales y los stores de fuera son comunes.

## Estilos

Lo que significa lo mismo en todas partes son props normales: `title`, `gap`,
`variant`, `bold`, `onPress`. Lo que es solo de una pantalla va en `style`, una lista
de objetos con una función común y, cada uno, sus atributos:

```ts
Box({ title: "Permiso", style: [
    new Tui({ border: "double" }),
    new Web({ className: "tarjeta", shadow: true })
] }, …)
```

| | |
|---|---|
| `Tui` | `color` `bgcolor` `bold` `dim` `italic` `underline` `inverse` `strike` `width` `height`, y en `Box` y `Panel` `border` `borderColor` `paddingX` `paddingY` |
| `Web` | `className` `css` `id` `title` `shadow` `follow` (con scroll, y sigue el final) |

Cada renderizador aplica los suyos y se salta los demás; si hay varios, gana el
último. `new Tui({ className: … })` no compila. El CSS de las clases va en
`serve(App, { css: "…" })`.

Para lo poco que tenga que ser distinto del todo, `surface()` dice para cuál se está
pintando (`"tui"` o `"web"`): `surface() == "web" ? Button(…) : Text("[y] sí")`.

Para otra pantalla basta una clase que cumpla `Style`, sin tocar la librería:

```ts
class Printer {
    paper: string
    constructor(paper: string) { this.paper = paper }
    surface(): string { return "papel" }
    apply(look: rc<Look>): void { look.set("paper", this.paper) }
}
```

y su renderizador, que es una clase que cumple `Renderer` (`lib/core/renderer.ts`).

## Anchos

| | Terminal | Web |
|---|---|---|
| `width: 40` | 40 columnas | `40ch` |
| `width: FILL` | el sitio que haya | `100%`, o su parte de la fila |
| `width: percent(50)` | la mitad de ese sitio | `50%` |
| sin `width` | depende del componente | igual |

Sin `width`, `Column` y `Box` miden lo que su contenido, y ocupan el sitio si lo
ocupa algo de dentro. `TextInput`, `List`, `Table`, `Divider`, `ProgressBar`,
`Paragraph`, `Tabs`, `Header` y los demás que antes lo exigían ocupan el que haya. En
un `Row`, los que ocupan sitio se reparten lo que dejan los otros.

`Text(largo, { wrap: true })` se ajusta conservando los espacios (código);
`Paragraph({}, largo)`, por palabras.

## La web

`serve(App, opciones)` devuelve la dirección. El programa sigue en su equipo: la
página solo enseña lo que le manda y avisa de lo que se pulsa.

| Opción | |
|---|---|
| `port` (8080) `host` ("127.0.0.1") | Dónde escucha. |
| `title` `lang` `css` | De la página. |
| `token` | La clave de la dirección. Sin decirla se inventa una; `""` la quita. |
| `hosts` | Otros nombres con los que se llega, p. ej. `"equipo.local:8080"`. |
| `login` | La clave se escribe en una página de entrada en vez de ir en la dirección. Pide un `token` de 16 letras o más. |
| `terminal` | El componente que ven los terminales de otros equipos. Sin él no se admiten. |
| `api` | Contesta a otros programas bajo `/api/` (abajo). |
| `forward` | Qué otro programa de este equipo atiende una ruta (abajo). |

- Cada ventana tiene su estado local y su foco. Al cerrarla se ejecutan sus
  `useUnmount`; si se corta la conexión se vuelve a conectar sola y empieza de nuevo.
- `useKey` y `useFocus` funcionan igual. Una letra escrita en un campo no es un atajo.
  Las teclas que se queda el navegador (ctrl+w, ctrl+t) no llegan.
- `exit()` cierra la ventana de quien lo pulsa, no el programa.
- En las listas y tablas, un clic elige y otro sobre la elegida la abre. Con más de 400
  filas se mandan las de alrededor de la elegida.
- Lo que se dibuja a mano con `host` sale como texto, y si tiene hijos, apilados. Mejor
  componer, o tener ese componente en un fichero para cada pantalla, como los estilos.
- Los archivos que se pegan, se sueltan sobre la página o se eligen con
  `FilePicker({ accept? }, …)` suben a una carpeta temporal de este equipo y llegan a
  `useFiles((files) => …)`, cada uno con `name`, `path` y `size`. Hasta 10 a la vez y 25 MB
  cada uno. En el terminal `FilePicker` no se ve: lo soltado se pega como una ruta.
- `Pressable(fn, vista)` hace que se pueda pulsar algo que no es un botón. En el
  terminal no cambia nada.
- `renderHtml(App)` devuelve el HTML sin servidor, para probar o guardar una página.

### Seguridad

Quien abre la página **maneja el programa**, con los permisos de quien lo lanzó. Por
eso escucha solo en este equipo, pide una clave y rechaza lo que venga de otra web o
con otro nombre de servidor. Los textos se escapan siempre, y la página no puede cargar
ni ejecutar nada de fuera.

Con `login: true` quien acierta la clave recibe una cookie firmada con ella: dura 30 días,
sigue valiendo si se reinicia el programa y cambiar el `token` echa a todos. Diez fallos en diez
minutos desde una dirección la dejan esperando (detrás de un proxy, la que él apunta en
`X-Forwarded-For`).

No lleva cifrado. Para tenerlo en internet se deja en `127.0.0.1`, se pone delante un proxy con
HTTPS y se dice en `hosts` el nombre con el que se llega. El proxy tiene que conservar `Host`,
dejar pasar WebSocket y no guardar las respuestas para mandarlas juntas (Caddy ya lo hace así).
Para uno mismo basta un túnel:

```sh
ssh -L 8080:127.0.0.1:8080 equipo
```

Con `host: "0.0.0.0"` lo ve toda la red, y la clave viaja sin cifrar.

## Un terminal en otro equipo

`easy-ui/remote` enseña en este terminal un programa que corre en otro sitio:

```ts
serve(App, { token: clave, login: true, terminal: App })        // en el servidor
const problem = await attach("https://mi.servidor", clave, () => {})   // en el otro equipo
```

- Los componentes corren en el servidor, con el renderizador de terminal: cada terminal es
  una pantalla más, con su tamaño, su foco y su estado local, y las señales de fuera son
  comunes a todas, también a las del navegador. Por la red solo van las líneas que cambian.
- ctrl+c y `exit()` cierran ese terminal y ejecutan sus `useUnmount`; el programa sigue.
- Si se corta la conexión se vuelve a conectar solo. `attach` devuelve el motivo si no ha
  llegado a conectar; el tercer argumento se llama cada vez que conecta.
- `examples/remote` lleva los dos programas, y `test/remote.py` los prueba.

## Varios programas detrás de una entrada

Con `forward`, un servidor pide la clave una vez y reparte lo demás entre otros programas del
mismo equipo que también usan `serve`:

```ts
function find(path: string): Forward | undefined {
    if (path != "/tareas" && !path.startsWith("/tareas/")) { return undefined }   // es de este
    return { port: 8081, token: claveDeDentro, base: "/tareas", problem: "" }
}
serve(Index, { token: clave, login: true, terminal: Index, forward: find })
```

- El de dentro escucha en `127.0.0.1` con su propia clave, que no sale de aquí; ni él ve la
  cookie de fuera.
- `port: 0` es que aún no escucha: se espera con una página que se recarga sola. Si no puede,
  el motivo va en `problem`.
- `go("/tareas/")` lleva la pantalla a otra ruta: el navegador la carga y un terminal remoto se
  conecta allí. En un terminal de este equipo no hace nada.
- `examples/remote/entry.ts` es un ejemplo entero.

## Una API para otros programas

`api` contesta a lo que se pide bajo `/api/`, con la misma clave: `Authorization: Bearer <clave>`.

```ts
function api(request: ApiRequest): ApiReply {
    if (request.path != "/api/saludo") { return { status: 404, body: "{}" } }
    return { status: 200, body: "{\"hola\":\"" + jsonEscape(param(request.query, "nombre")) + "\"}" }
}
serve(App, { token: clave, login: true, api: api })
```

- Corre en el mismo hilo que la interfaz: no puede tardar. Lo que aún no está se devuelve con `next` y el cuerpo
  vacío, y se le vuelve a preguntar con ese `next` cada 50 ms. Si el cuerpo trae algo se va mandando,
  así que también vale para lo que llega a trozos. Se deja de preguntar cuando se va quien lo pidió.
- `param(query, nombre)` da un valor de la dirección ya descifrado.
- Con `forward`, la de cada programa queda bajo su ruta, y si está arrancando se le espera hasta 20 segundos.

## Lo del equipo de quien mira

El programa puede correr en otro sitio que la persona. Con un navegador o un terminal remoto:

- `listen("start")` graba con **su** micrófono; termina solo al callar, o con `listen("stop")`, y `listen("cancel")` lo deja.
  Lo que pasa llega a `useAudio((event) => …)`: `listening`, `level` (0 a 8), `done` con un WAV de 16 kHz en
  `event.path`, que borra quien lo recibe, o `error` con el motivo. Hasta 115 segundos. El navegador pide permiso, y
  solo lo hace con https o en `localhost`.
- `openUrl("https://…")` abre una página en **su** navegador; en la web, con un enlace que hay que pulsar.
- En el terminal del propio equipo las dos devuelven false: ahí lo hace el programa. `listen("")` solo lo pregunta.
- Para que un terminal remoto grabe, su programa da con qué: `useRecorder((action) => …)`, que contesta con
  `sendAudio(tipo, texto o WAV)`.

`test/browser/dictado.cjs` lo prueba en un navegador con un micrófono de mentira.
