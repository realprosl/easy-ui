// Controles de formulario en el terminal.
import { theme } from "../theme"
import { Key } from "../keys"
import { visibleWidth } from "../ansi"
import { View } from "../core/view"
import { CheckboxProps, SwitchProps, SliderProps, RadioGroupProps, SelectProps } from "../props"
import { isToggle, boundValue, commit } from "../logic"
import { sized } from "./paint"
import { dress } from "./look"
import { control, useFocus, useSignal } from "../core/component"
import { Text, Empty } from "../components/text"
import { Row, Column, Fit, Surface, Tint, Box } from "../components/layout"

function ignoreFlag(value: boolean): void {}
function ignoreNumber(value: number): void {}

/** "› " delante del control con foco. */
export function Pointer(focused: boolean): View {
    return Text(focused ? "› " : "  ", { color: theme().primary })
}

function labelCodes(focused: boolean): string {
    return focused ? "\x1b[1m" + theme().fg : "" + theme().muted
}

/** Casilla: espacio o enter la alterna. Los hijos son la etiqueta. */
export function drawCheckbox(props: constRef<CheckboxProps>, label: View[]): View {
    const given = props.checked ?? false
    const bind = props.bind
    const onChange = props.onChange ?? ignoreFlag
    return control("Checkbox", () => {
        const checked = boundValue<boolean>(bind, given)
        const focused = useFocus((k: Key): boolean => {
            if (!isToggle(k)) { return false }
            commit<boolean>(bind, onChange, !checked)
            return true
        })
        const t = theme()
        return Row({ gap: 0 },
            Pointer(focused),
            Text(checked ? "▣ " : "□ ", { color: checked ? t.success : (focused ? t.primary : t.subtle) }),
            Tint(labelCodes(focused), ...label))
    })
}

/** Interruptor: espacio o enter lo alterna, ←/→ apaga y enciende. */
export function drawSwitch(props: constRef<SwitchProps>, label: View[]): View {
    const given = props.on ?? false
    const bind = props.bind
    const onChange = props.onChange ?? ignoreFlag
    return control("Switch", () => {
        const on = boundValue<boolean>(bind, given)
        const focused = useFocus((k: Key): boolean => {
            let next = !on
            if (k.name == "left") { next = false } else if (k.name == "right") { next = true } else if (!isToggle(k)) { return false }
            if (next != on) { commit<boolean>(bind, onChange, next) }
            return true
        })
        const t = theme()
        const knob = on ? Text(" ●", { color: t.onAccent, bgcolor: t.successBg, bold: true }) : Text("● ", { color: t.muted, bgcolor: t.trackBg })
        return Row({ gap: 0 },
            Pointer(focused),
            knob,
            Text(on ? " on  " : " off ", { color: on ? t.success : t.subtle }),
            Tint(labelCodes(focused), ...label))
    })
}

/** Deslizador: ←/→ cambia en `step`, shift o pgup/pgdn en 10 pasos. */
export function drawSlider(props: constRef<SliderProps>): View {
    const label = props.label
    const width = props.width
    const bind = props.bind
    const onChange = props.onChange ?? ignoreNumber
    const min = props.min ?? 0
    const max = props.max ?? 100
    const step = props.step ?? 1
    const given = props.value ?? min
    return control("Slider", () => {
        const value = boundValue<number>(bind, given)
        const focused = useFocus((k: Key): boolean => {
            const big = step * 10
            let next = value
            if (k.name == "left") { next = value - (k.shift ? big : step) }
            else if (k.name == "right") { next = value + (k.shift ? big : step) }
            else if (k.name == "pagedown") { next = value - big }
            else if (k.name == "pageup") { next = value + big }
            else if (k.name == "home") { next = min }
            else if (k.name == "end") { next = max }
            else { return false }
            next = Math.max(min, Math.min(max, next))
            if (next != value) { commit<number>(bind, onChange, next) }
            return true
        })
        const t = theme()
        return sized(width, (columns: number): View => {
            const shown = numberToString(value)
            const track = Math.max(3, columns - visibleWidth(label) - shown.length - 6)
            const ratio = max > min ? (value - min) / (max - min) : 0
            const pos = Math.max(0, Math.min(track - 1, Math.round(ratio * (track - 1))))
            return Fit({ width: columns }, Row({ gap: 0 },
                Pointer(focused),
                Text(label + "  ", { color: focused ? t.fg : t.muted, bold: focused }),
                Text("━".repeat(pos), { color: focused ? t.primary : t.muted }),
                Text("●", { color: focused ? t.primary : t.fg, bold: true }),
                Text("─".repeat(track - pos - 1), { color: t.subtle }),
                Text(" " + shown, { color: t.fg, bold: true })))
        })
    })
}

/** Opciones excluyentes: ↑/↓ mueve, espacio o enter elige. */
export function drawRadioGroup(props: constRef<RadioGroupProps>): View {
    const options = props.options
    const given = props.selected ?? 0
    const bind = props.bind
    const onChange = props.onChange ?? ignoreNumber
    return control("RadioGroup", () => {
        const selected = boundValue<number>(bind, given)
        const cursor = useSignal<number>(selected)
        const at = cursor.get()
        const n = options.length
        const focused = useFocus((k: Key): boolean => {
            if (k.name == "up") { cursor.set((at + n - 1) % n); return true }
            if (k.name == "down") { cursor.set((at + 1) % n); return true }
            if (!isToggle(k)) { return false }
            if (at != selected) { commit<number>(bind, onChange, at) }
            return true
        })
        const t = theme()
        return Column({}, ...options.map((option: string, i: number): View => {
            const here = focused && i == at
            const on = i == selected
            return Row({ gap: 0 },
                Pointer(here),
                Text(on ? "◉ " : "○ ", { color: on ? t.primary : (here ? t.fg : t.subtle) }),
                Text(option, { color: here ? t.fg : t.muted, bold: here }))
        }))
    })
}

/** Desplegable: enter abre, ↑/↓ navega, enter confirma, esc cancela. */
export function drawSelect(props: constRef<SelectProps>): View {
    const label = props.label
    const options = props.options
    const width = props.width
    const given = props.selected ?? 0
    const bind = props.bind
    const onChange = props.onChange ?? ignoreNumber
    const maxVisible = props.maxVisible ?? 6
    return control("Select", () => {
        const selected = boundValue<number>(bind, given)
        // Opción resaltada mientras está abierto; -1 = cerrado.
        const opened = useSignal<number>(-1)
        const at = opened.get()
        const n = options.length
        const focused = useFocus((k: Key): boolean => {
            if (at < 0) {
                if (!isToggle(k) && k.name != "down") { return false }
                opened.set(Math.max(0, selected))
                return true
            }
            if (k.name == "up") { opened.set((at + n - 1) % n) }
            if (k.name == "down") { opened.set((at + 1) % n) }
            if (k.name == "escape") { opened.set(-1) }
            if (isToggle(k)) {
                opened.set(-1)
                if (at != selected) { commit<number>(bind, onChange, at) }
            }
            return true   // abierto: se queda con las teclas
        })
        if (!focused && at >= 0) { opened.set(-1) }
        const open = focused && at >= 0
        const t = theme()
        return sized(width, (columns: number): View => {
            // Sin etiqueta, el campo empieza donde lo pongan (p. ej. en una fila de formulario con su propia etiqueta).
            const bare = label == ""
            const lead = bare ? 0 : visibleWidth(label) + 3
            const fieldW = Math.max(6, columns - lead)
            const current = selected >= 0 && selected < n ? options[selected] : ""
            const field = Row({ gap: 0 },
                bare ? Empty() : Pointer(focused),
                bare ? Empty() : Text(label + " ", { color: focused ? t.fg : t.muted, bold: focused }),
                Surface(t.selection, Row({ gap: 0 },
                    Fit({ width: fieldW - 2 }, Text(" " + current, { color: t.fg })),
                    Text((open ? "▴" : "▾") + " ", { color: focused ? t.primary : t.muted }))))
            if (!open) { return field }
            const visible = Math.min(maxVisible, n)
            const start = Math.max(0, at - visible + 1)
            const items = options.slice(start, start + visible).map((option: string, r: number): View => {
                const i = start + r
                const line = Fit({ width: fieldW - 2 }, Row({ gap: 0 },
                    Text(i == selected ? "✔ " : "  ", { color: t.success }),
                    Text(option, { color: i == at ? t.fg : t.muted, bold: i == at })))
                return i == at ? Surface(t.selection, line) : line
            })
            return Column({}, field, Row({ gap: 0 },
                Text(" ".repeat(lead)),
                Box({ width: fieldW, focused: true, paddingX: 0, bg: t.surface }, ...items)))
        })
    })
}
