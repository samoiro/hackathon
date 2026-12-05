import type { IngredientPriceResponse } from '@/lib/api/generated'
import type { PriceStage } from '@/types/price'

type ApiStage = NonNullable<IngredientPriceResponse['priceStage']>

type StageStyle = {
  label: string
  // 심각·경계는 채운 배지 + 흰 글자, 주의·안정은 옅은 배지 + 진한 글자
  chip: string
  // 차트 선 색과 수치 글자색
  ink: string
  inkClass: string
  // 판단 상자: 옅은 바탕 + 진한 글자 (배지와 같은 색 계열)
  tone: string
  // 사장님이 알아야 할 한 줄과 할 일. 매입하는 쪽이라 내림은 기회, 오름은 대비할 일이다
  verdict: string
  advice: string
  // 안정에서 몇 단계 떨어졌는지 (0 안정 ~ 3 심각). 중요한 품목을 앞에 둘 때 쓴다
  severity: number
}

const RISE = {
  ink: 'var(--color-stage-rise-ink)',
  inkClass: 'text-stage-rise-ink',
  tone: 'bg-stage-rise-1 text-stage-rise-ink',
}
const FALL = {
  ink: 'var(--color-stage-fall-ink)',
  inkClass: 'text-stage-fall-ink',
  tone: 'bg-stage-fall-1 text-stage-fall-ink',
}

export const PRICE_STAGE_STYLE: Record<PriceStage, StageStyle> = {
  RISE_SEVERE: {
    ...RISE,
    label: '상승 심각',
    chip: 'bg-stage-rise-3 text-on-stage',
    verdict: '평소보다 크게 올랐어요',
    advice: '주문량을 줄이거나 대체 재료를 알아보세요.',
    severity: 3,
  },
  RISE_ALERT: {
    ...RISE,
    label: '상승 경계',
    chip: 'bg-stage-rise-2 text-on-stage',
    verdict: '평소보다 많이 올랐어요',
    advice: '다음 발주 전에 주문량을 다시 확인하세요.',
    severity: 2,
  },
  RISE_CAUTION: {
    ...RISE,
    label: '상승 주의',
    chip: 'bg-stage-rise-1 text-stage-rise-ink',
    verdict: '조금 오르는 중이에요',
    advice: '가격을 지켜보면서 평소대로 주문하세요.',
    severity: 1,
  },
  STABLE: {
    label: '안정',
    chip: 'bg-stage-flat text-stage-flat-ink',
    ink: 'var(--color-stage-flat-ink)',
    inkClass: 'text-stage-flat-ink',
    tone: 'bg-stage-flat text-stage-flat-ink',
    verdict: '평소 가격 범위예요',
    advice: '평소대로 주문하면 돼요.',
    severity: 0,
  },
  FALL_CAUTION: {
    ...FALL,
    label: '하락 주의',
    chip: 'bg-stage-fall-1 text-stage-fall-ink',
    verdict: '조금 내리는 중이에요',
    advice: '평소대로 주문하면 돼요.',
    severity: 1,
  },
  FALL_ALERT: {
    ...FALL,
    label: '하락 경계',
    chip: 'bg-stage-fall-2 text-on-stage',
    verdict: '평소보다 많이 내렸어요',
    advice: '보관할 수 있다면 조금 넉넉히 사 두기 좋아요.',
    severity: 2,
  },
  FALL_SEVERE: {
    ...FALL,
    label: '하락 심각',
    chip: 'bg-stage-fall-3 text-on-stage',
    verdict: '평소보다 크게 내렸어요',
    advice: '보관할 수 있다면 넉넉히 사 두기 좋은 때예요.',
    severity: 3,
  },
}

export const STAGE_FROM_API: Record<ApiStage, PriceStage> = {
  SEVERE_HIGH: 'RISE_SEVERE',
  ALERT_HIGH: 'RISE_ALERT',
  WATCH_HIGH: 'RISE_CAUTION',
  STABLE: 'STABLE',
  WATCH_LOW: 'FALL_CAUTION',
  ALERT_LOW: 'FALL_ALERT',
  SEVERE_LOW: 'FALL_SEVERE',
}

export const stageOf = (item: IngredientPriceResponse) =>
  item.priceStage
    ? PRICE_STAGE_STYLE[STAGE_FROM_API[item.priceStage]]
    : undefined

// 평소와 많이 다른 품목을 앞으로. 단계가 같으면 원래 순서를 지킨다(Array.sort는 안정 정렬)
export const byImportance = (items: IngredientPriceResponse[]) =>
  [...items].sort(
    (a, b) => (stageOf(b)?.severity ?? -1) - (stageOf(a)?.severity ?? -1),
  )
