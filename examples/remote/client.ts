import { attach, sendAudio, useRecorder } from "easy-ui/remote"
import { argument, argumentCount, exitProcess } from "estatic:process"

// Sin micrófono de verdad: un segundo de silencio.
useRecorder((action: string): void => {
    if (action != "start") { return }
    sendAudio("listening", "")
    sendAudio("done", "RIFF" + " ".repeat(40) + " ".repeat(32000))
})

async function run(): Promise<void> {
    printError(await attach(argument(1), argument(2), () => {}))
    exitProcess(1)
}
if (argumentCount() < 3) { printError("uso: client <dirección> <clave>") } else { run() }
