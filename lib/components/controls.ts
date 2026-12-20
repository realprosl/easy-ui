// Controles. El valor llega por props y el cambio sale por `onChange`, o se enlaza
// una señal con `bind`, y entonces solo se repite el propio control:
//
//   const activo = useSignal(false)
//   Checkbox({ bind: activo }, Text("Activo"))
import { FilePickerProps, ButtonProps, CheckboxProps, SwitchProps, SliderProps, RadioGroupProps, SelectProps, TextInputProps, TabsProps } from "../props"
import { View } from "../core/view"
import { activeRoot } from "../core/component"

/**
 * Botón enfocable: enter o espacio (o un clic) llaman a `onPress`. Dentro lleva lo
 * que sea:
 *
 *   Button({ onPress: guardar }, Text("Guardar"))
 */
export function Button(props: ButtonProps, ...children: View[]): View {
    return activeRoot().renderer[0].button(props, children)
}

/**
 * Un botón para elegir archivos. Llegan al `useFiles` de la pantalla. En el terminal no se
 * ve: allí se suelta el fichero en la ventana.
 *
 *   FilePicker({ accept: "image/*" }, Text("Adjuntar"))
 */
export function FilePicker(props: FilePickerProps, ...children: View[]): View {
    return activeRoot().renderer[0].filePicker(props, children)
}

/** Casilla: espacio o enter la alterna. Los hijos son la etiqueta. */
export function Checkbox(props: CheckboxProps, ...label: View[]): View {
    return activeRoot().renderer[0].checkbox(props, label)
}

/** Interruptor: espacio o enter lo alterna, ←/→ apaga y enciende. */
export function Switch(props: SwitchProps, ...label: View[]): View {
    return activeRoot().renderer[0].toggle(props, label)
}

/** Deslizador: ←/→ cambia en `step`, shift o pgup/pgdn en 10 pasos. */
export function Slider(props: SliderProps): View { return activeRoot().renderer[0].slider(props) }

/** Opciones excluyentes: ↑/↓ mueve, espacio o enter elige. */
export function RadioGroup(props: RadioGroupProps): View { return activeRoot().renderer[0].radioGroup(props) }

/** Desplegable: enter abre, ↑/↓ navega, enter confirma, esc cancela. */
export function Select(props: SelectProps): View { return activeRoot().renderer[0].select(props) }

/** Campo de texto con cursor y atajos de edición (ctrl+a/e/u/k/w). Lo que se
 *  pega entra en una línea; para tratarlo de otra forma, `usePaste`. */
export function TextInput(props: TextInputProps): View { return activeRoot().renderer[0].textInput(props) }

/** Pestañas: ←/→ o 1..9 cambian la activa. */
export function Tabs(props: TabsProps): View { return activeRoot().renderer[0].tabs(props) }
