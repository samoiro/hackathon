import {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import analysisCafe from '@/lib/demo/data/analysis-cafe.json'
import analysisGukbap from '@/lib/demo/data/analysis-gukbap.json'
import areasCafe from '@/lib/demo/data/areas-cafe.json'
import areasGukbap from '@/lib/demo/data/areas-gukbap.json'
import cityData from '@/lib/demo/data/city-data.json'
import supportPrograms from '@/lib/demo/data/support-programs.json'
import { DEMOS, demoId } from '@/lib/demo/demo'

// 로컬 서버에서 각 가게 분석을 열었을 때의 실제 응답을 그대로 저장했다(가까운 장소는 5곳만)
const DATA: Record<string, { analysis: typeof analysisCafe; areas: unknown }> =
  {
    'demo-gukbap': { analysis: analysisGukbap, areas: areasGukbap },
    'demo-cafe': { analysis: analysisCafe, areas: areasCafe },
  }
// 가게 정보 화면에 채우는 예시 값(DEMOS)이 저장한 분석의 가게 정보와 같은지 개발 중에 확인한다
if (import.meta.env.DEV)
  for (const demo of DEMOS) {
    const { store } = DATA[demo.id].analysis
    console.assert(
      JSON.stringify([
        store.name,
        store.roadAddress,
        store.industry.id,
        `${store.industry.category} · ${store.industry.name}`,
        store.operationType,
        store.ingredients,
        store.supplies,
      ]) ===
        JSON.stringify([
          demo.store.name,
          demo.store.address.road,
          demo.industry.id,
          demo.industry.label,
          demo.salesType,
          demo.items.raw,
          demo.items.sub,
        ]),
      `예시 값(DEMOS)이 저장한 분석과 달라요: ${demo.id}`,
    )
  }
const cityDataByArea: Record<string, unknown> = cityData
const CITY_DATA = '/api/seoul/city-data/'

// 분석 진행 화면에서는 단계가 하나씩 끝나는 것처럼 보여준다(실제 분석은 30초~1분, 예시는 약 5초)
const STEP_MS = 1200
const started = new Map<string, number>()

function progress(id: string, analysis: typeof analysisCafe) {
  if (location.pathname !== '/briefing') return analysis
  const start = started.get(id) ?? Date.now()
  started.set(id, start)
  const done = Math.floor((Date.now() - start) / STEP_MS)
  if (done >= analysis.steps.length) {
    started.delete(id)
    return analysis
  }
  return {
    ...analysis,
    status: 'RUNNING',
    briefing: null,
    steps: analysis.steps.map((step, index) => ({
      ...step,
      status: index < done ? 'DONE' : index === done ? 'RUNNING' : 'WAITING',
    })),
  }
}

function find(id: string, method: string, path: string): unknown {
  const data = DATA[id]
  if (!data) return undefined
  if (method === 'get' && path === `/api/analysis/${id}`)
    return progress(id, data.analysis)
  if (method === 'get' && path === '/api/areas') return data.areas
  if (method === 'get' && path === '/api/support-programs')
    return supportPrograms
  if (method === 'get' && path.startsWith(CITY_DATA))
    return cityDataByArea[decodeURIComponent(path.slice(CITY_DATA.length))]
  // 도움돼요·해당 없어요는 이 기기 저장만 하고 서버에는 보내지 않는다
  if (method === 'post' && path === `/api/analysis/${id}/feedback`) return ''
  return undefined
}

// axios adapter: 서버 대신 저장한 응답을 돌려주고, 없는 요청(새 분석 등)은 실패로 돌려준다
export function demoResponse(
  config: InternalAxiosRequestConfig,
): Promise<AxiosResponse> {
  const path = new URL(config.url ?? '', location.origin).pathname
  const data = find(demoId() ?? '', config.method ?? 'get', path)
  if (data === undefined)
    return Promise.reject(
      new AxiosError(
        '예시 화면에서는 쓸 수 없는 기능이에요.',
        AxiosError.ERR_NOT_SUPPORT,
        config,
      ),
    )
  return Promise.resolve({
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config,
  })
}
