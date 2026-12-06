import { Button, Tag } from 'antd'
import { useEffect, useId, useRef, useState } from 'react'
import { LuChevronRight, LuChevronUp } from 'react-icons/lu'
import ResponsiveDialog from '@/components/common/ResponsiveDialog'
import WaveProgress from '@/components/common/WaveProgress'
import TodayChecklist from '@/components/dashboard/TodayChecklist'
import { useIsMobile } from '@/hooks/useIsMobile'
import { useTodos } from '@/lib/dashboard/todos'

// '오늘 확인할 일' 위젯. 모바일은 화면 아래 줄 + 시트(BI-MO-03).
// PC는 펼치면 오른쪽에 붙는 패널(내용은 그만큼 비켜 선다), 접으면 오른쪽 아래에 떠 있는 작은 카드다
export default function TodayChecklistBar({
  analysisId,
}: {
  analysisId: string
}) {
  const { todos } = useTodos()
  const mobile = useIsMobile()
  // 모바일 시트는 닫힌 채로 시작한다. PC 패널은 1280px부터 펼친 채로 시작한다(그보다 좁으면 내용 칸이 너무 좁아진다)
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState(
    () => window.matchMedia('(width >= 80rem)').matches,
  )
  const panelId = useId()
  // 패널 ↔ 카드로 바뀌면 버튼이 새로 그려져서, 직접 접고 편 경우에만 새 버튼으로 포커스를 옮긴다
  const toggleRef = useRef<HTMLButtonElement>(null)
  const refocus = useRef(false)
  useEffect(() => {
    if (!refocus.current) return
    refocus.current = false
    toggleRef.current?.focus()
  }, [expanded])
  const doneCount = todos.filter((todo) => todo.done).length
  const remaining = todos.length - doneCount

  const summary = (
    <div className="min-w-0 flex-1">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-body-strong">오늘 확인할 일</span>
        {remaining > 0 && <Tag color="warning">{remaining}건 남음</Tag>}
        <span className="text-caption text-muted">
          {doneCount} / {todos.length} 완료
        </span>
      </p>
      <WaveProgress
        percent={todos.length ? (doneCount / todos.length) * 100 : 0}
        showInfo={false}
        strokeColor="var(--color-aurora-500)"
        aria-label="오늘 할 일 진행률"
      />
    </div>
  )

  if (!mobile) {
    const toggle = (
      <Button
        ref={toggleRef}
        type={expanded ? 'default' : 'primary'}
        size="small"
        aria-expanded={expanded}
        aria-controls={expanded ? panelId : undefined}
        icon={
          expanded ? (
            <LuChevronRight aria-hidden />
          ) : (
            <LuChevronUp aria-hidden />
          )
        }
        iconPlacement="end"
        onClick={() => {
          refocus.current = true
          setExpanded((value) => !value)
        }}
      >
        {expanded ? '접기' : '열기'}
      </Button>
    )
    // 펼치면 오른쪽에 붙는 패널: 화면 전체(index.css)가 패널 너비만큼 비켜서 내용을 가리지 않는다
    if (expanded)
      return (
        <aside
          aria-label="오늘 확인할 일"
          data-checklist-docked
          className="fixed inset-y-0 right-0 z-10 flex w-96 flex-col border-l border-divider bg-surface"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              refocus.current = true
              setExpanded(false)
            }
          }}
        >
          <div className="flex items-center gap-4 border-b border-divider px-5 py-4">
            {summary}
            {toggle}
          </div>
          <div
            id={panelId}
            className="reveal min-h-0 flex-1 overflow-y-auto p-5"
          >
            <TodayChecklist analysisId={analysisId} />
          </div>
        </aside>
      )
    return (
      <aside
        aria-label="오늘 확인할 일"
        data-floating-widget
        // 다른 표면 위에 뜨는 카드라 그림자를 쓴다 (design.md 표면 규칙)
        className="fixed right-6 bottom-6 z-10 flex w-90 items-center gap-4 rounded-2xl border border-divider bg-surface px-4 py-3 shadow-lg"
      >
        {summary}
        {toggle}
      </aside>
    )
  }

  return (
    // 섹션 탭(sticky, z-[5])이 지나갈 때 위로 겹치지 않게 PC 막대와 같은 z-10을 준다
    <div className="sticky bottom-0 z-10 -mx-4 flex items-center gap-4 border-t border-divider bg-surface px-4 py-3">
      {summary}
      <Button
        type="primary"
        size="small"
        aria-haspopup="dialog"
        icon={<LuChevronUp aria-hidden />}
        iconPlacement="end"
        onClick={() => setOpen(true)}
      >
        열기
      </Button>
      <ResponsiveDialog
        open={open}
        onClose={() => setOpen(false)}
        title="오늘 확인할 일"
        footer={
          <Button type="primary" onClick={() => setOpen(false)}>
            확인
          </Button>
        }
      >
        <TodayChecklist analysisId={analysisId} />
      </ResponsiveDialog>
    </div>
  )
}
