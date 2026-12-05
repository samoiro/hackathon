import { Button, Checkbox } from 'antd'
import dayjs from 'dayjs'
import type { ReactNode } from 'react'
import type { IconType } from 'react-icons'
import {
  LuCalendarDays,
  LuChevronRight,
  LuCloudRain,
  LuGift,
  LuHandCoins,
  LuRefreshCw,
  LuTrendingUp,
  LuTriangleAlert,
} from 'react-icons/lu'
import PriceChange from '@/components/dashboard/PriceChange'
import { useSupportPrograms } from '@/lib/api/supportPrograms'
import { useTodos } from '@/lib/dashboard/todos'
import { byImportance, stageOf } from '@/lib/price/priceStage'
import type { AnalysisResponse, BriefingResponse } from '@/lib/api/generated'

type Change = {
  icon: IconType
  href: string
  title: ReactNode
  source: string
}

const md = (date?: string) => (date ? dayjs(date).format('M.D') : '')

// 상단에 보여줄 변화 수. 더 많으면 급한 순서(아래 changes에 넣는 순서)로 자른다
const MAX_CHANGES = 3
// 이 안에 마감하는 지원사업, 이 안에 시작하는 기념일·시즌만 '중요한 변화'로 올린다
const SUPPORT_DAYS = 7
const SEASON_DAYS = 21

const IMPACT_LABEL: Record<
  NonNullable<BriefingResponse['weather']>['impacts'][number],
  string
> = {
  RAIN_SNOW: '비·눈',
  HEAVY_SNOW: '많은 눈',
  COLD_WAVE: '한파',
  HEATWAVE: '폭염',
  STRONG_WIND: '강풍',
  FINE_DUST: '미세먼지',
  WARNING: '기상특보',
}

// 기준일에서 며칠 뒤인지 사람 말로 (오늘·내일·모레, 그 뒤는 날짜)
const dayWord = (date: string, base: dayjs.Dayjs) =>
  ['오늘', '내일', '모레'][dayjs(date).startOf('day').diff(base, 'day')] ??
  dayjs(date).format('M.D(ddd)')

// 상단 강조 블록(피드백 반영안): 왼쪽 '이번 주 중요한 변화', 오른쪽 '먼저 할 일 3개'.
// 변화는 행사·가격·날씨(부자재) 근거에서 한 줄씩, 없는 근거는 줄을 뺀다
export default function DashboardHero({
  analysis,
  briefing,
  refresh,
}: {
  analysis: AnalysisResponse
  briefing: BriefingResponse
  // 기준 시각 옆 '새로 받기': 같은 가게 정보로 오늘 기준 브리핑을 다시 만든다
  refresh?: { onClick: () => void; loading: boolean; disabled: boolean }
}) {
  const { todos, toggleDone } = useTodos()
  const strong = todos.filter((todo) => todo.strong)
  const remaining = todos.filter((todo) => !todo.done).length
  const [event, nextEvent] = briefing.events
  // 가격은 평소와 가장 많이 다른 품목 하나를 그 판단 문장으로 보여준다. 평소 범위(안정)는 변화가 아니다
  const price = byImportance(briefing.ingredients).find(
    (item) => (stageOf(item)?.severity ?? 0) > 0 && item.change4w,
  )
  const priceStage = price && stageOf(price)
  const supply = briefing.suggestions.find((item) => item.category === 'SUPPLY')

  const base = dayjs(analysis.baseTime).startOf('day')
  const weather = briefing.weather
  const impact = weather?.impactStarts[0]
  // 영향 날씨가 시작하는 날의 예보 중 강수 확률이 가장 높은 것
  const impactForecast = impact
    ? weather?.forecasts
        .filter((item) => item.date === impact.date)
        .sort(
          (a, b) => (b.precipitationChance ?? 0) - (a.precipitationChance ?? 0),
        )[0]
    : undefined
  const support = useSupportPrograms().data
  const closing = (support?.items ?? []).filter(
    (item) =>
      dayjs(item.deadline).startOf('day').diff(base, 'day') <= SUPPORT_DAYS,
  )
  const season = briefing.seasonEvents
    .filter((item) => {
      const days = dayjs(item.startDate).startOf('day').diff(base, 'day')
      return days > 0 && days <= SEASON_DAYS
    })
    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0]

  // 급한 순서로 넣는다: 당장 영업에 닿는 날씨 → 가격 → 주변 행사 → 지원사업 마감 → 부자재 → 다가오는 기념일
  const changes: Change[] = []
  if (weather && impact)
    changes.push({
      icon: LuCloudRain,
      href: '#area',
      title: [
        // 비·눈은 예보 문구(흐리고 비)가 더 구체적이라 그것만 쓴다
        `${dayWord(impact.date, base)} ${impact.impact === 'RAIN_SNOW' && impactForecast?.sky ? impactForecast.sky : IMPACT_LABEL[impact.impact]}`,
        impact.impact !== 'RAIN_SNOW' && impactForecast?.sky,
        impactForecast?.precipitationChance != null &&
          `강수 확률 ${impactForecast.precipitationChance}%`,
      ]
        .filter(Boolean)
        .join(' · '),
      source: `기상청 단기예보 · ${md(weather.checkedAt)} 기준`,
    })
  if (price && priceStage)
    changes.push({
      icon: LuTrendingUp,
      href: '#prices',
      title: (
        <>
          {price.name} {priceStage.verdict} · 4주{' '}
          <PriceChange change={price.change4w} ink={priceStage.inkClass} />
        </>
      ),
      source: `한국농수산식품유통공사 · ${md(price.baseDate)} 기준`,
    })
  if (event)
    changes.push({
      icon: LuCalendarDays,
      href: '#events',
      title: [
        // 시간 원문은 '화 평일 19:30 | 토 15:00…'처럼 길 수 있어 첫 시각만 쓴다
        `${dayjs(event.startDate).format('ddd')} ${event.timeText?.match(/\d{1,2}:\d{2}/)?.[0] ?? ''} ${event.title} ${event.distanceM}m`,
        nextEvent &&
          `${nextEvent.title} ${nextEvent.status === 'ONGOING' ? '진행 중' : '예정'}`,
      ]
        .filter(Boolean)
        .join(' · '),
      source: `서울시 문화행사 정보 · ${md(briefing.sources[0]?.checkedAt ?? analysis.baseTime)} 기준`,
    })
  if (support && closing[0])
    changes.push({
      icon: LuHandCoins,
      href: '#support',
      // 건수와 가장 빠른 마감을 앞에 둔다. 긴 공고 제목은 두 줄에서 잘린다
      title: `지원사업 ${closing.length}건 마감 임박 · D-${Math.max(0, dayjs(closing[0].deadline).startOf('day').diff(base, 'day'))} ${closing[0].title}`,
      source: `기업마당 · ${md(support.checkedAt)} 확인`,
    })
  if (supply)
    changes.push({
      icon: LuTriangleAlert,
      href: '#prices',
      title: supply.reason,
      source: briefing.weather
        ? `기상청 단기예보 · ${md(briefing.weather.checkedAt)} 기준`
        : '부자재 준비표',
    })
  if (season)
    changes.push({
      icon: LuGift,
      href: '#events',
      title: `${season.label} D-${dayjs(season.startDate).startOf('day').diff(base, 'day')} · ${dayjs(season.startDate).format('M.D(ddd)')}`,
      source: '기념일·시즌 일정',
    })
  const shown = changes.slice(0, MAX_CHANGES)

  return (
    <section
      aria-labelledby="hero-heading"
      className="@container rounded-[20px] bg-hero p-5 text-on-hero lg:p-8"
    >
      <div className="flex items-center gap-4 max-lg:flex-row-reverse max-lg:justify-between">
        <img
          src="/images/mascot.png"
          alt=""
          width={88}
          height={86}
          className="shrink-0 max-lg:w-18"
        />
        <div>
          <p className="flex flex-wrap items-center gap-x-2 text-caption font-semibold text-primary-300">
            {dayjs(analysis.baseTime).format('M월 D일 dddd · A h시')} 기준
            {refresh && (
              // 누르는 영역(36·모바일 44)은 지키고 줄 높이·왼쪽 끝은 기준 시각 글자에 맞춘다
              <Button
                type="text"
                size="small"
                title={
                  refresh.disabled
                    ? '가게 위치를 확인하는 중이에요'
                    : '오늘 기준으로 다시 받기'
                }
                icon={<LuRefreshCw aria-hidden />}
                loading={refresh.loading}
                disabled={refresh.disabled}
                className="-my-3 -ml-2 text-primary-300 underline"
                onClick={refresh.onClick}
              >
                새로 받기
              </Button>
            )}
          </p>
          <h1 id="hero-heading" className="mt-1 text-display">
            오늘의 1분 경영회의
          </h1>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 text-fg lg:mt-6 lg:gap-3 @min-[40rem]:grid-cols-2">
        <section
          aria-labelledby="changes-heading"
          className="rounded-xl bg-surface p-4 lg:p-5"
        >
          <h2
            id="changes-heading"
            className="flex items-center gap-2 text-body-strong"
          >
            이번 주 중요한 변화
            <span className="inline-flex min-h-6 items-center rounded-full bg-primary-50 px-2 text-tag text-brand-text">
              {shown.length}가지
            </span>
          </h2>
          {shown.length > 0 ? (
            <ul className="mt-2 divide-y divide-divider border-t border-divider">
              {shown.map(({ icon: Icon, href, title, source }) => (
                <li key={`${source}:${title}`}>
                  <a
                    href={href}
                    className="flex items-center gap-3 py-3 hover:bg-canvas"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-canvas">
                      <Icon aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      {/* 공고 제목처럼 긴 줄은 두 줄까지만 */}
                      <span className="line-clamp-2 text-body-strong">
                        {title}
                      </span>
                      <span className="block text-tag text-muted">
                        {source}
                      </span>
                    </span>
                    <LuChevronRight aria-hidden className="shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-caption text-muted">
              이번 주에 눈에 띄는 변화가 없어요.
            </p>
          )}
        </section>

        <section
          aria-labelledby="first-tasks-heading"
          className="flex flex-col rounded-xl bg-surface p-4 lg:p-5"
        >
          <div className="flex items-center gap-2">
            <h2 id="first-tasks-heading" className="text-body-strong">
              먼저 할 일 {strong.length}개
            </h2>
            <span className="inline-flex min-h-6 items-center rounded-full bg-hero px-2 text-tag text-on-hero">
              AI 추천
            </span>
            <span className="ml-auto text-caption font-semibold text-brand-text">
              {remaining}건 남음
            </span>
          </div>
          <ol className="mt-2 flex-1 divide-y divide-divider border-t border-divider">
            {strong.slice(0, 3).map((todo) => (
              // 위에서 바로 체크하면 '오늘 확인할 일'에도 같이 반영된다
              <li key={todo.id} className="py-3">
                <Checkbox
                  checked={Boolean(todo.done)}
                  onChange={() => toggleDone(todo.id)}
                >
                  <span
                    className={`block text-body-strong ${todo.done ? 'text-muted line-through' : ''}`}
                  >
                    {todo.title}
                  </span>
                  <span className="block text-tag font-semibold text-brand-text">
                    준비 기한 ·{' '}
                    {todo.dueDate
                      ? `${dayjs(todo.dueDate).format('M.D(ddd)')}까지`
                      : '이번 주 발주 전까지'}
                  </span>
                </Checkbox>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </section>
  )
}
