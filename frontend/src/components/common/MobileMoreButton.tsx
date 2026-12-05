import { Button } from 'antd'
import { LuChevronDown, LuChevronUp } from 'react-icons/lu'
import { MOBILE_PREVIEW } from '@/lib/display/mobilePreview'

// 모바일 긴 목록의 '더 보기'. PC는 목록을 전부 보여주므로 버튼도 없다
export default function MobileMoreButton({
  total,
  expanded,
  onToggle,
  controls,
}: {
  total: number
  expanded: boolean
  onToggle: () => void
  controls: string
}) {
  const hidden = total - MOBILE_PREVIEW
  if (hidden <= 0) return null
  return (
    <Button
      block
      className="mt-2 lg:hidden"
      aria-expanded={expanded}
      aria-controls={controls}
      icon={
        expanded ? <LuChevronUp aria-hidden /> : <LuChevronDown aria-hidden />
      }
      iconPlacement="end"
      onClick={onToggle}
    >
      {expanded ? '접기' : `${hidden}개 더 보기`}
    </Button>
  )
}
