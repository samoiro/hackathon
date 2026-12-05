import { Alert, Button, Card, Tag } from 'antd'
import dayjs from 'dayjs'
import { useId, useState } from 'react'
import {
  LuChevronDown,
  LuChevronRight,
  LuChevronUp,
  LuInfo,
  LuCalendarCheck,
  LuCalendarX,
} from 'react-icons/lu'
import EmptyState from '@/components/common/EmptyState'
import PriceChange from '@/components/dashboard/PriceChange'
import PriceTrendChart from '@/components/dashboard/PriceTrendChart'
import RecommendationList from '@/components/dashboard/RecommendationList'
import ItemEditModal from '@/components/items/ItemEditModal'
import {
  PRICE_STAGE_STYLE,
  STAGE_FROM_API,
  byImportance,
  stageOf,
} from '@/lib/price/priceStage'
import type {
  IngredientPriceResponse,
  AnalysisResponse,
  BriefingResponse,
} from '@/lib/api/generated'
import type { InterestItems } from '@/types/search'

const weekLabels = ['4주 전', '3주 전', '2주 전', '1주 전', '기준일']

type StageStyle = NonNullable<ReturnType<typeof stageOf>>

function StageChip({
  stage,
  className = '',
}: {
  stage: StageStyle
  className?: string
}) {
  return (
    <span
      className={`inline-flex min-h-6 shrink-0 items-center rounded-full px-2 text-tag font-semibold whitespace-nowrap ${stage.chip} ${className}`}
    >
      {stage.label}
    </span>
  )
}

const SCALE: {
  value: NonNullable<IngredientPriceResponse['priceStage']>
  bar: string
}[] = [
  { value: 'SEVERE_LOW', bar: 'bg-stage-fall-3' },
  { value: 'ALERT_LOW', bar: 'bg-stage-fall-2' },
  { value: 'WATCH_LOW', bar: 'bg-stage-fall-2/40' },
  { value: 'STABLE', bar: 'bg-line-strong' },
  { value: 'WATCH_HIGH', bar: 'bg-stage-rise-2/40' },
  { value: 'ALERT_HIGH', bar: 'bg-stage-rise-2' },
  { value: 'SEVERE_HIGH', bar: 'bg-stage-rise-3' },
]

// 7단계 가격 막대(피드백 반영안). 지금 단계는 막대가 두껍고 이름이 굵다
function StageScale({
  current,
}: {
  current: NonNullable<IngredientPriceResponse['priceStage']>
}) {
  return (
    <div className="mt-4">
      <p className="text-tag font-semibold">가격 단계 · 4주 변동률 기준</p>
      <ol className="mt-2 grid grid-cols-7 gap-1">
        {SCALE.map(({ value, bar }) => {
          const active = value === current
          const label = PRICE_STAGE_STYLE[STAGE_FROM_API[value]].label
          return (
            <li
              key={value}
              aria-current={active ? 'true' : undefined}
              className="flex flex-col items-center gap-1 text-center"
            >
              <span
                className={`block w-full rounded-full ${bar} ${active ? 'h-2.5' : 'h-1.5 opacity-80'}`}
              />
              <span
                className={`text-tag ${active ? 'font-bold text-fg' : 'text-muted'}`}
              >
                {label}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

// 원자재 묶음 맨 위 한 줄: 지금 먼저 볼 품목이 무엇인지
function priceSummary(ranked: IngredientPriceResponse[]) {
  const notable = ranked.filter((item) => (stageOf(item)?.severity ?? 0) >= 2)
  if (notable.length === 1)
    return `${notable[0].name} 가격이 ${stageOf(notable[0])?.verdict}.`
  if (notable.length > 1)
    return `${notable.map(({ name }) => name).join('·')} 가격이 평소와 많이 달라요. 먼저 확인해 보세요.`
  if (ranked.some((item) => stageOf(item)?.severity === 1))
    return '크게 달라진 품목은 없어요. 조금씩 움직이는 품목만 지켜보면 돼요.'
  return '모든 원자재가 평소 가격 범위예요.'
}

export default function PriceSection({
  analysis,
  briefing,
  onSave,
  saving,
  saveFailed,
}: {
  analysis: AnalysisResponse
  briefing: BriefingResponse
  onSave: (items: InterestItems) => void
  saving: boolean
  saveFailed: boolean
}) {
  const [editOpen, setEditOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<number>()
  const { ingredients, supplies, suggestions } = briefing
  // 평소와 많이 다른 품목을 앞에 두고, 처음에는 그 품목을 펼쳐 둔다
  const ranked = byImportance(ingredients)
  const selected =
    ranked.find((item) => item.itemId === selectedId) ?? ranked[0]
  const trend =
    selected?.weeklyPrices?.map((price, index) => ({
      price: typeof price === 'number' ? price : null,
      week: weekLabels[index] ?? '',
    })) ?? []
  const stage = selected && stageOf(selected)
  const [chartOpen, setChartOpen] = useState(false)
  const chartId = useId()
  // 강추는 상단 '먼저 할 일'과 할 일 위젯에 이미 있어 여기서는 뺀다
  const others = suggestions.filter(({ recommended }) => !recommended)
  const raw = others.filter(({ category }) => category === 'INGREDIENT')
  const sub = others.filter(({ category }) => category === 'SUPPLY')
  const items = {
    raw: analysis.store.ingredients,
    sub: analysis.store.supplies,
  }

  return (
    <Card id="prices">
      <section aria-labelledby="prices-heading">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 id="prices-heading" className="text-card">
              관심 품목 가격
            </h2>
            <p className="mt-1 text-caption text-muted">
              한국농수산식품유통공사
              {ingredients[0]?.baseDate &&
                ` · ${dayjs(ingredients[0].baseDate).format('M.D')} 기준`}
            </p>
          </div>
          <Button
            type="link"
            aria-haspopup="dialog"
            className="h-auto p-0 font-semibold"
            onClick={() => setEditOpen(true)}
          >
            품목 설정 <LuChevronRight aria-hidden />
          </Button>
        </div>
        {!ingredients.length && !supplies.length && (
          <div className="mt-4">
            <EmptyState
              title="아직 고른 품목이 없어요."
              description="품목 설정에서 원자재와 부자재를 골라 주세요."
            />
          </div>
        )}
        {selected && (
          <div className="mt-4">
            {/* 품목 타일로 원자재인 게 보여서 '원자재 · N' 제목 없이 판단 문장부터 둔다 */}
            <p className="text-body-strong">{priceSummary(ranked)}</p>
            <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-[minmax(0,180px)_minmax(0,1fr)]">
              {/* 모바일 390 기준 기본 글자에서 3칸 한 줄(screen.md). 최소 너비가 rem이라 글자를 키우면 2칸으로 줄어든다 */}
              <div
                role="group"
                aria-label="가격을 볼 원자재"
                className="grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-2 lg:flex lg:flex-col"
              >
                {ranked.map((item) => {
                  const itemStage = stageOf(item)
                  return (
                    <button
                      type="button"
                      key={item.itemId}
                      aria-pressed={item.itemId === selected.itemId}
                      onClick={() => setSelectedId(item.itemId)}
                      className="grid min-w-0 cursor-pointer content-start gap-1 rounded-xl border border-line-strong bg-surface p-3 text-left aria-pressed:border-primary-700 aria-pressed:bg-primary-50 aria-pressed:ring-1 aria-pressed:ring-primary-700"
                    >
                      <span className="flex items-start justify-between gap-1">
                        <span className="text-item">{item.name}</span>
                        {itemStage && (
                          <StageChip
                            stage={itemStage}
                            className="max-lg:hidden"
                          />
                        )}
                      </span>
                      <span className="flex items-center gap-1 text-body-strong">
                        <span className="text-caption text-muted max-lg:hidden">
                          4주
                        </span>
                        <PriceChange
                          change={item.change4w}
                          ink={itemStage?.inkClass}
                        />
                      </span>
                      {item.price != null && (
                        <span className="text-tag text-muted max-lg:hidden">
                          {item.unit} {item.price.toLocaleString()}원
                        </span>
                      )}
                      {itemStage && (
                        <StageChip
                          stage={itemStage}
                          className="justify-self-start lg:hidden"
                        />
                      )}
                    </button>
                  )
                })}
              </div>

              <div className="min-w-0 rounded-xl border border-divider p-4 lg:p-5">
                <p className="text-caption text-muted">
                  {[selected.name, selected.grade, selected.unit]
                    .filter(Boolean)
                    .join(' · ')}{' '}
                  기준
                </p>
                {/* 품목을 바꾸면 판단과 새 가격을 낭독기에 알려준다 */}
                <div aria-live="polite">
                  {stage && (
                    <div className={`mt-3 rounded-xl p-4 ${stage.tone}`}>
                      <p className="text-item">
                        <span className="sr-only">{selected.name} </span>
                        {stage.verdict}
                      </p>
                      <p className="mt-1 text-caption">{stage.advice}</p>
                    </div>
                  )}
                  {selected.price != null ? (
                    <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-2">
                      <dt className="text-caption text-muted">4주 전보다</dt>
                      <dd className="text-body-strong">
                        <PriceChange
                          change={selected.change4w}
                          ink={stage?.inkClass}
                          amount
                        />
                        {(selected.consecutiveWeeks ?? 0) >= 2 &&
                          selected.change4w &&
                          selected.change4w.amount !== 0 && (
                            <span className="text-caption text-muted">
                              {' '}
                              · {selected.consecutiveWeeks}주 연속{' '}
                              {selected.change4w.amount > 0 ? '상승' : '하락'}
                            </span>
                          )}
                      </dd>
                      <dt className="text-caption text-muted">지난주보다</dt>
                      <dd className="text-body">
                        <PriceChange change={selected.change1w} amount />
                      </dd>
                      <dt className="text-caption text-muted">기준 가격</dt>
                      <dd className="text-body tabular-nums">
                        {selected.unit} {selected.price.toLocaleString()}원
                      </dd>
                    </dl>
                  ) : (
                    <p className="mt-3 flex items-center gap-2 text-caption text-muted">
                      <LuCalendarX aria-hidden className="shrink-0" />이 품목의
                      기준일 가격 자료가 없어요.
                    </p>
                  )}
                </div>
                {/* 모바일은 단계 이름이 배지에 있으니 7칸 막대는 추이 그래프를 펼칠 때 함께 보여준다 */}
                {selected.priceStage && (
                  <div className={chartOpen ? '' : 'max-lg:hidden'}>
                    <StageScale current={selected.priceStage} />
                  </div>
                )}
                {trend.some(({ price }) => price !== null) && (
                  <>
                    <Button
                      block
                      className="mt-3"
                      aria-expanded={chartOpen}
                      aria-controls={chartId}
                      icon={
                        chartOpen ? (
                          <LuChevronUp aria-hidden />
                        ) : (
                          <LuChevronDown aria-hidden />
                        )
                      }
                      iconPlacement="end"
                      onClick={() => setChartOpen((open) => !open)}
                    >
                      4주 추이 그래프 {chartOpen ? '접기' : '펼치기'}
                    </Button>
                    {chartOpen && (
                      <div id={chartId} className="reveal">
                        <PriceTrendChart
                          data={trend}
                          color={stage?.ink ?? 'var(--color-muted)'}
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}
        {supplies.length > 0 && (
          <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-2">
            <h3 className="text-body-strong">부자재</h3>
            {supplies
              .filter((item) => item.prepareBy || item.demand)
              .map((item) => (
                <div key={item.itemId} className="rounded-xl bg-canvas p-4">
                  <p className="text-item">
                    {item.name}{' '}
                    {item.demand && (
                      <Tag color="warning">
                        {item.demand === 'DOWN' ? '수요 감소' : '수요 높음'}
                      </Tag>
                    )}
                  </p>
                  {item.prepareBy && (
                    <p className="mt-1 text-caption text-muted">
                      {[
                        item.triggerLabel &&
                          `${item.triggerLabel} ${item.leadDays ?? ''}일 전까지`.replace(
                            ' 일',
                            '일',
                          ),
                        dayjs(item.prepareBy).format('M.D(ddd)'),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                </div>
              ))}
            {/* 이번 주에 걸린 준비 기준(한파·명절 등)이 없는 부자재는 카드 대신 한 줄로 모은다. 자료가 없는 게 아니다 */}
            {supplies.some((item) => !item.prepareBy && !item.demand) && (
              <p className="flex items-center gap-2 text-caption text-muted">
                <LuCalendarCheck aria-hidden className="shrink-0" />
                이번 주는 따로 준비할 때가 아니에요 ·{' '}
                {supplies
                  .filter((item) => !item.prepareBy && !item.demand)
                  .map(({ name }) => name)
                  .join(', ')}
              </p>
            )}
          </div>
        )}
        {(raw.length > 0 || sub.length > 0) && (
          // 원자재·부자재가 둘 다 있을 때만 PC에서 두 칸으로 나누고, 하나면 너비를 다 쓴다
          <div
            className={`mt-6 grid grid-cols-[minmax(0,1fr)] gap-3 ${raw.length > 0 && sub.length > 0 ? 'lg:grid-cols-2' : ''}`}
          >
            {raw.length > 0 && (
              <RecommendationList
                analysisId={analysis.analysisId}
                title="원자재 추천 할 일"
                tag="원자재"
                items={raw}
              />
            )}
            {sub.length > 0 && (
              <RecommendationList
                analysisId={analysis.analysisId}
                title="부자재 추천 할 일"
                tag="부자재"
                items={sub}
              />
            )}
          </div>
        )}
        {ingredients.length > 0 && (
          <p className="mt-4 flex items-center gap-2 text-caption text-muted">
            <LuInfo aria-hidden className="shrink-0" />
            조사 가격은 실제 매입가와 다를 수 있어요.
          </p>
        )}
      </section>
      <ItemEditModal
        open={editOpen}
        items={items}
        onClose={() => setEditOpen(false)}
        onSave={onSave}
        saving={saving}
      >
        {saveFailed && (
          <Alert
            type="error"
            showIcon
            title="바뀐 품목으로 새 분석을 시작하지 못했어요."
          />
        )}
      </ItemEditModal>
    </Card>
  )
}
