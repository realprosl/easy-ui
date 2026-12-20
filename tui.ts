// easy-tui: easy-ui con el renderizador de terminal.
//
//   import { mount, useState, Column, Button, Text } from "easy-ui/tui"
//
//   function App(): View {
//       const [n, setN] = useState(0)
//       return Column({},
//           Text(`Pulsado ${n} veces`),
//           Button({ onPress: () => { setN(n + 1) } }, Text("Pulsa")))
//   }
//   mount(App)

export * from "./ui"

/** El tamaño de la pantalla, con su nombre de siempre. */
export { useScreenSize as useTerminalSize } from "./lib/core/component"
export { mount, render, sendInput, flush } from "./lib/tui/app"
export { Tui, TuiStyle } from "./lib/tui/look"
export { styleCodes } from "./lib/tui/text"
