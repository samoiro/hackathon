import { readLastBriefing } from '@/lib/dashboard/todos'

// 예시 화면: 서버를 내려 둔 동안에도 대시보드를 둘러볼 수 있게, 저장해 둔 분석(2026.12.6)을 보여준다
export const DEMOS = [
  { id: 'demo-gukbap', label: '한식·국밥 · 이문설농탕' },
  { id: 'demo-cafe', label: '카페 · 학림다방' },
]

// 대시보드가 id를 고르는 규칙(주소의 id, 없으면 마지막 브리핑)과 같게 판단한다
export function demoId(): string | undefined {
  if (location.pathname !== '/dashboard') return undefined
  const id =
    new URLSearchParams(location.search).get('id') ?? readLastBriefing()
  return DEMOS.some((demo) => demo.id === id) ? id : undefined
}
