// Las props de los componentes: lo que significa lo mismo en todas las pantallas.
// Lo que es solo de una va en `style`.
import { Color, BgColor } from "./colors"
import { Align, VAlign } from "./ansi"
import { Variant } from "./theme"
import { View } from "./core/view"
import { Signal } from "./core/signal"
import { Style } from "./style"

export type BorderStyle = "rounded" | "single" | "double" | "heavy" | "ascii" | "none"

export type SpinnerKind = "dots" | "line" | "arc" | "bounce" | "pulse" | "moon"

export interface TextStyle {
    /** Sin color se usa el del contenedor (p. ej. el de un botón con foco). */
    color?: Color;
    bgcolor?: BgColor;
    bold?: boolean;
    dim?: boolean;
    italic?: boolean;
    underline?: boolean;
    inverse?: boolean;
    strike?: boolean;
    /** Se ajusta al sitio que haya, con los espacios como están. */
    wrap?: boolean;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface ParagraphProps {
    /** Sin él, todo el sitio que haya. */
    width?: number;
    align?: Align;
    color?: Color;
    bold?: boolean;
    italic?: boolean;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface ColumnProps {
    /** Líneas vacías entre hijos (0). */
    gap?: number;
    /** Alineación horizontal de los hijos ("left"). */
    align?: Align;
    /** Ancho fijo; por defecto el del hijo más ancho. */
    width?: number;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface RowProps {
    /** Columnas vacías entre hijos (1). */
    gap?: number;
    /** Alineación vertical de los hijos ("top"). */
    valign?: VAlign;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface FitProps {
    /** Ancho exacto; por defecto el del contenido. */
    width?: number;
    /** Alto exacto; por defecto el del contenido. */
    height?: number;
    align?: Align;
    valign?: VAlign;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface CenterProps {
    /** Por defecto, el terminal entero. */
    width?: number;
    height?: number;
}

export interface SpreadProps {
    /** Sin él, todo el sitio que haya. */
    width?: number;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface BoxProps {
    /** Ancho total incluido el borde. Por defecto, el del contenido. */
    width?: number;
    /** Alto total incluido el borde. Por defecto, el del contenido. */
    height?: number;
    title?: string;
    titleAlign?: Align;
    /** Texto en el borde inferior (atajos, estado...). */
    footer?: string;
    footerAlign?: Align;
    border?: BorderStyle;
    borderColor?: Color;
    /** Resalta el borde con el color principal del tema. */
    focused?: boolean;
    /** Espacio horizontal interior (1). */
    paddingX?: number;
    /** Espacio vertical interior (0). */
    paddingY?: number;
    /** Líneas vacías entre hijos (0). */
    gap?: number;
    /** Fondo del interior. */
    bg?: BgColor;
    /** Alineación horizontal de los hijos ("left"). */
    align?: Align;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface DividerProps {
    /** Sin él, todo el sitio que haya. */
    width?: number;
    label?: string;
    align?: Align;
    char?: string;
    color?: Color;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface VDividerProps {
    height: number;
    color?: Color;
}

export interface FilePickerProps {
    /** Admite varios a la vez (true). */
    multiple?: boolean;
    /** Qué tipos ofrece el navegador, p. ej. "image/*". Todos si no se dice. */
    accept?: string;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface ButtonProps {
    onPress?: () => void;
    variant?: Variant;
    /** Ancho fijo; por defecto el del contenido más 4. */
    width?: number;
    disabled?: boolean;
    /** Sin fondo cuando no tiene el foco (botón secundario). */
    ghost?: boolean;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface CheckboxProps {
    checked?: boolean;
    bind?: Signal<boolean>;
    onChange?: (checked: boolean) => void;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface SwitchProps {
    on?: boolean;
    bind?: Signal<boolean>;
    onChange?: (on: boolean) => void;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface SliderProps {
    label: string;
    /** Sin él, todo el sitio que haya. */
    width?: number;
    value?: number;
    bind?: Signal<number>;
    onChange?: (value: number) => void;
    min?: number;
    max?: number;
    step?: number;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface RadioGroupProps {
    options: string[];
    selected?: number;
    bind?: Signal<number>;
    onChange?: (index: number) => void;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface SelectProps {
    /** Vacía: solo el campo, para ponerlo en una fila con su propia etiqueta. */
    label: string;
    options: string[];
    /** Sin él, todo el sitio que haya. */
    width?: number;
    selected?: number;
    bind?: Signal<number>;
    onChange?: (index: number) => void;
    /** Opciones visibles a la vez al abrirlo (6). */
    maxVisible?: number;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface TextInputProps {
    /** Sin él, todo el sitio que haya. */
    width?: number;
    value?: string;
    /** Señal enlazada, en lugar de `value` y `onChange`. */
    bind?: Signal<string>;
    onChange?: (value: string) => void;
    /** Enter. */
    onSubmit?: (value: string) => void;
    placeholder?: string;
    /** Si se indica, el campo se dibuja en una caja con este título. */
    label?: string;
    /** Carácter de máscara para contraseñas ("•"). */
    mask?: string;
    /** Máximo de caracteres (0 = sin límite). */
    maxLength?: number;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface TabsProps {
    labels: string[];
    active: number;
    /** Sin él, todo el sitio que haya. */
    width?: number;
    /** Sin ella, las pestañas solo se dibujan: no entran en el foco. */
    onChange?: (index: number) => void;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface ScrollViewProps {
    /** Sin él, todo el sitio que haya. */
    width?: number;
    height: number;
    /** Filas en total, se vean o no. */
    total: number;
    offset: number;
}

export interface ListProps {
    items: string[];
    /** Sin él, todo el sitio que haya. */
    width?: number;
    height: number;
    /** Texto atenuado a la derecha de cada elemento. */
    details?: string[];
    /** Casillas: cuáles están marcadas. Espacio llama a `onToggle`. */
    checked?: boolean[];
    onToggle?: (index: number) => void;
    /** Cambia el elemento resaltado (↑/↓, j/k, pgup/pgdn…). */
    onSelect?: (index: number) => void;
    /** Enter sobre un elemento. */
    onActivate?: (index: number) => void;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface LogViewProps {
    lines: string[];
    /** Sin él, todo el sitio que haya. */
    width?: number;
    height: number;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface TableColumn {
    title: string;
    /** Ancho fijo; sin él se calcula a partir del contenido. */
    width?: number;
    align?: Align;
}

export interface TableProps {
    columns: TableColumn[];
    rows: string[][];
    /** Sin él, todo el sitio que haya. */
    width?: number;
    height: number;
    /** Enter sobre una fila. */
    onActivate?: (row: string[]) => void;
    /** Al mostrarse y cada vez que cambia la fila resaltada. */
    onHighlight?: (row: string[]) => void;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface TreeNode {
    label: string;
    /** Profundidad: 0 = raíz. */
    depth: number;
    /** Empieza desplegado. */
    expanded?: boolean;
}

export interface TreeProps {
    nodes: TreeNode[];
    /** Sin él, todo el sitio que haya. */
    width?: number;
    height: number;
    /** Enter sobre una hoja: recibe la ruta de etiquetas desde la raíz. */
    onActivate?: (path: string[]) => void;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface ProgressBarProps {
    /** 0..1 */
    value: number;
    /** Sin él, todo el sitio que haya. */
    width?: number;
    variant?: Variant;
    color?: Color;
    showPercent?: boolean;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface MeterProps {
    /** 0..1 */
    value: number;
    segments?: number;
    variant?: Variant;
}

export interface GaugeProps {
    label: string;
    /** 0..1 */
    value: number;
    /** Sin él, todo el sitio que haya. */
    width?: number;
    warnAt?: number;
    dangerAt?: number;
}

export interface SpinnerProps {
    label?: string;
    kind?: SpinnerKind;
    variant?: Variant;
    intervalMs?: number;
}

export interface SparklineProps {
    values: number[];
    /** Sin él, todo el sitio que haya. */
    width?: number;
    color?: Color;
}

export interface BarItem {
    label: string;
    value: number;
    color?: Color;
}

export interface BarChartProps {
    items: BarItem[];
    /** Sin él, todo el sitio que haya. */
    width?: number;
}

export interface ColumnChartProps {
    values: number[];
    height: number;
    color?: Color;
    /** Columnas vacías entre barras (1). */
    gap?: number;
}

export interface LabelProps {
    variant?: Variant;
}

export interface AvatarProps {
    name: string;
    variant?: Variant;
}

export interface KeyHintsProps {
    /** Pares [tecla, descripción]. */
    hints: string[][];
    /** Se recorta a este ancho. */
    width?: number;
}

export interface HeaderProps {
    title: string;
    /** Sin él, todo el sitio que haya. */
    width?: number;
}

export interface StatusBarProps {
    /** Sin él, todo el sitio que haya. */
    width?: number;
    /** Segmentos alineados a la derecha. */
    right?: View[];
}

export interface BreadcrumbProps {
    items: string[];
    /** Se recorta a este ancho. */
    width?: number;
}

export interface KeyValueProps {
    /** Pares [clave, valor]. */
    pairs: string[][];
    /** Sin él, todo el sitio que haya. */
    width?: number;
    keyWidth?: number;
}

export interface ScrollbarProps {
    total: number;
    /** Elementos visibles a la vez; también es el alto. */
    visible: number;
    offset: number;
}

export interface DotsProps {
    count: number;
    active: number;
}

export interface AlertProps {
    /** Sin él, todo el sitio que haya. */
    width?: number;
    variant?: Variant;
    title?: string;
    /** Lo propio de cada pantalla: ver style.ts. */
    style?: Style[];
}

export interface ModalProps {
    title?: string;
    footer?: string;
    width?: number;
    variant?: Variant;
    border?: BorderStyle;
    /** Escape. */
    onClose?: () => void;
    /** Separa del borde superior en vez de centrarlo ("top"). */
    anchor?: string;
}

export interface ConfirmDialogProps {
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel: () => void;
    confirmLabel?: string;
    cancelLabel?: string;
    width?: number;
    variant?: Variant;
}

export interface ToastsProps {
    width?: number;
}

export interface CommandPaletteProps {
    commands: string[];
    /** Atajo o descripción a la derecha de cada comando. */
    hints?: string[];
    width?: number;
    /** Comandos visibles a la vez (8). */
    maxVisible?: number;
    placeholder?: string;
    /** Enter: índice del comando en `commands`. */
    onChoose: (index: number) => void;
    /** Escape. */
    onClose: () => void;
}
