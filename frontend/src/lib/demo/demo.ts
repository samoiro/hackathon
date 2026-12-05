import { readLastBriefing } from '@/lib/dashboard/todos'
import type { SalesType } from '@/types/onboarding'
import type { InterestItems, StoreLocation } from '@/types/search'

// 예시 화면: 서버를 내려 둔 동안에도 대시보드를 둘러볼 수 있게, 저장해 둔 분석(2026.12.6)을 보여준다
// store·industry·salesType·items는 가게 정보 화면에 채워 넣을 값(저장한 분석의 store와 같다)
export const DEMOS = [
  {
    id: 'demo-gukbap',
    label: '이문설농탕 · 한식',
    store: {
      name: '이문설농탕',
      // 좌표는 가게 부근 값이다. 예시 화면은 좌표를 서버에 보내지 않는다
      address: {
        road: '서울 종로구 우정국로 38-13',
        jibun: '',
        latitude: 37.5718,
        longitude: 126.9853,
      },
    },
    industry: { id: 3, label: '음식점 · 한식·국밥', name: '한식·국밥' },
    salesType: 'BOTH',
    items: {
      raw: [
        { id: 1, name: '쌀' },
        { id: 112, name: '돼지' },
        { id: 26, name: '파' },
      ],
      sub: [
        { id: 72, name: '국물 포장 용기' },
        { id: 5, name: '배달 봉투' },
      ],
    },
  },
  {
    id: 'demo-cafe',
    label: '학림다방 · 카페',
    store: {
      name: '학림다방',
      address: {
        road: '서울 종로구 대학로 119',
        jibun: '',
        latitude: 37.581950218926636,
        longitude: 127.00165744513413,
      },
    },
    industry: { id: 1, label: '음식점 · 카페', name: '카페' },
    salesType: 'STORE',
    items: {
      raw: [
        { id: 117, name: '우유' },
        { id: 247, name: '딸기' },
        { id: 45, name: '바나나' },
      ],
      sub: [
        { id: 45, name: '테이크아웃 컵' },
        { id: 47, name: '빨대' },
      ],
    },
  },
] satisfies {
  id: string
  label: string
  store: StoreLocation
  industry: { id: number; label: string; name: string }
  salesType: SalesType
  items: InterestItems
}[]

// 분석 진행 화면과 대시보드가 id를 고르는 규칙(주소의 id, 대시보드는 없으면 마지막 브리핑)과 같게 판단한다
export function demoId(): string | undefined {
  const { pathname, search } = location
  if (pathname !== '/briefing' && pathname !== '/dashboard') return undefined
  const id =
    new URLSearchParams(search).get('id') ??
    (pathname === '/dashboard' ? readLastBriefing() : '')
  return DEMOS.some((demo) => demo.id === id) ? id : undefined
}
