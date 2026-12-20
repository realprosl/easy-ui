// Estilos propios de cada pantalla, por polimorfismo.
//
// Un componente recibe en `style` una lista de objetos con una función común,
// `apply`, y cada clase lleva sus propios atributos:
//
//   Box({ title: "Permiso", style: [
//       new Tui({ border: "double" }),                  // solo lo usa el terminal
//       new Web({ className: "tarjeta", shadow: true })  // solo lo usa la web
//   ] }, …)
//
// Cada renderizador aplica los de su pantalla y se salta los demás. Esta parte no
// sabe nada de ANSI ni de CSS: para otra pantalla basta otra clase con estas dos
// funciones.

/** Lo que unos estilos piden, por nombre. Lo lee el renderizador. */
export class Look {
    names: string[] = []
    values: string[] = []

    constructor() {}

    /** Cambia un atributo; gana el último estilo de la lista. */
    set(name: string, value: string): void {
        const at = this.names.indexOf(name)
        if (at >= 0) { this.values[at] = value; return }
        this.names.push(name)
        this.values.push(value)
    }

    /** Añade a lo que ya hubiera (p. ej. otra clase de CSS). */
    add(name: string, value: string, separator: string): void {
        const at = this.names.indexOf(name)
        if (at >= 0) { this.values[at] = this.values[at] + separator + value; return }
        this.names.push(name)
        this.values.push(value)
    }

    /** El valor de un atributo, o `fallback`. */
    get(name: string, fallback: string): string {
        const at = this.names.indexOf(name)
        return at >= 0 ? this.values[at] : fallback
    }

    has(name: string): boolean { return this.names.includes(name) }
}

export interface Style {
    /** La pantalla a la que se aplica: "tui", "web"… */
    surface(): string;
    /** Deja en `look` sus atributos. */
    apply(look: rc<Look>): void;
}

const noStyles: Style[] = []
const plainLook: rc<Look> = new Look()

/** Lo que piden los estilos de una pantalla. */
export function lookFor(styles: Style[] | undefined, surface: string): rc<Look> {
    if (styles === undefined) { return plainLook }
    const look: rc<Look> = new Look()
    for (const style of styles ?? noStyles) {
        if (style.surface() == surface) { style.apply(look) }
    }
    return look
}

// ── Medidas ─────────────────────────────────────────────────────────────

/** Ancho: todo el sitio que haya. En un `Row`, se reparte entre los que lo piden. */
export const FILL = -2

/** Ancho: una parte del sitio que haya, p. ej. `width: percent(50)`. */
export function percent(part: number): number { return -1000 - part }

/** Si un ancho depende del sitio que haya. */
export function isFluid(width: number): boolean { return width == FILL || width <= -1000 }

/** Las columnas de un ancho cuando hay `room`; -1 si es el del contenido. */
export function columnsFor(width: number, room: number): number {
    if (width >= 0) { return width }
    if (width == FILL) { return Math.max(0, room) }
    return width <= -1000 ? Math.max(0, Math.floor(room * (-1000 - width) / 100)) : -1
}
