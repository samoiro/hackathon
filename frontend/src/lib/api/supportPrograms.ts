import { useQuery } from '@tanstack/react-query'
import { supportPrograms } from '@/lib/api/generated'

// 마감 임박 지원사업. 지원사업 카드와 상단 '이번 주 중요한 변화'가 같은 캐시를 쓴다
export const useSupportPrograms = () =>
  useQuery({
    queryKey: ['support-programs'],
    queryFn: async ({ signal }) =>
      (await supportPrograms({ signal, throwOnError: true })).data,
    retry: false,
  })
