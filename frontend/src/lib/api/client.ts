import axios from 'axios'
import { demoId } from '@/lib/demo/demo'

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 10_000,
})

// 예시 화면에서는 서버 대신 저장해 둔 응답을 쓴다. 응답 파일은 예시를 열 때만 내려받는다
apiClient.interceptors.request.use(async (config) => {
  if (demoId())
    config.adapter = (await import('@/lib/demo/responses')).demoResponse
  return config
})
