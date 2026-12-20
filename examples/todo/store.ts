// Estado global de la app: lo leen y lo cambian los componentes sin props.
import { createStore } from "easy-ui/tui"

export interface Task { id: string; title: string; done: boolean }
export interface AppState { tasks: Task[]; next: number }

const none: Task[] = []
const initial: AppState = { tasks: none, next: 1 }
export const app = createStore<AppState>(initial)

export function addTask(title: string): void {
    app.update((s: AppState): AppState => {
        const task: Task = { id: `${s.next}`, title: title, done: false }
        return { tasks: [...s.tasks, task], next: s.next + 1 }
    })
}

export function toggleTask(id: string): void {
    app.update((s: AppState): AppState => ({
        tasks: s.tasks.map((t: Task): Task => ({ id: t.id, title: t.title, done: t.id == id ? !t.done : t.done })),
        next: s.next
    }))
}

export function removeTask(id: string): void {
    app.update((s: AppState): AppState => ({ tasks: s.tasks.filter((t: Task): boolean => t.id != id), next: s.next }))
}
