# Tutorial de easy-ui

1. [Componentes](#1-componentes)
2. [Estado: señales](#2-estado-señales)
3. [Listas y partes que aparecen](#3-listas-y-partes-que-aparecen)
4. [Estado global: stores](#4-estado-global-stores)
5. [Teclado y foco](#5-teclado-y-foco)
6. [Diálogos, avisos y capas](#6-diálogos-avisos-y-capas)
7. [Otros hooks](#7-otros-hooks)
8. [Referencia de componentes](#8-referencia-de-componentes)
9. [Temas y colores](#9-temas-y-colores)
10. [Componentes propios de bajo nivel](#10-componentes-propios-de-bajo-nivel)
11. [Probar sin terminal](#11-probar-sin-terminal)
12. [Cómo funciona por dentro](#12-cómo-funciona-por-dentro)
13. [Particularidades del dialecto](#13-particularidades-del-dialecto)

Los ejemplos son del terminal. En la web es igual cambiando `mount` por `serve`; lo que
tiene de suyo cada pantalla está en [`PANTALLAS.md`](PANTALLAS.md).

## 1. Componentes

Un componente es una función que devuelve una `View`. Se compone anidando: las
props primero, los hijos después.

```ts
import { View, Box, Column, Row, Text, Button, mount } from "easy-ui/tui"

function Saludo(nombre: string): View {
    return Text(`Hola, ${nombre}`, { bold: true })
}

function App(): View {
    return Box({ title: "Demo" },
        Column({ gap: 1 },
            Saludo("Ana"),
            Row({}, Button({}, Text("Aceptar")), Button({}, Text("Cancelar")))))
}

mount(App)
```

Los hijos son vistas de cualquier tipo: un botón puede llevar un `Row` con un
icono y un texto. Los textos sin color usan el de su contenedor, así que el de un
botón cambia solo cuando el botón recibe el foco.

`mount` ocupa la pantalla entera; `exit()` la restaura y termina. ctrl+c sale siempre.

## 2. Estado: señales

Una señal es un valor que sabe quién lo lee.

```ts
function Contador(): View {
    const [n, setN] = useState(0)          // al estilo React
    return Button({ onPress: () => { setN(n + 1) } }, Text(`${n}`))
}

function Contador2(): View {
    const n = useSignal(0)                 // la señal directamente
    return Button({ onPress: () => { n.set(n.peek() + 1) } },
        Text(() => `${n.get()}`))
}
```

En el primero se repite `Contador` con cada pulsación. En el segundo solo el
texto: quien lee la señal es la función que recibe `Text`.

| | |
|---|---|
| `s.get()` | El valor. Suscribe a quien lo lee. |
| `s.peek()` | El valor, sin suscribir. Para usarlo en un `onPress`. |
| `s.set(v)`, `s.update(f)` | Lo cambia y avisa. |
| `s.subscribe(f)` | `f(v)` en cada cambio; devuelve cómo darse de baja. |

Valen para cualquier tipo. Escribir el mismo número, texto o booleano no avisa a
nadie; un array u objeto cuenta siempre como cambio. Cambia un array creando otro
(`s.set([...s.peek(), nuevo])`): modificar el que devuelve `get()` no avisa.

`signal(v)` crea una señal fuera de un componente. `computed(fn)` deriva un valor
de otras y solo avisa si el resultado cambia. `effect(fn)` ejecuta algo cada vez
que cambia lo que leyó, y devuelve cómo pararlo.

```ts
const precio = signal(10)
const unidades = signal(2)
const total = computed<number>(() => precio.get() * unidades.get())
```

Los controles se enlazan a una señal con `bind`, y entonces escribir en un campo
solo repite ese campo:

```ts
const nombre = useSignal("")
TextInput({ bind: nombre, width: 30 })
```

## 3. Listas y partes que aparecen

`component(key, fn)` da a una parte su propio estado y hace que se repita sola.
Sin key se identifica por su posición. Se puede poner en dos sitios.

**Dentro de la definición**, lo normal en un componente con estado. Se escribe una
vez y quien lo usa solo escribe `Producto(p)`:

```ts
function Producto(nombre: string): View {
    return component(nombre, () => {
        const [cantidad, setCantidad] = useState(1)
        return Row({ gap: 2 },
            Button({ onPress: () => { setCantidad(cantidad + 1) } }, Text("+1")),
            Text(`${nombre} x${cantidad}`))
    })
}

function Lista(): View {
    return Column({}, ...compra.get().map((p: string): View => Producto(p)))
}
```

**Al usarlo**, para que se repita sola una parte que no tiene estado, o para
elegir la key desde fuera:

```ts
Column({},
    component(Resumen),                       // sin argumentos, la función tal cual
    component("ana", () => Ficha("ana")))
```

Hace falta porque `Producto("Pan")` es una llamada normal: sin `component`, sus
hooks se guardarían en el componente que lo llama, por orden, y al quitar una fila
las siguientes heredarían su estado. `mount` ya envuelve la raíz.

- El estado y el foco siguen a la key aunque cambie el orden. Usa un id, no la posición.
- Lo que deja de mostrarse se desmonta y pierde su estado.
- `keepAlive(key, fn)` lo conserva mientras viva su padre: pestañas ocultas.
- Los de la librería (`Button`, `Table`…) ya lo llevan dentro: no hay que envolverlos.

No llames a hooks dentro de un `if` ni de un bucle: usa un `component`.

## 4. Estado global: stores

Una señal con nombre, a nivel de fichero. Cualquier componente la usa sin props.

```ts
export interface Estado { usuario: string; visitas: number }
const inicial: Estado = { usuario: "ana", visitas: 0 }
export const app = createStore<Estado>(inicial)

export function visitar(): void {
    app.update((s: Estado): Estado => ({ usuario: s.usuario, visitas: s.visitas + 1 }))
}

function Visitas(): View {
    const n = useStore(app, (s: Estado): number => s.visitas)
    return Text(`${n} visitas`)
}
```

`app.get()` en un componente lo repite con cualquier cambio del store.
`useStore(app, elegir)` solo cuando cambia lo elegido. También tiene `peek`,
`set`, `reset` y `subscribe`.

## 5. Teclado y foco

Los controles entran en el foco en el orden en que se ven. Una tecla va a:

1. tab y shift+tab: mueven el foco.
2. El control con foco, si la usa. Por eso `q` se escribe en un `TextInput`.
3. Los atajos de `useKey("ctrl+s", fn)`, los de fuera antes que los de dentro.
4. Las flechas mueven el foco.

Lo que se pega llega entero, no tecla a tecla: un `TextInput` lo mete en una línea,
y un componente puede quedárselo antes con `usePaste`:

```ts
usePaste((texto: string): boolean => {
    if (!texto.includes("\n")) { return false }   // que lo reciba el campo
    lineas.set([...lineas.peek(), ...texto.split("\n")])
    return true
})
```

`resetFocus()` lo lleva al primero. Nombres de tecla: un carácter, `enter`,
`escape`, `space`, `backspace`, `delete`, `up`, `down`, `left`, `right`, `home`,
`end`, `pageup`, `pagedown`, `insert`, `f1`…`f12`, con `ctrl+`, `alt+` o `shift+`
delante.

## 6. Diálogos, avisos y capas

`Layers(base, ...encima)` pinta vistas sobre otra.

```ts
function App(): View {
    const abierto = useSignal(false)
    useKey("d", () => { abierto.set(true) })
    return Layers(
        Screen(Text("d: borrar")),
        abierto.get()
            ? ConfirmDialog({
                title: "Borrar", message: "No se puede deshacer.",
                onConfirm: () => { borrar(); abierto.set(false) },
                onCancel: () => { abierto.set(false) } })
            : Empty(),
        Toasts({}))
}
```

`Modal` (y los que se hacen con él: `ConfirmDialog`, `CommandPalette`) atenúa el
fondo y se queda con el foco y los atajos. Al cerrarse, el foco vuelve a donde
estaba. `toast("Guardado", "success")` muestra un aviso en `Toasts` desde
cualquier sitio.

## 7. Otros hooks

| Hook | |
|---|---|
| `useComputed(fn)` | Valor derivado de señales; solo repite el componente si cambia. |
| `useEffect(fn, deps)` | Tras pintar, al montar y cuando cambia `deps: string[]`. |
| `useUnmount(fn)` | Al desmontarse o salir. |
| `useRef(new X())` | Objeto que se conserva; cambiarlo no repinta. |
| `useTerminalSize()` | `[columnas, filas]`; se repite si cambian. |
| `useAnimation()` | La hora; el componente se repite ~12 veces por segundo. |
| `useContext(nombre, porDefecto)` | El texto del `provide(nombre, valor, fn)` más cercano. |
| `useFocus(fn)` | Hace enfocable el componente; devuelve si tiene el foco. |

## 8. Referencia de componentes

`?` = opcional. `…hijos` son vistas. Sin `width`, los que lo aceptan ocupan el sitio que
haya, salvo `Column`, `Box` y `Button`, que miden lo que su contenido. Casi todos aceptan
además `style`.

**Texto**

| | |
|---|---|
| `Text(texto \| () => texto, estilo?)` | `color` `bgcolor` `bold` `dim` `italic` `underline` `inverse` `strike` `wrap` |
| `Heading(texto)` `Muted(texto)` `Kbd(tecla)` | |
| `Paragraph({ width?, align?, color?, bold?, italic? }, texto)` | Ajusta las líneas. |
| `Lines(string[])` | Líneas ya hechas, con o sin ANSI. |
| `Empty()` | Nada; los contenedores no le dejan hueco. |

**Contenedores**

| | |
|---|---|
| `Column({ gap?, align?, width? }, …hijos)` | |
| `Row({ gap? = 1, valign? }, …hijos)` | |
| `Box({ title?, footer?, width?, height?, gap?, align?, paddingX? = 1, paddingY?, border?, borderColor?, focused?, bg?, titleAlign?, footerAlign? }, …hijos)` | `border`: `rounded` `single` `double` `heavy` `ascii` `none` |
| `Panel(…)` | `Box` con fondo. |
| `Fit({ width?, height?, align?, valign? }, …hijos)` | Tamaño exacto. |
| `Center({ width?, height? }, …hijos)` | Por defecto, en la pantalla. |
| `Screen(…hijos)` | Ocupa la pantalla. |
| `Spread({ width? }, izquierda, derecha)` | |
| `Surface(fondo, …hijos)` | |
| `Layers(base, …encima)` | |
| `Pressable(fn, vista)` | Se puede pulsar en la web. |
| `Divider({ width?, label?, align?, char?, color? })` `VDivider({ height, color? })` | |

`split(total, [1, 2])` reparte un ancho por pesos.

**Controles.** El valor va en la prop indicada con `onChange`, o en `bind`.

| | |
|---|---|
| `Button({ onPress?, variant?, width?, disabled?, ghost? }, …hijos)` | |
| `Checkbox({ checked?, bind?, onChange? }, …etiqueta)` | |
| `Switch({ on?, bind?, onChange? }, …etiqueta)` | |
| `Slider({ label, width?, value?, bind?, onChange?, min?, max?, step? })` | |
| `RadioGroup({ options, selected?, bind?, onChange? })` | |
| `Select({ label, options, width?, selected?, bind?, onChange?, maxVisible? })` | |
| `TextInput({ width?, value?, bind?, onChange?, onSubmit?, placeholder?, label?, mask?, maxLength? })` | Con `label`, en una caja. ctrl+a/e/u/k/w. Lo pegado entra en una línea. |
| `Tabs({ labels, active, width?, onChange? })` | Sin `onChange` solo se dibuja. |
| `FilePicker({ multiple?, accept? }, …hijos)` | Solo en la web; los archivos llegan a `useFiles`. |

**Datos.** Selección, scroll y orden los llevan ellos.

| | |
|---|---|
| `List({ items, width?, height, details?, checked?, onToggle?, onSelect?, onActivate? })` | |
| `Table({ columns, rows, width?, height, onActivate?, onHighlight? })` | `s` y `S` ordenan. |
| `Tree({ nodes, width?, height, onActivate? })` | `nodes`: `{ label, depth, expanded? }` en orden. |
| `LogView({ lines, width?, height })` | Sigue el final si no te mueves. |
| `KeyValue({ pairs, width?, keyWidth? })` | |
| `BarChart({ items, width? })` `ColumnChart({ values, height, color?, gap? })` `Sparkline({ values, width?, color? })` | |

**Estado y marco**

| | |
|---|---|
| `ProgressBar({ value, width?, variant?, color?, showPercent? })` | `value` de 0 a 1. |
| `Meter({ value, segments?, variant? })` `Gauge({ label, value, width?, warnAt?, dangerAt? })` | |
| `Spinner({ label?, kind?, variant?, intervalMs? })` | `dots` `line` `arc` `bounce` `pulse` `moon` |
| `Badge({ variant? }, …hijos)` `Tag(…)` `Pill(…)` `Avatar({ name, variant? })` | |
| `KeyHints({ hints, width? })` `Dots({ count, active })` `Scrollbar({ total, visible, offset })` | |
| `Header({ title, width? }, …derecha)` `StatusBar({ width?, right? }, …izquierda)` `Breadcrumb({ items, width? })` | |

**Diálogos**

| | |
|---|---|
| `Modal({ title?, footer?, width?, variant?, border?, onClose?, anchor? }, …hijos)` | `anchor: "top"` lo pone arriba. |
| `ConfirmDialog({ title, message, onConfirm, onCancel, confirmLabel?, cancelLabel?, width?, variant? })` | |
| `CommandPalette({ commands, onChoose, onClose, hints?, width?, maxVisible?, placeholder? })` | |
| `Alert({ width?, variant?, title? }, mensaje)` | |
| `Toasts({ width? })` + `toast(mensaje, variante?, ms?)` | |

`variant`: `primary` `success` `warning` `danger` `info` `neutral`.

## 9. Temas y colores

Los componentes piden colores por su papel: `theme().primary`, `.muted`,
`.danger`, `.surface`… `setTheme(lightTheme)` cambia el tema y repinta todo; un
tema propio es un objeto `Theme`. `Color` y `BgColor` tienen la paleta completa.

## 10. Componentes propios de bajo nivel

Casi todo sale de componer. Para teclado propio, `useFocus`:

```ts
function Estrella(): View {
    const puesta = useSignal(false)
    const foco = useFocus((k: Key): boolean => {
        if (k.name != "space") { return false }   // no es para mí
        puesta.set(!puesta.peek())
        return true
    })
    return Text((foco ? "› " : "  ") + (puesta.get() ? "★" : "☆"))
}
```

Para dibujar a mano, `Lines(string[])`; mide con `visibleWidth`, porque `.length`
cuenta bytes. Si hay que colocar hijos, `host(hijos, pintar)`: `pintar(self)` lee
los hijos ya pintados con `painted(self.children[i])` (`.lines`, `.width`) y deja
el resultado en `self.lines` y `self.width`. Todas las líneas deben medir `width`.
`lib/tui/layout.ts` está hecho así. Es solo para el terminal.

## 11. Probar sin terminal

```ts
render(App)                      // monta en memoria y devuelve las líneas
sendInput("hola\r")              // teclas, como llegan de stdin
senal.set(3); flush()            // cambios hechos desde fuera
stripAnsi(linea)
```

`render` sirve también para imprimir una vista suelta (`examples/hello`).

## 12. Cómo funciona por dentro

1. Cada `component` es una **instancia**: estado, vista y las señales que leyó.
2. Cambiar una señal marca esas instancias. Antes de pintar se repiten las
   marcadas, de arriba abajo, una vez aunque hubiera varios cambios.
3. El resultado sustituye su trozo del **árbol de vistas**. Esa vista y sus
   antepasados quedan marcados; el resto conserva sus líneas.
4. `paint` rehace las marcadas. Las líneas de una vista miden todas lo mismo, así
   que los contenedores colocan sin volver a medir.
5. `draw` manda al terminal las líneas que no son las de antes.
6. Después corren los efectos.

En la web los tres primeros pasos son iguales. Después, `lib/html/` escribe el HTML de
las instancias que se han repetido y lo manda si ha cambiado.

| Fichero de `lib/core/` | |
|---|---|
| `signal.ts` | Señales, `computed` y `effect`. |
| `store.ts` | Stores. |
| `view.ts` | Árbol de vistas. |
| `component.ts` | Instancias, pantallas abiertas, hooks, foco y teclado. |
| `engine.ts` | El bucle que lo pone todo al día. |
| `renderer.ts` | Lo que tiene que saber hacer un renderizador. |
| `call.ts` | Llamadas a closures guardadas. |

Para ir rápido: pon el estado en el componente más pequeño que lo use, usa `bind`
y `Text(() => …)` para lo que cambia a menudo, y elige con `useStore`.

## 13. Particularidades del dialecto

- **Una closure guardada no puede modificar una variable local** (`E4210`). Usa una señal.
- **Cuidado con los métodos que llaman a otros de `this`.** Si una clase tuya hace
  `this.x.metodo()`, etsc cree que se modifica, y una closure que use ese objeto
  lo captura por referencia. Guarda el objeto en un `rc<T>` de módulo o llama a
  una función libre. `Store` está escrito así por eso.
- **`for…of` sobre un array de módulo** con llamadas a componentes dentro da
  `E4104`. Usa `map` o un índice.
- **Arrays de objetos**: declara antes, con su tipo, los `TableColumn[]`,
  `TreeNode[]` y `BarItem[]`.
- Tras comprobar `x !== undefined`, otro `if` o un bucle pueden perder el
  estrechamiento. Pásalo a una función que reciba el tipo ya estrechado.
- `const` es profundo: declara con `let` lo que vayas a modificar.
- Los identificadores son ASCII y `.length` cuenta bytes.
