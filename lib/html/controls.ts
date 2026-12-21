// Controles en la web: los del navegador, con su teclado, su foco y su ratón.
//
// `useFocus` sigue diciendo quién tiene el foco, para que el de la pantalla y el
// del navegador sean el mismo; `data-f` es el elemento de dentro que lo lleva.
import { theme, variantColor } from "../theme"
import { Key } from "../keys"
import { visibleWidth } from "../ansi"
import { parseFloat, parseInt } from "estatic:number"
import { FilePickerProps, ButtonProps, CheckboxProps, SwitchProps, SliderProps, RadioGroupProps, SelectProps, TextInputProps, TabsProps } from "../props"
import { FILL } from "../style"
import { boundValue, commit, isToggle } from "../logic"
import { View } from "../core/view"
import { control, useFocus, useOwnFocus, useEvent } from "../core/component"
import { Text } from "../components/text"
import { Box } from "../components/layout"
import { element, rawElement, widen } from "./element"
import { escapeHtml } from "./css"

const none: string[] = []
const noViews: View[] = []
function doNothing(): void {}
function ignoreFlag(value: boolean): void {}
function ignoreNumber(value: number): void {}
function ignoreText(value: string): void {}
// Las teclas las atiende el propio elemento del navegador.
function noKey(k: Key): boolean { return false }

export function webFilePicker(props: constRef<FilePickerProps>, children: View[]): View {
    const multiple: string[] = (props.multiple ?? true) ? ["multiple", ""] : none
    const types = props.accept ?? ""
    const accept: string[] = types == "" ? none : ["accept", types]
    return element("label", "ui-button ui-primary ui-ghost ui-picker", "", ["tabindex", "0", "data-pick", ""], [
        element("input", "", "", ["type", "file", "tabindex", "-1", "data-files", "", ...multiple, ...accept], noViews),
        ...children])
}

export function webButton(props: constRef<ButtonProps>, children: View[]): View {
    const onPress = props.onPress ?? doNothing
    const disabled = props.disabled ?? false
    const classes = "ui-button ui-" + (props.variant ?? "primary") + (props.ghost ?? false ? " ui-ghost" : "")
    const width = props.width ?? -1
    return control("Button", () => {
        if (disabled) { return widen(element("button", classes, "", ["type", "button", "disabled", ""], children), width) }
        useFocus((k: Key): boolean => {
            if (!isToggle(k)) { return false }
            onPress()
            return true
        })
        const press = useEvent((value: string): void => { onPress() })
        return widen(element("button", classes, "", ["type", "button", "data-f", useOwnFocus(), "data-click", press], children), width)
    })
}

// Casilla e interruptor: el mismo <input>, con otro aspecto.
function Toggle(classes: string, role: string, on: boolean, onChange: (on: boolean) => void, label: View[]): View {
    useFocus((k: Key): boolean => {
        if (!isToggle(k)) { return false }
        onChange(!on)
        return true
    })
    const change = useEvent((value: string): void => { onChange(value == "1") })
    const base: string[] = ["type", "checkbox", "data-f", useOwnFocus(), "data-change", change]
    const checked: string[] = on ? ["checked", ""] : none
    const named: string[] = role == "" ? none : ["role", role]
    return element("label", "ui-toggle " + classes, "", none, [
        element("input", "", "", [...base, ...checked, ...named], noViews),
        element("span", "ui-label", "", none, label)])
}

export function webCheckbox(props: constRef<CheckboxProps>, label: View[]): View {
    const given = props.checked ?? false
    const bind = props.bind
    const onChange = props.onChange ?? ignoreFlag
    return control("Checkbox", () => Toggle("ui-checkbox", "", boundValue<boolean>(bind, given), (on: boolean): void => { commit<boolean>(bind, onChange, on) }, label))
}

export function webSwitch(props: constRef<SwitchProps>, label: View[]): View {
    const given = props.on ?? false
    const bind = props.bind
    const onChange = props.onChange ?? ignoreFlag
    return control("Switch", () => Toggle("ui-switch", "switch", boundValue<boolean>(bind, given), (on: boolean): void => { commit<boolean>(bind, onChange, on) }, label))
}

export function webSlider(props: constRef<SliderProps>): View {
    const label = props.label
    const bind = props.bind
    const onChange = props.onChange ?? ignoreNumber
    const min = props.min ?? 0
    const max = props.max ?? 100
    const step = props.step ?? 1
    const given = props.value ?? min
    const width = props.width ?? FILL
    return control("Slider", () => {
        const value = boundValue<number>(bind, given)
        useFocus(noKey)
        const change = useEvent((text: string): void => {
            const next = Math.max(min, Math.min(max, parseFloat(text)))
            if (next != value) { commit<number>(bind, onChange, next) }
        })
        const input = ["aria-label", label, "type", "range", "min", numberToString(min), "max", numberToString(max), "step", numberToString(step), "value", numberToString(value), "data-f", useOwnFocus(), "data-input", change]
        return widen(element("label", "ui-field ui-slider", "", none, [
            Text(label, { color: theme().muted }),
            element("input", "", "", input, noViews),
            Text(numberToString(value), { bold: true })]), width)
    })
}

function Radio(option: string, name: string, on: boolean, focus: string, change: string, index: number): View {
    const base: string[] = ["type", "radio", "name", name, "value", numberToString(index), "data-change", change]
    // El foco va al elegido, como hace el navegador al llegar con el tabulador.
    const own: string[] = on ? ["checked", "", "data-f", focus] : none
    return element("label", "ui-toggle ui-radio", "", none, [element("input", "", "", [...base, ...own], noViews), Text(option)])
}

export function webRadioGroup(props: constRef<RadioGroupProps>): View {
    const options = props.options
    const given = props.selected ?? 0
    const bind = props.bind
    const onChange = props.onChange ?? ignoreNumber
    return control("RadioGroup", () => {
        const selected = boundValue<number>(bind, given)
        useFocus(noKey)
        const focus = useOwnFocus()
        const change = useEvent((text: string): void => {
            const next = parseInt(text)
            if (next != selected && next >= 0 && next < options.length) { commit<number>(bind, onChange, next) }
        })
        return element("div", "ui-col ui-radios", "", ["role", "radiogroup"],
            options.map((option: string, i: number): View => Radio(option, "r" + focus, i == selected, focus, change, i)))
    })
}

export function webSelect(props: constRef<SelectProps>): View {
    const label = props.label
    const options = props.options
    const given = props.selected ?? 0
    const bind = props.bind
    const onChange = props.onChange ?? ignoreNumber
    const width = props.width ?? FILL
    return control("Select", () => {
        const selected = boundValue<number>(bind, given)
        useFocus(noKey)
        const change = useEvent((text: string): void => {
            const next = parseInt(text)
            if (next != selected && next >= 0 && next < options.length) { commit<number>(bind, onChange, next) }
        })
        const list = options.map((option: string, i: number): string =>
            "<option value=\"" + numberToString(i) + "\"" + (i == selected ? " selected" : "") + ">" + escapeHtml(option) + "</option>").join("")
        const select = rawElement("select", "ui-input", "", ["aria-label", label, "data-value", numberToString(selected), "data-f", useOwnFocus(), "data-change", change], list)
        if (label == "") { return widen(select, width) }
        return widen(element("label", "ui-field", "", none, [
            Text(label, { color: theme().muted }),
            rawElement("select", "ui-input", "", ["aria-label", label, "data-value", numberToString(selected), "data-f", useOwnFocus(), "data-change", change], list)]), width)
    })
}

export function webTextInput(props: constRef<TextInputProps>): View {
    const label = props.label ?? ""
    const given = props.value ?? ""
    const bind = props.bind
    const onChange = props.onChange ?? ignoreText
    const onSubmit = props.onSubmit ?? ignoreText
    const placeholder = props.placeholder ?? ""
    const secret = (props.mask ?? "") != ""
    const maxLength = props.maxLength ?? 0
    const width = props.width ?? FILL
    return control("TextInput", () => {
        const value = boundValue<string>(bind, given)
        const focused = useFocus(noKey)
        const change = useEvent((text: string): void => { if (text != value) { commit<string>(bind, onChange, text) } })
        // El navegador manda antes lo escrito, así que `value` ya es lo último.
        const submit = useEvent((text: string): void => { onSubmit(text) })
        const base: string[] = ["type", secret ? "password" : "text", "value", value, "placeholder", placeholder, "autocomplete", "off", "spellcheck", "false", "data-f", useOwnFocus(), "data-input", change, "data-submit", submit]
        const limit: string[] = maxLength > 0 ? ["maxlength", numberToString(maxLength)] : none
        const named: string[] = label == "" ? none : ["aria-label", label]
        const input = widen(element("input", label == "" ? "ui-input" : "ui-input ui-bare", "", [...base, ...limit, ...named], noViews), FILL)
        if (label != "") { return Box({ width: width, title: label, focused: focused }, input) }
        return widen(input, width)
    })
}

function Tab(label: string, on: boolean, press: string, index: number, focus: string): View {
    const base: string[] = ["type", "button", "role", "tab", "aria-selected", on ? "true" : "false", "data-click", press, "data-value", numberToString(index)]
    const own: string[] = on ? ["data-f", focus] : ["tabindex", "-1"]
    return element("button", "ui-tab", "", [...base, ...own], [Text(label)])
}

export function webTabs(props: constRef<TabsProps>): View {
    const labels = props.labels
    const active = props.active
    const passive = props.onChange === undefined
    const onChange = props.onChange ?? ignoreNumber
    const width = props.width ?? FILL
    return control("Tabs", () => {
        const n = labels.length
        if (passive) {
            return widen(element("div", "ui-tabs", "", none, labels.map((label: string, i: number): View =>
                element("span", "ui-tab", "", ["aria-selected", i == active ? "true" : "false"], [Text(label)]))), width)
        }
        useFocus((k: Key): boolean => {
            let next = -1
            if (k.name == "left") { next = (active + n - 1) % n }
            if (k.name == "right") { next = (active + 1) % n }
            if (k.name == "char" && !k.alt) { next = "123456789".indexOf(k.ch) }
            if (next < 0 || next >= n) { return false }
            if (next != active) { onChange(next) }
            return true
        })
        const focus = useOwnFocus()
        const press = useEvent((text: string): void => {
            const next = parseInt(text)
            if (next != active && next >= 0 && next < n) { onChange(next) }
        })
        return widen(element("div", "ui-tabs", "", ["role", "tablist", "data-keys", ""],
            labels.map((label: string, i: number): View => Tab(label, i == active, press, i, focus))), width)
    })
}
