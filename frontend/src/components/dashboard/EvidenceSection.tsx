import { Alert, Card } from 'antd'
import dayjs from 'dayjs'
import { LuClock } from 'react-icons/lu'
import type { SourceResponse } from '@/lib/api/generated'

export default function EvidenceSection({
  sources,
}: {
  sources: SourceResponse[]
}) {
  return (
    <Card>
      <section aria-labelledby="evidence-heading" className="@container">
        <h2 id="evidence-heading" className="text-card">
          어떤 근거를 확인했나요?
        </h2>
        {sources.length === 0 && (
          <p className="mt-4 text-caption text-muted">
            표시할 근거 자료가 없어요.
          </p>
        )}
        {/* 칸 수는 화면이 아니라 카드 너비로 정한다(오늘 확인할 일 패널을 펼치면 본문이 좁아진다).
            좁으면 줄 목록, 576px부터 2칸 상자, 960px부터 4칸 */}
        <ul className="mt-4 grid grid-cols-[minmax(0,1fr)] divide-y divide-divider @min-[36rem]:grid-cols-2 @min-[36rem]:gap-3 @min-[36rem]:divide-y-0 @min-[60rem]:grid-cols-4">
          {sources.map((source) => (
            <li
              key={`${source.provider}:${source.name}`}
              className="min-w-0 py-3 @min-[36rem]:rounded-xl @min-[36rem]:border @min-[36rem]:border-divider @min-[36rem]:p-4"
            >
              <p className="text-body-strong">{source.name}</p>
              <p className="mt-1 text-caption text-muted wrap-anywhere">
                {source.provider} · {source.updateCycle}
                {source.baseDate &&
                  ` · 기준 ${dayjs(source.baseDate).format('M.D')}`}
              </p>
              <p className="mt-2 flex items-center gap-2 text-caption text-muted">
                <LuClock aria-hidden className="shrink-0" />
                <span className="whitespace-nowrap">
                  확인 {dayjs(source.checkedAt).format('M.D HH:mm')}
                </span>
              </p>
            </li>
          ))}
        </ul>
        <Alert
          className="mt-4"
          type="warning"
          showIcon
          title="일정은 주최 측 사정으로 바뀔 수 있어요."
        />
      </section>
    </Card>
  )
}
