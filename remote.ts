// Usar desde este terminal un programa de otro equipo (el que hace `serve` con `terminal`).
//
//   import { attach } from "easy-ui/remote"
//   const problem = await attach("https://mi.servidor", clave, () => {})
//   printError(problem)          // solo si no ha podido conectar

export { attach, useRecorder, sendAudio } from "./lib/tui/attach"
