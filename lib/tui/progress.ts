// Progreso en el terminal: barra con precisión de 1/8 de celda, medidor y spinner.
import { theme, variantColor } from "../theme"
import { View } from "../core/view"
import { control, useAnimation } from "../core/component"
import { Text } from "../components/text"
import { ProgressBarProps, MeterProps, SpinnerProps, SpinnerKind } from "../props"
import { clamp01, percentText } from "../logic"
import { sized } from "./paint"
import { Row } from "../components/layout"

const PARTIALS = ["", "▏", "▎", "▍", "▌", "▋", "▊", "▉"]

/** Barra de progreso suave: ██████▌░░░ 65%. */
export function drawProgressBar(props: constRef<ProgressBarProps>): View {
    const t = theme()
    const v = clamp01(props.value)
    const label = (props.showPercent ?? true) ? " " + percentText(v).padStart(4) : ""
    const color = props.color ?? variantColor(props.variant ?? "primary")
    return sized(props.width, (columns: number): View => {
        const width = Math.max(1, columns - label.length)
        const exact = v * width
        const full = Math.floor(exact)
        const part = Math.floor((exact - full) * 8)
        const partial = full < width && part > 0
        const filled = "█".repeat(full) + (partial ? PARTIALS[part] : "")
        return Row({ gap: 0 },
            Text(filled + " ".repeat(width - full - (partial ? 1 : 0)), { color: color, bgcolor: t.trackBg }),
            Text(label, { color: t.muted }))
    })
}

/** Medidor segmentado: ▰▰▰▰▱▱▱▱. */
export function drawMeter(props: constRef<MeterProps>): View {
    const segments = props.segments ?? 10
    const on = Math.round(clamp01(props.value) * segments)
    return Row({ gap: 0 },
        Text("▰".repeat(on), { color: variantColor(props.variant ?? "primary") }),
        Text("▱".repeat(segments - on), { color: theme().subtle }))
}

function spinnerFrames(kind: SpinnerKind): string[] {
    if (kind == "line") { return ["-", "\\", "|", "/"] }
    if (kind == "arc") { return ["◜", "◠", "◝", "◞", "◡", "◟"] }
    if (kind == "bounce") { return ["⠁", "⠂", "⠄", "⡀", "⢀", "⠠", "⠐", "⠈"] }
    if (kind == "pulse") { return ["█", "▓", "▒", "░", "▒", "▓"] }
    if (kind == "moon") { return ["◐", "◓", "◑", "◒"] }
    return ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"]
}

/** Spinner: mientras se muestre se anima solo, sin repetir nada más. */
export function drawSpinner(props: constRef<SpinnerProps>): View {
    const frames = spinnerFrames(props.kind ?? "dots")
    const interval = props.intervalMs ?? 80
    const variant = props.variant ?? "primary"
    const label = props.label ?? ""
    return control("Spinner", () => Row({ gap: 0 },
        Text(frames[Math.floor(useAnimation() / interval) % frames.length], { color: variantColor(variant) }),
        Text(label == "" ? "" : " " + label, { color: theme().fg })))
}
