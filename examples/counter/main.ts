import { View, useSignal, useKey, Box, Text, Muted, Button, Row, Center, mount, exit, theme } from "easy-ui/tui"

function Counter(): View {
    const count = useSignal(0)

    useKey("q", () => { exit() })
    useKey("r", () => { count.set(0) })

    return Center({},
        Box({ title: "Contador", focused: true, paddingX: 2, paddingY: 1, gap: 1, align: "center" },
            // Solo se repite este texto al cambiar `count`, no el componente.
            Text(() => `${count.get()}`, { color: theme().primary, bold: true }),
            Row({ gap: 2 },
                Button({ variant: "danger", onPress: () => { count.set(count.peek() - 1) } }, Text("Decrementar")),
                Button({ variant: "success", onPress: () => { count.set(count.peek() + 1) } }, Text("Incrementar"))),
            Muted("←/→ mover · enter pulsar · r reiniciar · q salir")))
}

mount(Counter)
