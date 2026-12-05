import { createContext, useContext } from 'react'
import type { Todo, TodoTag } from '@/types/todo'

export const TODO_LIMIT = 12

type TodoContextValue = {
  todos: Todo[]
  add: (todo: Todo) => void
  remove: (id: string) => void
  // 해당 없어요: 강추도 목록에서 뺀다
  dismiss: (id: string) => void
  toggleDone: (id: string) => void
}

export const TodoContext = createContext<TodoContextValue | null>(null)

// 추천 할 일(담기)과 오늘 확인할 일(체크·지우기)이 같은 목록을 본다
export function useTodos(): TodoContextValue {
  const value = useContext(TodoContext)
  if (!value) throw new Error('useTodos는 TodoProvider 안에서만 쓸 수 있어요')
  return value
}

const TODOS_KEY = 'samoiro:todos'
const LAST_BRIEFING_KEY = 'samoiro:last-briefing'
const TAGS: TodoTag[] = ['행사', '원자재', '부자재']

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const isTodo = (value: unknown): value is Todo =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.title === 'string' &&
  TAGS.some((tag) => tag === value.tag) &&
  (value.dueDate === undefined || typeof value.dueDate === 'string') &&
  (value.reason === undefined || typeof value.reason === 'string')

// 새로 고치거나 다시 들어와도 체크와 직접 담은 일이 남도록 마지막 브리핑 하나의 목록만 이 기기에 둔다
// shortcut: 마지막 브리핑 하나만 기억한다. 할 일 저장 API가 생기면 서버 목록으로 바꾼다
export function loadTodos(analysisId: string, strong: Todo[]): Todo[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(TODOS_KEY) ?? 'null')
    if (!isRecord(saved) || saved.analysisId !== analysisId) return strong
    const done = new Set(
      Array.isArray(saved.done)
        ? saved.done.filter((id): id is string => typeof id === 'string')
        : [],
    )
    const added = Array.isArray(saved.added)
      ? saved.added.filter(isTodo).map((todo) => ({ ...todo, strong: false }))
      : []
    return [...strong, ...added]
      .filter(
        (todo, index, all) =>
          all.findIndex(({ id }) => id === todo.id) === index,
      )
      .slice(0, TODO_LIMIT)
      .map((todo) => ({ ...todo, done: done.has(todo.id) }))
  } catch {
    return strong
  }
}

export function saveTodos(analysisId: string, todos: Todo[]): void {
  try {
    localStorage.setItem(
      TODOS_KEY,
      JSON.stringify({
        analysisId,
        done: todos.filter((todo) => todo.done).map(({ id }) => id),
        added: todos
          .filter((todo) => !todo.strong)
          .map(({ id, title, tag, reason, dueDate }) => ({
            id,
            title,
            tag,
            reason,
            dueDate,
          })),
      }),
    )
  } catch {
    // 저장하지 못해도 이번 방문 동안은 화면의 목록이 그대로 남는다
  }
}

// 주소창에 id 없이 대시보드를 열거나 입력 화면에 돌아와도 마지막 브리핑으로 갈 수 있게 한다
export function readLastBriefing(): string {
  try {
    return localStorage.getItem(LAST_BRIEFING_KEY) ?? ''
  } catch {
    return ''
  }
}

export function saveLastBriefing(id: string): void {
  try {
    localStorage.setItem(LAST_BRIEFING_KEY, id)
  } catch {
    // 저장하지 못하면 이번 방문 동안만 주소의 id로 브리핑을 연다
  }
}
