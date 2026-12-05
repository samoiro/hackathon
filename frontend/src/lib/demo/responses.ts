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
import { demoId } from '@/lib/demo/demo'

// 로컬 서버에서 각 가게 분석을 열었을 때의 실제 응답을 그대로 저장했다(가까운 장소는 5곳만)
const DATA: Record<string, { analysis: unknown; areas: unknown }> = {
  'demo-gukbap': { analysis: analysisGukbap, areas: areasGukbap },
  'demo-cafe': { analysis: analysisCafe, areas: areasCafe },
}
const cityDataByArea: Record<string, unknown> = cityData
const CITY_DATA = '/api/seoul/city-data/'

function find(id: string, method: string, path: string): unknown {
  const data = DATA[id]
  if (!data) return undefined
  if (method === 'get' && path === `/api/analysis/${id}`) return data.analysis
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
