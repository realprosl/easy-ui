// easy-ui: componentes, estado y hooks para Estatic, sin atarse a una pantalla. Los
// componentes de una aplicación solo importan de aquí; al arrancar se elige el
// renderizador:
//
//   import { mount } from "easy-ui/tui"      // terminal
//   import { serve } from "easy-ui/html"     // web

// Motor
export { View, host, painted, padded } from "./lib/core/view"
export { Signal, Computed, signal, computed, effect, untracked } from "./lib/core/signal"
export { Store, createStore } from "./lib/core/store"
export { component, keepAlive, provide, useState, useSignal, useComputed, useStore, useRef, useEffect, useUnmount, useContext, useKey, usePaste, useFocus, useAnimation, resetFocus, useScreenSize, surface, useFiles, PastedFile, useAudio, AudioEvent } from "./lib/core/component"
export { setTheme, exit, go, listen, openUrl } from "./lib/core/engine"

// Estilos por pantalla y medidas
export { Style, Look, FILL, percent } from "./lib/style"

// Componentes
export * from "./lib/props"
export * from "./lib/components/text"
export * from "./lib/components/layout"
export * from "./lib/components/controls"
export * from "./lib/components/data"
export * from "./lib/components/labels"
export * from "./lib/components/frame"
export * from "./lib/components/dialogs"
export { CommandPalette, fuzzyFilter } from "./lib/components/palette"

// Tema, colores, teclado y medida de texto
export { theme, darkTheme, lightTheme, Theme, Variant, variantColor, variantBg } from "./lib/theme"
export { Color, BgColor } from "./lib/colors"
export { Key, isKey, keyLabel } from "./lib/keys"
export { Align, VAlign, visibleWidth, fitWidth, stripAnsi } from "./lib/ansi"
export { styleCodes } from "./lib/codes"
