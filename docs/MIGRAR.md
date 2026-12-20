# De easy-tui 0.8 a easy-ui

El repositorio se llama ahora easy-ui. Las versiones de antes no cambian: un proyecto
con `easy-tui` en su `estatic.config.json` sigue igual hasta que lo actualices.

| Antes | Ahora |
|---|---|
| `from "easy-tui/tui"` | `from "easy-ui/tui"`, o `"easy-ui/ui"` en los componentes |
| `useTerminalSize()` | igual; en `easy-ui/ui` se llama `useScreenSize()` |
| `easy-tui/lib/core/screen`, `app` | `easy-ui/lib/tui/screen`, `app` |
| `easy-tui/lib/components/layout`… | `easy-ui/lib/tui/layout`…, si usabas lo de dentro |

Lo demás es compatible: los componentes, sus props y lo que pintan son los mismos.
`width` ya no es obligatorio en ninguno (ver [`PANTALLAS.md`](PANTALLAS.md#anchos)).

# De 0.5.0 a los componentes

Ya no hay dos API. `easy-tui/react` y la de clases y primitivas han desaparecido;
todo se importa de `easy-tui/tui`.

| Antes | Ahora |
|---|---|
| `from "easy-tui/react"` | `from "easy-tui/tui"` |
| `function App(): string[]` | `function App(): View` |
| `let filas: string[][]` | `let filas: View[]` |
| `Button({ label: "Ok", onPress })` | `Button({ onPress }, Text("Ok"))` |
| `Checkbox({ label, checked, onChange })`, `Switch(…)` | `Checkbox({ checked, onChange }, Text(label))` |
| `Badge({ label })`, `Tag(…)`, `Pill(…)` | `Badge({}, Text(label))` |
| `Avatar({ label })` | `Avatar({ name })` |
| `Paragraph({ value, width })` | `Paragraph({ width }, value)` |
| `Alert({ message, width })` | `Alert({ width }, message)` |
| `Header({ title, right, width })` | `Header({ title, width }, Text(right))` |
| `StatusBar({ left, right, width })` | `StatusBar({ width, right: [...] }, ...izquierda)`, con vistas |
| `getState(s)`, `setState(s, v)`, `updateState(s, f)`, `resetState(s)` | `s.get()`, `s.set(v)`, `s.update(f)`, `s.reset()` |
| `subscribe(s, f)` | `s.subscribe(f)`, que devuelve cómo darse de baja |
| `requestRender()` | no hace falta: guarda el dato en una señal |
| `withWidth` / `useWidth` | pasa el ancho por props, o `useTerminalSize()` |
| `useText`, `useToggle` | `useState` |
| `useSlot` | `useState` o `useRef`, de cualquier tipo |
| `tui.fit(b, w, h)` | `Fit({ width: w, height: h }, vista)` |
| `tui.showModal(pantalla, tui.modal(…), w, h)` | `Layers(pantalla, Modal({ title }, …))` |
| `[""]` como línea vacía | `Text("")` |
| nada que pintar | `Empty()` |
| pestañas sin foco (`new tui.Tabs(…).view(…)`) | `Tabs({ labels, active, width })` sin `onChange` |
| `class App { view; update; tick }` + `run` | un componente + `mount` |
| `renderOnce(App)`, `sendInput(App, "\r")` | `render(App)`, `sendInput("\r")`, `flush()` |

Cambios de comportamiento:

- **Los datos que cambian tienen que estar en una señal.** Antes se repetía todo
  en cada tecla y una variable de módulo acababa viéndose; ahora no.
- `Modal` se queda con el foco y los atajos mientras se ve, y al cerrarse el foco
  vuelve a donde estaba. Ya no hay que desactivar lo de detrás.
- `onHighlight` de `Table` se llama al mostrarse y cuando cambia la fila, no en
  cada render.
- `keepAlive` conserva el estado mientras viva el componente que lo contiene.
