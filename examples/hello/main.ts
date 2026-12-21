import { View, Box, Text, Color, render } from "easy-ui/tui"

function Hello(): View {
    return Box({ title: "easy-ui" }, Text("Hola mundo", { color: Color.CYAN_400, bold: true }))
}

// Sin pantalla completa: pinta la vista una vez y la imprime.
for (const line of render(Hello)) { print(line) }
