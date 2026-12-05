import { TbTriangleFilled, TbTriangleInvertedFilled } from 'react-icons/tb'
import type { PriceChange as Change } from '@/lib/api/generated'

// 변동 표시: 방향은 삼각형 모양과 낭독 이름으로, 색은 가격 단계(ink)로 보여준다.
// 한 품목 안에서는 단계 색 한 계열만 쓰고, 단계의 근거가 아닌 변동(1주)은 ink 없이 무채색으로 둔다
export default function PriceChange({
  change,
  ink = 'text-fg',
  amount = false,
}: {
  change?: Change
  ink?: string
  amount?: boolean
}) {
  if (!change || change.amount === 0)
    return <span className={'text-muted'}>변동 없음</span>
  const up = change.amount > 0
  const Mark = up ? TbTriangleFilled : TbTriangleInvertedFilled
  const percent = `${Math.abs(change.percent)}%`
  return (
    <span
      className={`inline-flex items-center gap-x-1 whitespace-nowrap tabular-nums ${ink}`}
    >
      <Mark
        role="img"
        aria-label={up ? '상승' : '하락'}
        className="size-[0.8em]"
      />
      {amount
        ? `${Math.abs(change.amount).toLocaleString()}원 (${percent})`
        : percent}
    </span>
  )
}
