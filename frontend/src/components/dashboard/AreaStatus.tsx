import { useQuery } from '@tanstack/react-query'
import { Alert, Button, Card, Progress, Select } from 'antd'
import { useId, useState } from 'react'
import {
  LuChevronDown,
  LuCloud,
  LuCloudRain,
  LuCloudSnow,
  LuMapPin,
  LuRefreshCw,
  LuSun,
} from 'react-icons/lu'
import AreaMap from '@/components/dashboard/AreaMap'
import { readCityData } from '@/lib/api/cityData'
import { areas, cityData } from '@/lib/api/generated'
import type { EventResponse, WeatherResponse } from '@/lib/api/generated'
import type { Address } from '@/types/search'

const fullTime = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

const hourOnly = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  hour: 'numeric',
  hourCycle: 'h23',
})

// 혼잡도 4단계 색. 색만으로 구분하지 않도록 단계 이름을 항상 함께 쓴다
const CONGESTION: Record<string, string> = {
  여유: 'bg-success-solid',
  보통: 'bg-info',
  '약간 붐빔': 'bg-warning',
  붐빔: 'bg-danger',
}

const LEVELS = ['여유', '보통', '약간 붐빔', '붐빔']

const compact = new Intl.NumberFormat('ko-KR', { notation: 'compact' })
const seoulDay = (date: Date) =>
  date.toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })

// 장사 흐름으로 나눈 하루. 시작 시각(시) 기준
const PERIODS: [number, string][] = [
  [21, '밤'],
  [17, '저녁'],
  [14, '오후'],
  [11, '점심'],
  [6, '아침'],
  [0, '새벽'],
]
const periodOf = (date: Date) => {
  const hour = Number(
    date.toLocaleString('en-US', {
      timeZone: 'Asia/Seoul',
      hour: 'numeric',
      hourCycle: 'h23',
    }),
  )
  return PERIODS.find(([start]) => hour >= start)?.[1] ?? '새벽'
}

const ICON = 'size-5 shrink-0'

// 하늘 상태 글자에 맞는 아이콘. 비·눈이 해 아이콘으로 보이지 않게 한다
function weatherIcon(sky?: string) {
  if (sky?.includes('눈')) return <LuCloudSnow aria-hidden className={ICON} />
  if (sky?.includes('비') || sky?.includes('소나기'))
    return <LuCloudRain aria-hidden className={ICON} />
  if (!sky || sky.includes('흐') || sky.includes('구름'))
    return <LuCloud aria-hidden className={ICON} />
  return <LuSun aria-hidden className={ICON} />
}

function formatPopulation(min?: number, max?: number) {
  if (min == null || max == null) return null
  return min === max
    ? `${min.toLocaleString('ko-KR')}명`
    : `${min.toLocaleString('ko-KR')}~${max.toLocaleString('ko-KR')}명`
}

export default function AreaStatus({
  label,
  address,
  events,
  weather,
}: {
  label: string
  address?: Address
  events: EventResponse[]
  weather?: WeatherResponse
}) {
  const [selectedCode, setSelectedCode] = useState<string>()
  // 가게 좌표(가게 정보 입력 때 저장한 값)를 보내면 서버가 가까운 순으로 준다. 첫 번째가 가게가 든 영역
  const point = address
    ? { latitude: address.latitude, longitude: address.longitude }
    : undefined
  const catalog = useQuery({
    queryKey: ['areas', point],
    queryFn: async ({ signal }) =>
      (await areas({ query: point, signal, throwOnError: true })).data,
    staleTime: 60 * 60 * 1000,
    retry: false,
  })
  const options = catalog.data ?? []
  // 장소 목록(city_data_area, 서울시 주요 121장소)이 비어 있으면 선택칸·새로고침을 빼고 날씨 한 줄로 줄인다.
  // 목록은 거리순 전체라, 비어 있다는 건 근처에 없다는 뜻이 아니라 자료를 아직 못 넣었다는 뜻이다
  const noPlace = catalog.isSuccess && options.length === 0
  const selected =
    options.find((area) => area.code === selectedCode) ??
    (address ? options[0] : options.find((area) => area.name === label))
  const city = useQuery({
    queryKey: ['city-data', selected?.name],
    queryFn: async ({ signal }) => {
      if (!selected) throw new Error('집계 지역을 선택해 주세요.')
      const { data } = await cityData({
        path: { area: selected.name },
        signal,
        throwOnError: true,
      })
      return readCityData(data)
    },
    enabled: Boolean(selected),
    staleTime: 5 * 60 * 1000,
    retry: false,
  })
  const current = city.data
  const population = formatPopulation(
    current?.population.min,
    current?.population.max,
  )
  const forecast = weather?.forecasts[0]
  // 날씨는 도시데이터(지금 이 장소) 값을 먼저, 없으면 브리핑의 기상청 예보를 쓴다
  const now = current?.weather
  const weatherNow = now
    ? { sky: now.sky, temperature: now.temperature, rain: now.rainChance }
    : forecast
      ? {
          sky: forecast.sky,
          temperature: forecast.maxTemperature,
          rain: forecast.precipitationChance,
        }
      : undefined

  const detailId = useId()
  // 새로고침을 누를 때마다 바꿔 아이콘을 다시 그려 한 바퀴 회전을 처음부터 재생한다
  const [spins, setSpins] = useState(0)
  const fetching = city.isFetching || catalog.isFetching
  const level = current?.population.congestion
  const levelIndex = level ? LEVELS.indexOf(level) : -1
  const { male, female } = current?.gender ?? {}
  // 앞으로 12시간: 막대 높이는 그 시간 최대 인구, 색은 혼잡도 단계
  const forecasts = current?.forecasts ?? []
  const peakPopulation = Math.max(0, ...forecasts.map((row) => row.max ?? 0))
  const peak = forecasts.find(
    (row) => peakPopulation > 0 && row.max === peakPopulation,
  )
  const calm = forecasts.every((row) => row.congestion === '여유')
  // 이어지는 같은 때(아침·점심…)를 한 칸으로 묶어 막대 아래에 이름을 단다
  const periods = forecasts.reduce<{ name: string; span: number }[]>(
    (list, row) => {
      const name = periodOf(row.time)
      const last = list.at(-1)
      if (last?.name === name) last.span += 1
      else list.push({ name, span: 1 })
      return list
    },
    [],
  )
  // 막대에 마우스를 올리거나 누른 시간. 제목 줄 오른쪽에 그 시간 값을 보여 준다
  const [activeHour, setActiveHour] = useState<number>()
  const active = activeHour == null ? undefined : forecasts[activeHour]
  // 3시간마다 시간 글자. 자정을 넘기면 처음 나오는 다음 날 시간에만 '내일'을 붙인다
  const today = seoulDay(current?.observedAt ?? new Date())
  const firstTomorrow = forecasts.findIndex(
    (row, index) => index % 3 === 0 && seoulDay(row.time) !== today,
  )
  const hourLabels = forecasts.map((row, index) =>
    index % 3
      ? ''
      : `${index === firstTomorrow ? '내일 ' : ''}${hourOnly.format(row.time)}`,
  )
  const refresh = () => {
    if (fetching) return
    setSpins((count) => count + 1)
    void catalog.refetch()
    if (selected) void city.refetch()
  }

  // 날씨 한 줄: 하늘 상태 아이콘을 값 앞에 크게 두어 지금 날씨가 한눈에 보이게 한다
  const weatherRow = weatherNow && (
    <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <span className="text-caption text-muted">
        날씨{now ? '' : ' · 기상청'}
      </span>
      <span className="flex flex-wrap items-center gap-x-2">
        <span className="flex items-center gap-2 text-body-strong">
          {weatherIcon(weatherNow.sky)}
          {[
            weatherNow.sky,
            weatherNow.temperature == null
              ? null
              : `${weatherNow.temperature}°C`,
          ]
            .filter(Boolean)
            .join(' ')}
        </span>
        {weatherNow.rain != null && (
          <span className="text-caption text-muted">
            강수 확률 {weatherNow.rain}%
          </span>
        )}
      </span>
    </p>
  )

  const content = (
    <>
      {!noPlace && (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-caption text-muted">
          {/* 기준 장소: 답(혼잡도)보다 앞서지 않게 제목 아래 작은 선택칸(S)으로 두고, 테두리로 누를 수 있음을 보여준다 */}
          <Select
            aria-label="기준 장소"
            size="small"
            className="max-w-full min-w-0"
            popupMatchSelectWidth={260}
            prefix={<LuMapPin aria-hidden />}
            suffixIcon={<LuChevronDown aria-hidden />}
            placeholder="장소를 선택해 주세요"
            value={selected?.code}
            onChange={setSelectedCode}
            loading={catalog.isPending}
            disabled={options.length === 0}
            options={options.map(({ code, name }) => ({
              value: code,
              label: name,
            }))}
          />
          <span>
            {address ? '가게와 가장 가까운 집계 영역' : '집계 영역'}
            {current?.observedAt &&
              ` · ${fullTime.format(current.observedAt)} 기준`}
          </span>
        </div>
      )}
      {catalog.isError && (
        <Alert
          className="mt-3"
          type="error"
          showIcon
          title="장소 목록을 불러오지 못했어요."
          action={
            <Button
              size="small"
              loading={catalog.isFetching}
              onClick={() => void catalog.refetch()}
            >
              다시 시도
            </Button>
          }
        />
      )}
      {selected && city.isPending && (
        <p role="status" className="mt-3 text-caption text-muted">
          지역 현황을 불러오고 있어요.
        </p>
      )}
      {city.isError && (
        <Alert
          className="mt-3"
          type="error"
          showIcon
          title="지역 현황을 불러오지 못했어요."
          action={
            <Button
              size="small"
              loading={city.isFetching}
              onClick={() => void city.refetch()}
            >
              다시 시도
            </Button>
          }
        />
      )}
      {noPlace && (
        <p className="mt-1 text-caption text-muted">
          지금은 실시간 혼잡도 자료를 불러올 수 없어요.
        </p>
      )}

      {/* 1. 지금: 혼잡도와 머무는 인구, 4단계 중 어디인지, 날씨 */}
      {current && (
        <div className="mt-4 rounded-xl bg-canvas p-4">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
            <p>
              <span className="block text-caption text-muted">지금 혼잡도</span>
              <span className="flex items-center gap-2 text-title">
                <span
                  aria-hidden
                  className={`size-3 rounded-full ${CONGESTION[level ?? ''] ?? 'bg-muted'}`}
                />
                {level ?? '자료 없음'}
                {levelIndex >= 0 && (
                  <span className="sr-only">
                    (4단계 중 {levelIndex + 1}단계)
                  </span>
                )}
              </span>
            </p>
            <p className="text-right">
              <span className="block text-caption text-muted">머무는 인구</span>
              <span className="text-item tabular-nums">
                {population ?? '자료 없음'}
              </span>
            </p>
          </div>
          {levelIndex >= 0 && (
            <div aria-hidden className="mt-3 grid grid-cols-4 gap-1">
              {LEVELS.map((name, index) => (
                <div key={name} className="flex flex-col gap-1">
                  <span
                    className={`h-1.5 rounded-full ${index <= levelIndex ? CONGESTION[level ?? ''] : 'bg-divider'}`}
                  />
                  <span
                    className={`text-tag ${index === levelIndex ? 'font-semibold text-fg' : 'text-muted'}`}
                  >
                    {name}
                  </span>
                </div>
              ))}
            </div>
          )}
          {weatherRow && (
            <div className="mt-4 border-t border-divider pt-3">
              {weatherRow}
            </div>
          )}
        </div>
      )}
      {/* 혼잡도 자료가 없을 때도 날씨는 보여 준다 */}
      {!current && weatherRow && (
        <div className="mt-4 rounded-xl bg-canvas p-4">{weatherRow}</div>
      )}

      {/* 2. 앞으로: 사장님이 사람·재료를 준비할 수 있게 가장 붐비는 시간을 먼저 말한다.
          막대 높이는 예상 인구(0부터, 점선이 최대), 색은 혼잡도 */}
      {forecasts.length > 0 && (
        <section aria-labelledby={`${detailId}-forecast`} className="mt-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h3 id={`${detailId}-forecast`} className="text-body-strong">
              앞으로 {forecasts.length}시간 예상 인구
            </h3>
            {active ? (
              <span className="text-caption text-muted tabular-nums">
                <strong className="text-fg">
                  {hourLabels[activeHour ?? 0] || hourOnly.format(active.time)}
                </strong>
                {' · '}
                {[active.congestion, formatPopulation(active.min, active.max)]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            ) : calm ? (
              <span className="text-caption text-muted">내내 여유로워요</span>
            ) : (
              peak && (
                <span className="text-caption text-muted">
                  가장 붐비는 때{' '}
                  <strong className="text-fg">
                    {hourOnly.format(peak.time)}
                  </strong>
                  {peak.congestion && ` · ${peak.congestion}`}
                </span>
              )
            )}
          </div>
          <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
            <div
              aria-hidden
              className="flex h-20 flex-col justify-between text-right text-tag text-muted tabular-nums"
            >
              <span className="-mt-2">{compact.format(peakPopulation)}명</span>
              <span className="-mb-2">0</span>
            </div>
            <ol
              className="grid h-20 auto-cols-fr grid-flow-col items-end gap-1 border-t border-dashed border-line-strong"
              // 터치는 손을 떼면 바로 pointerleave가 와서, 마우스일 때만 지운다
              onPointerLeave={(event) =>
                event.pointerType === 'mouse' && setActiveHour(undefined)
              }
            >
              {forecasts.map((row, index) => (
                <li
                  key={row.time.toISOString()}
                  className="flex h-full items-end"
                  onPointerEnter={() => setActiveHour(index)}
                  onClick={() => setActiveHour(index)}
                >
                  <span
                    aria-hidden
                    className={`block w-full rounded-t-sm transition-opacity ${CONGESTION[row.congestion ?? ''] ?? 'bg-muted'} ${active && activeHour !== index ? 'opacity-40' : ''}`}
                    // 데이터에 따라 달라지는 높이라 인라인 스타일로 둔다
                    style={{
                      height: `${Math.max(4, ((row.max ?? 0) / (peakPopulation || 1)) * 100)}%`,
                    }}
                  />
                  <span className="sr-only">
                    {hourOnly.format(row.time)} {row.congestion}{' '}
                    {formatPopulation(row.min, row.max)}
                  </span>
                </li>
              ))}
            </ol>
            <span />
            {/* 시간 글자는 3시간마다만 보여 줘서 좁은 칸에서도 겹치지 않게 한다 */}
            <div
              aria-hidden
              className="grid auto-cols-fr grid-flow-col gap-1 border-t border-line-strong pt-1 text-tag text-muted tabular-nums"
            >
              {forecasts.map((row, index) => (
                <span
                  key={row.time.toISOString()}
                  className="whitespace-nowrap"
                >
                  {hourLabels[index]}
                </span>
              ))}
            </div>
            <span />
            <div
              aria-hidden
              className="mt-1 grid auto-cols-fr grid-flow-col gap-1 text-tag text-muted"
            >
              {periods.map(({ name, span }, index) => (
                <span
                  key={`${name}-${index}`}
                  className="border-t-2 border-divider pt-0.5 text-center whitespace-nowrap"
                  style={{ gridColumn: `span ${span}` }}
                >
                  {name}
                </span>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. 누가: 지금 머무는 사람의 성별과 이 일대 연령대별 소비 */}
      {current && (
        <section
          aria-labelledby={`${detailId}-people`}
          className="mt-6 border-t border-divider pt-5"
        >
          <h3 id={`${detailId}-people`} className="text-body-strong">
            머무는 사람과 소비
          </h3>
          {male != null && female != null && (
            <dl className="mt-3 text-caption">
              <div className="flex items-center gap-3">
                <dt className="w-10 shrink-0 text-muted">성별</dt>
                {/* 남·여 비율을 양쪽 끝에 두고 가운데 막대로 나눈다 */}
                <dd className="flex flex-1 items-center gap-3 font-semibold tabular-nums">
                  남 {male}%
                  <span
                    aria-hidden
                    className="flex h-2 flex-1 overflow-hidden rounded-full bg-divider"
                  >
                    <span className="bg-border" style={{ width: `${male}%` }} />
                  </span>
                  여 {female}%
                </dd>
              </div>
            </dl>
          )}
          <h4 className="mt-4 text-caption font-semibold">연령별 소비 비율</h4>
          {/* 단서는 상자로 따로 떼지 않고 자료 바로 위에 한 줄로 붙인다 */}
          <p className="text-caption text-muted">
            {selected?.name ?? '이'} 일대에서 쓴 돈의 연령대 비율이에요. 우리
            가게 손님 비율과는 달라요.
          </p>
          {current.consumption.length ? (
            <dl className="mt-2 flex flex-col gap-1 text-caption">
              {current.consumption.map(({ ageGroup, percent }) => (
                <div key={ageGroup} className="flex items-center gap-3">
                  <dt className="w-10 shrink-0 text-muted">
                    {ageGroup}대{ageGroup === 60 && '+'}
                  </dt>
                  <dd className="flex flex-1 items-center gap-3">
                    <Progress
                      percent={percent}
                      showInfo={false}
                      strokeColor="var(--color-border)"
                      className="m-0 flex-1"
                      aria-label={`${ageGroup}대${ageGroup === 60 ? ' 이상' : ''} 소비 비율`}
                    />
                    <span className="w-14 text-right font-semibold tabular-nums">
                      {percent}%
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-1 text-caption text-muted">
              이 지역의 소비 자료가 없어요.
            </p>
          )}
        </section>
      )}

      {/* 4. 어디: 가게 위치와 집계 영역. 참고 자료라 맨 아래 */}
      {(address || selected) && (
        <section
          aria-labelledby={`${detailId}-map`}
          className="mt-6 border-t border-divider pt-5"
        >
          <h3 id={`${detailId}-map`} className="text-body-strong">
            지도
          </h3>
          <AreaMap
            address={address}
            area={selected}
            events={[...events, ...(current?.events ?? [])]}
          />
        </section>
      )}
    </>
  )

  return (
    <Card id="area">
      <section aria-labelledby="area-heading" className="@container">
        <div className="flex items-center justify-between gap-2">
          <h2 id="area-heading" className="text-card">
            지금 이 지역은 어떤가요?
          </h2>
          {!noPlace && (
            <Button
              size="small"
              aria-label="지역 현황 새로고침"
              title="지역 현황 새로고침"
              aria-busy={fetching}
              icon={
                <LuRefreshCw
                  key={spins}
                  aria-hidden
                  className={spins ? 'spin-once' : undefined}
                />
              }
              className="shrink-0"
              onClick={refresh}
            />
          )}
        </div>
        {content}
      </section>
    </Card>
  )
}
