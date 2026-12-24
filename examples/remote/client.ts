import { attach } from "easy-ui/remote"
import { argument, argumentCount, exitProcess } from "estatic:process"

async function run(): Promise<void> {
    printError(await attach(argument(1), argument(2), () => {}))
    exitProcess(1)
}
if (argumentCount() < 3) { printError("uso: client <dirección> <clave>") } else { run() }
