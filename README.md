# easy-ui

Interfaces para el dialecto [Estatic](https://github.com/realprosl/estatic_ts), con
componentes y señales. El mismo código se ve en el terminal o en el navegador: los
componentes y el estado son comunes, y al arrancar se elige el renderizador. Hecho
con cariño ✨

```ts
import { View, useSignal, Box, Row, Text, Button } from "easy-ui/ui"

export function Counter(): View {
    const count = useSignal(0)
    return Box({ title: "Contador", gap: 1, align: "center" },
        Text(() => `${count.get()}`, { bold: true }),
        Row({ gap: 2 },
            Button({ onPress: () => { count.set(count.peek() - 1) } }, Text("Menos")),
            Button({ onPress: () => { count.set(count.peek() + 1) } }, Text("Más"))))
}
```

```ts
import { mount } from "easy-ui/tui"        // en el terminal
mount(Counter)
```

```ts
import { serve } from "easy-ui/html"       // en el navegador
const url = serve(Counter, { title: "Contador" })
if (url.isOk()) { print("Abre " + url.value()) } else { printError(url.error()) }
```

Las props van primero y los hijos después. Hay cuatro entradas:

| | |
|---|---|
| `easy-ui/ui` | Componentes, señales, stores y hooks. Es lo único que importan los componentes. |
| `easy-ui/tui` | Lo mismo más el terminal: `mount`, `render`, `Tui`. Es la antigua `easy-tui/tui`. |
| `easy-ui/html` | Lo mismo más la web: `serve`, `renderHtml`, `Web`. |
| `easy-ui/remote` | `attach`: usar desde este terminal un programa servido en otro equipo. |

Lo que cada pantalla tiene de suyo (bordes de caracteres, clases de CSS), cómo se
reparten los anchos y la seguridad del servidor: [`docs/PANTALLAS.md`](docs/PANTALLAS.md).

## Instalar

```sh
etsc install https://github.com/realprosl/easy-ui          # la última versión vX.Y.Z
etsc install https://github.com/realprosl/easy-ui X.Y.Z
```

Sin dependencias nativas: solo el runtime de Estatic. Antes se llamaba easy-tui; las
versiones hasta la 0.8.0 siguen como estaban, y para pasar a esta,
[`docs/MIGRAR.md`](docs/MIGRAR.md).

## Cómo se actualiza

- `useState`, `useSignal` y los stores son señales: leerlas suscribe al
  componente que las lee, y al cambiar solo se repite ese.
- `Text(() => …)` se suscribe él solo: ni siquiera se repite su componente.
- En el terminal cada vista guarda lo que pintó. Se rehacen la que cambia y sus
  contenedores, y se escriben solo las líneas distintas.
- En la web se manda el HTML de los componentes que cambian, y la página toca solo lo
  que es distinto.

Coste por tecla en el terminal, con la pantalla llena (tabla de 200 filas, lista y 10
contadores), con `--release`, en la misma máquina:

| | 0.5.0 | ahora |
|---|---|---|
| Teclear en un campo | 1240 µs | 60 µs |
| Pulsar un botón | 1070 µs | 80 µs |
| Mover la selección de una tabla | 1220 µs | 120 µs (250 con scroll) |

Se repite con `bench/`.

## Componentes

| | |
|---|---|
| Texto | `Text` `Heading` `Muted` `Paragraph` `Lines` `Empty` |
| Contenedores | `Column` `Row` `Box` `Panel` `Fit` `Center` `Screen` `Spread` `Surface` `Layers` `Pressable` `Divider` `VDivider` |
| Controles | `FilePicker` `Button` `Checkbox` `Switch` `Slider` `RadioGroup` `Select` `TextInput` `Tabs` |
| Datos | `List` `Table` `Tree` `LogView` `KeyValue` `BarChart` `ColumnChart` `Sparkline` |
| Estado | `ProgressBar` `Meter` `Gauge` `Spinner` `Badge` `Tag` `Pill` `Avatar` `Kbd` `KeyHints` `Dots` `Scrollbar` |
| Marco | `Header` `StatusBar` `Breadcrumb` |
| Diálogos | `Modal` `ConfirmDialog` `CommandPalette` `Alert` `Toasts` |

Props, hooks, stores y cómo hacer componentes propios: [`docs/TUTORIAL.md`](docs/TUTORIAL.md).
Para pasar desde easy-tui: [`docs/MIGRAR.md`](docs/MIGRAR.md).

## Ejemplos y pruebas

```sh
cd examples/counter      # o examples/hello, test, bench
etsc build main.ts --config estatic.config.json --release
./build/counter
```

`examples/todo` tiene dos arranques, `main.ts` (terminal) y `web.ts`. En
`examples/gallery` están todos los componentes, y los estilos se eligen al compilar:

```sh
cd examples/gallery
etsc build tui.ts --config estatic.tui.json --release && ./build/tui
etsc build web.ts --config estatic.web.json --release && ./build/web
```

`test/` prueba el motor, los componentes en el terminal y el HTML. Con la galería
abierta, `test/browser/gallery.cjs` la maneja en un navegador (Node y Playwright).

Compila con `--release` las aplicaciones interactivas: a `-O0` todo va mucho más lento.

Desde cero, casi todo el tiempo es de g++ con el C++ generado. Con `--release --tree` solo
compila lo que el programa usa: en `examples/todo`, menos de un tercio de CPU y un binario
más pequeño. Sin `--tree`, en cambio, al cambiar un fichero se rehace solo lo necesario.

## Estructura

```
ui.ts  tui.ts  html.ts   entradas públicas
lib/core/         motor: señales, stores, árbol de vistas, componentes y hooks, y la
                  interfaz Renderer, que es lo que distingue una pantalla de otra
lib/components/   los componentes
lib/tui/          renderizador de terminal
lib/html/         renderizador web, la página y su servidor
lib/              props, estilos, colores, teclado, tema y ansi
examples/  test/  bench/
types/            declaraciones del dialecto para el editor (etsc update-types .)
```

## Publicar una versión

Cada PR fusionada en `main` publica sola una versión nueva
(`.github/workflows/auto-version.yml`): etiqueta anotada `vX.(Y+1).0` sobre el
commit de fusión, igual que en estatic_ts.
