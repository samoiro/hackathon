import { useQuery } from '@tanstack/react-query'
import { Alert, Button, Card, Select, Tag, type RefSelectProps } from 'antd'
import { isAxiosError } from 'axios'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  LuArrowRight,
  LuBike,
  LuCheck,
  LuChevronDown,
  LuChevronUp,
  LuClock,
  LuInfo,
  LuListChecks,
  LuMapPin,
  LuSearch,
  LuStore,
} from 'react-icons/lu'
import { Link, useNavigate } from 'react-router'
import ChoiceChips from '@/components/common/ChoiceChips'
import AppLayout from '@/components/layout/AppLayout'
import StepIndicator from '@/components/layout/StepIndicator'
import InterestItemsEditor from '@/components/items/InterestItemsEditor'
import LocationSearchModal from '@/components/onboarding/LocationSearchModal'
import { industryNameFromPlace } from '@/lib/onboarding/industryFromPlace'
import { readLastBriefing } from '@/lib/dashboard/todos'
import {
  loadOnboardingDraft,
  saveOnboardingDraft,
} from '@/lib/onboarding/draft'
import type { SalesType } from '@/types/onboarding'
import type { InterestItems } from '@/types/search'
import { industries, ping, recommendedItems } from '@/lib/api/generated'
import { DEMOS } from '@/lib/demo/demo'
import {
  nearbyEventRadiusKm,
  readExcludedCards,
  useStartAnalysis,
} from '@/lib/api/analysis'

const BENEFITS = [
  {
    icon: LuClock,
    title: '1분',
    body: '길게 읽지 않아도 오늘 할 일이 보여요',
  },
  { icon: LuInfo, title: '근거', body: '출처와 기준 시각을 함께 보여드려요' },
  {
    icon: LuListChecks,
    title: '준비',
    body: '읽고 끝이 아니라 체크할 일로 남겨요',
  },
]

const SALES_TYPES: { value: SalesType; label: string; icon: ReactNode }[] = [
  { value: 'STORE', label: '매장만', icon: <LuStore size={20} /> },
  { value: 'DELIVERY', label: '배달만', icon: <LuBike size={20} /> },
  {
    value: 'BOTH',
    label: '매장·배달 모두',
    icon: (
      <>
        <LuStore size={20} />
        <LuBike size={20} />
      </>
    ),
  },
]

function RequiredTag() {
  return <Tag>필수</Tag>
}

export default function OnboardingPage() {
  const navigate = useNavigate()
  // 성공·실패 뒤 입력 화면으로 돌아와도 마지막 입력이 그대로 채워진다
  const [draft] = useState(loadOnboardingDraft)
  const [locationOpen, setLocationOpen] = useState(false)
  const [location, setLocation] = useState(draft?.location)
  const [industryId, setIndustryId] = useState(draft?.industryId)
  // 가게 장소 분류로 업종을 미리 골랐는지 (사장님이 직접 바꾸면 false)
  const [industryAuto, setIndustryAuto] = useState(false)
  // 업종 추천 품목을 처음에 한 번 담아 준 업종. 지난 입력이 있으면 그 업종은 이미 담은 것으로 본다
  const [filledFor, setFilledFor] = useState(draft?.industryId)
  const [moreOpen, setMoreOpen] = useState(false)
  // 제출을 한 번 눌러 본 뒤에만 빠진 필수 항목을 빨갛게 알린다
  const [showErrors, setShowErrors] = useState(false)
  const [lastBriefing] = useState(readLastBriefing)
  const locationButton = useRef<HTMLButtonElement>(null)
  const industrySelect = useRef<RefSelectProps>(null)
  const [salesType, setSalesType] = useState(draft?.salesType)
  const [items, setItems] = useState<InterestItems>(
    draft?.items ?? { raw: [], sub: [] },
  )
  // 서버를 내려 두었거나 깨어나는 중이면 예시 화면으로 안내한다
  const server = useQuery({
    queryKey: ['ping'],
    retry: false,
    queryFn: async ({ signal }) =>
      (await ping({ signal, throwOnError: true })).data,
  })
  const catalog = useQuery({
    queryKey: ['industries'],
    retry: false,
    queryFn: async ({ signal }) =>
      (await industries({ signal, throwOnError: true })).data,
  })
  // 실패한 조회는 다시 받는 동안(창으로 돌아올 때 등) pending으로 돌아가 오류가 지워진다. 한 번 실패했으면 성공할 때까지 연결 안 됨으로 본다
  const serverDown = server.errorUpdateCount > 0 && !server.isSuccess
  const catalogDown = catalog.errorUpdateCount > 0 && !catalog.isSuccess
  const recommendations = useQuery({
    queryKey: ['industry-recommendations', industryId],
    enabled: industryId !== undefined,
    retry: false,
    queryFn: async ({ signal }) => {
      if (industryId === undefined) throw new Error('업종을 골라 주세요.')
      return (
        await recommendedItems({
          path: { industryId },
          signal,
          throwOnError: true,
        })
      ).data
    },
  })
  const start = useStartAnalysis()
  // 서버가 내려가 있을 때 예시 가게 값이 그대로면 브리핑 받기는 저장해 둔 예시로 간다
  const demo = serverDown
    ? DEMOS.find(
        ({ store, industry }) =>
          store.name === location?.name &&
          store.address.road === location.address.road &&
          industry.id === industryId,
      )
    : undefined
  const industry = catalog.data?.find(({ id }) => id === industryId)
  const industryOptions =
    catalog.data?.map(({ id, name, category }) => ({
      value: id,
      label: `${category} · ${name}`,
    })) ??
    (demo && [{ value: demo.industry.id, label: demo.industry.label }])
  const ready = Boolean(location && industryId !== undefined)
  const suggested = recommendations.data
  const recommendationsAdded = Boolean(
    suggested &&
    (items.raw.length >= 3 ||
      suggested.ingredients.every((item) =>
        items.raw.some(({ id }) => id === item.id),
      )) &&
    (items.sub.length >= 2 ||
      suggested.supplies.every((item) =>
        items.sub.some(({ id }) => id === item.id),
      )),
  )

  // 입력할 때마다 저장한다. 예시 값은 저장하지 않아 다시 오면 사장님이 넣던 값이 그대로 있다
  useEffect(() => {
    if (!demo) saveOnboardingDraft({ location, industryId, salesType, items })
  }, [demo, location, industryId, salesType, items])

  const locationMissing = showErrors && !location
  const industryMissing = showErrors && industryId === undefined

  function submit() {
    if (start.isPending) return
    if (demo) {
      navigate(`/briefing?id=${demo.id}`)
      return
    }
    if (!location || industryId === undefined) {
      setShowErrors(true)
      if (!location) locationButton.current?.focus()
      else industrySelect.current?.focus()
      return
    }
    start.mutate(
      {
        storeName: location.name,
        roadAddress: location.address.road,
        latitude: location.address.latitude,
        longitude: location.address.longitude,
        industryId,
        operationType: salesType,
        ingredientIds: items.raw.map(({ id }) => id),
        supplyIds: items.sub.map(({ id }) => id),
        excludedKeys: readExcludedCards(),
      },
      {
        onSuccess: ({ analysisId }) =>
          navigate(`/briefing?id=${encodeURIComponent(analysisId)}`),
      },
    )
  }

  // 업종을 정하면 추천 품목을 처음부터 담아 둔다. 이미 고른 품목이 있으면 건드리지 않고, 같은 업종에는 한 번만 한다
  // (렌더 중 상태 조정: 추천이 도착한 그 렌더에서 바로 담아 깜빡임이 없다)
  if (suggested && industryId !== undefined && filledFor !== industryId) {
    setFilledFor(industryId)
    if (items.raw.length + items.sub.length === 0) addRecommendations(false)
  }

  function fillDemo(next: (typeof DEMOS)[number]) {
    setLocation(next.store)
    setIndustryId(next.industry.id)
    setIndustryAuto(false)
    setFilledFor(next.industry.id)
    setSalesType(next.salesType)
    setItems(next.items)
    setShowErrors(false)
  }

  function addRecommendations(openPanel = true) {
    if (!suggested) return
    setItems((current) => ({
      raw: [
        ...current.raw,
        ...suggested.ingredients.filter(
          (item) => !current.raw.some(({ id }) => id === item.id),
        ),
      ].slice(0, 3),
      sub: [
        ...current.sub,
        ...suggested.supplies.filter(
          (item) => !current.sub.some(({ id }) => id === item.id),
        ),
      ].slice(0, 2),
    }))
    if (openPanel) setMoreOpen(true)
  }

  const salesLabel = SALES_TYPES.find((type) => type.value === salesType)?.label
  const itemCount = items.raw.length + items.sub.length

  const summary = [
    ['가게 이름', location?.name ?? '아직 입력하지 않았어요'],
    ['위치', location?.address.road ?? '아직 고르지 않았어요'],
    ['업종', industry?.name ?? demo?.industry.name ?? '아직 고르지 않았어요'],
    ...(moreOpen || salesType || items.raw.length || items.sub.length
      ? [
          ['운영 형태', salesLabel ?? '없음'],
          ['원자재', items.raw.map(({ name }) => name).join(' · ') || '없음'],
          ['부자재', items.sub.map(({ name }) => name).join(' · ') || '없음'],
        ]
      : [['선택 항목', '아직 고르지 않았어요']]),
  ]

  return (
    <AppLayout
      // 진행 단계는 로고 폭과 상관없이 헤더 정중앙에 둔다
      headerContext={
        <div className="absolute top-1/2 left-1/2 -translate-1/2">
          <StepIndicator current={1} />
        </div>
      }
    >
      <p className="font-semibold text-brand-text">
        사장님의 하루를 바꾸는 1분
      </p>
      <h1 className="mt-2 text-display">가게 정보를 알려주세요</h1>
      <p className="mt-1 text-muted">
        가게와 업종만 알려주시면 바로 시작할 수 있어요.
      </p>
      {serverDown && (
        <Alert
          className="mt-4"
          type="info"
          showIcon
          title={
            <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span role="status">
                {demo
                  ? `${demo.store.name} 예시를 채워 뒀어요. 이번 주 브리핑 받기를 눌러 보세요.`
                  : '지금은 분석 서버에 연결할 수 없어요. 예시 가게를 골라 채워 볼 수 있어요.'}
              </span>
              <span className="flex flex-wrap gap-2">
                {DEMOS.map((item) => (
                  <Button
                    key={item.id}
                    size="small"
                    aria-pressed={demo?.id === item.id}
                    onClick={() => fillDemo(item)}
                  >
                    {item.label} 예시
                  </Button>
                ))}
              </span>
            </span>
          }
        />
      )}
      {lastBriefing && (
        <Link
          to={`/dashboard?id=${encodeURIComponent(lastBriefing)}`}
          className="mt-2 inline-flex min-h-6 items-center font-semibold text-brand-text underline underline-offset-4"
        >
          지난 브리핑 다시 보기 ›
        </Link>
      )}

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:mt-8 lg:grid-cols-[minmax(0,736fr)_minmax(0,360fr)] lg:gap-6">
        <div className="flex flex-col gap-4 lg:gap-6">
          <Card>
            <section aria-labelledby="store-heading">
              <div className="flex items-center gap-2">
                <h2 id="store-heading" className="text-item">
                  가게 이름과 위치
                </h2>
                <RequiredTag />
              </div>
              <div
                className={`mt-4 flex items-center gap-3 rounded-xl border p-4 lg:gap-4 lg:px-6 lg:py-5 ${locationMissing ? 'border-danger' : 'border-border'}`}
              >
                <LuMapPin aria-hidden className="size-6 shrink-0" />
                <div className="flex-1">
                  <p className="text-body-strong">
                    {location?.name ?? '가게 이름과 주소를 입력해 주세요'}
                  </p>
                  {location && <p>{location.address.road}</p>}
                </div>
                <Button
                  ref={locationButton}
                  size="small"
                  // 두 글자 버튼도 누르는 영역은 44 이상 (모바일)
                  className="min-w-11"
                  aria-describedby={
                    locationMissing ? 'location-error' : undefined
                  }
                  onClick={() => setLocationOpen(true)}
                >
                  {location ? '변경' : '주소 검색'}
                </Button>
              </div>
              {locationMissing && (
                <p
                  id="location-error"
                  className="mt-2 text-caption font-semibold text-danger"
                >
                  주소 검색을 눌러 가게 이름과 주소를 입력해 주세요.
                </p>
              )}
              <p className="mt-2 text-caption text-muted">
                가게 주소에서 직선 반경 {nearbyEventRadiusKm}km 안의 행사를
                찾아요. 현재 서울 지역만 지원해요.
              </p>
            </section>

            <section
              aria-labelledby="category-heading"
              className="mt-6 border-t border-divider pt-6"
            >
              <div className="flex items-center gap-2">
                <h2 id="category-heading" className="text-item">
                  업종
                </h2>
                <RequiredTag />
              </div>
              <Select<number>
                ref={industrySelect}
                aria-labelledby="category-heading"
                aria-describedby={
                  catalogDown
                    ? 'category-offline'
                    : industryMissing
                      ? 'category-error'
                      : undefined
                }
                className="mt-4 w-full"
                // 서버에 연결되지 않으면 목록이 없어 고를 수 없다. 목록에 없는 저장 값(id)은 칸을 비워 보인다
                disabled={catalogDown}
                value={
                  industryOptions?.some(({ value }) => value === industryId)
                    ? industryId
                    : undefined
                }
                onChange={(id) => {
                  setIndustryId(id)
                  setIndustryAuto(false)
                }}
                options={industryOptions}
                showSearch={{ optionFilterProp: 'label' }}
                loading={catalog.isPending && !catalogDown}
                status={industryMissing && !catalogDown ? 'error' : undefined}
                notFoundContent="검색 결과가 없어요."
                placeholder={
                  catalogDown
                    ? '서버에 연결되지 않아 고를 수 없어요'
                    : '업종을 골라 주세요'
                }
                prefix={<LuSearch aria-hidden />}
              />
              {industryAuto && industry && (
                <p className="mt-2 text-caption text-muted">
                  가게 정보를 보고 ‘{industry.name}’(으)로 골라 뒀어요. 다르면
                  바꿔 주세요.
                </p>
              )}
              {industryMissing && !catalogDown && (
                <p
                  id="category-error"
                  className="mt-2 text-caption font-semibold text-danger"
                >
                  업종을 골라 주세요. 이름 일부만 입력해도 찾을 수 있어요.
                </p>
              )}
              {catalogDown && (
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <p id="category-offline" className="text-caption text-muted">
                    분석 서버에 연결되지 않아 업종 목록을 불러오지 못했어요.
                  </p>
                  <Button
                    size="small"
                    onClick={() => {
                      void catalog.refetch()
                      void server.refetch()
                    }}
                  >
                    다시 연결하기
                  </Button>
                </div>
              )}
              {/* 미리 골랐다는 안내가 있으면 일반 안내는 겹치지 않게 뺀다 */}
              {!industryAuto && !catalogDown && (
                <p className="mt-2 text-caption text-muted">
                  업종에 맞는 기능만 골라 보여드려요.
                </p>
              )}
            </section>
          </Card>

          <Card>
            <section aria-labelledby="more-heading">
              <div className="flex items-start gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h2 id="more-heading" className="text-item">
                      더 알려주시면 브리핑이 구체적이 돼요
                    </h2>
                    <Tag>선택</Tag>
                  </div>
                  {/* 접혀 있어도 지금 무엇이 들어가 있는지 보이게 한다 */}
                  <p className="mt-1 text-caption text-muted">
                    운영 형태 {salesLabel ?? '미선택'} · 관심 품목 {itemCount}
                    개. 나중에 대시보드에서도 고칠 수 있어요.
                  </p>
                </div>
                <Button
                  type="text"
                  size="small"
                  className="-mr-2 shrink-0"
                  aria-expanded={moreOpen}
                  aria-controls={moreOpen ? 'more-panel' : undefined}
                  iconPlacement="end"
                  icon={
                    moreOpen ? (
                      <LuChevronUp aria-hidden />
                    ) : (
                      <LuChevronDown aria-hidden />
                    )
                  }
                  onClick={() => setMoreOpen((open) => !open)}
                >
                  {moreOpen ? '접기' : '고르기'}
                </Button>
              </div>

              {industryId !== undefined &&
                recommendations.isPending &&
                !serverDown && (
                  <p className="mt-4 text-caption text-muted" role="status">
                    추천 품목을 찾고 있어요.
                  </p>
                )}
              {/* 서버가 내려가 있으면 다시 불러와도 실패하니 버튼을 숨긴다 */}
              {recommendations.isError && !serverDown && (
                <Button
                  size="small"
                  className="mt-4"
                  onClick={() => void recommendations.refetch()}
                >
                  추천 품목 다시 불러오기
                </Button>
              )}
              {/* 다 담았으면(처음 업종을 고를 때 자동으로 담긴다) 안내를 숨긴다 */}
              {suggested &&
                !recommendationsAdded &&
                suggested.ingredients.length + suggested.supplies.length >
                  0 && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-canvas p-4">
                    <p className="text-caption">
                      <strong>업종 추천 품목</strong>
                      <br />
                      {[...suggested.ingredients, ...suggested.supplies]
                        .map(({ name }) => name)
                        .join(' · ')}
                    </p>
                    <Button size="small" onClick={() => addRecommendations()}>
                      한 번에 담기
                    </Button>
                  </div>
                )}
              {moreOpen && (
                <div
                  id="more-panel"
                  className="reveal mt-6 border-t border-divider"
                >
                  <div className="border-b border-divider py-6">
                    <div className="flex items-center gap-2">
                      <h3 className="text-item">운영 형태</h3>
                      <Tag>선택</Tag>
                    </div>
                    <div className="mt-4">
                      <ChoiceChips<SalesType>
                        block
                        label="운영 형태"
                        value={salesType}
                        onChange={setSalesType}
                        options={SALES_TYPES}
                      />
                    </div>
                    <p className="mt-2 text-caption text-muted">
                      선택한 운영 방식에 맞춰 준비할 일을 제안해요.
                    </p>
                  </div>

                  <div className="pt-6">
                    <div className="flex items-center gap-2">
                      <h3 className="text-item">관심 품목</h3>
                      <Tag>선택</Tag>
                    </div>
                    <div className="mt-4">
                      <InterestItemsEditor value={items} onChange={setItems} />
                    </div>
                    <p className="mt-4 flex items-center gap-2 rounded-xl bg-canvas p-4 text-caption text-muted">
                      <LuInfo aria-hidden />
                      조사 가격은 실제 매입가와 다를 수 있어요.
                    </p>
                  </div>
                </div>
              )}
            </section>
          </Card>
        </div>

        {/* 모바일(BI-MO-01)은 요약·안내 카드 없이 아래 고정 버튼만 둔다 */}
        <div className="flex flex-col gap-6 max-lg:hidden">
          <Card>
            <section aria-labelledby="summary-heading">
              <h2 id="summary-heading" className="text-item">
                선택한 가게 요약
              </h2>
              <dl className="mt-4 flex flex-col gap-3 border-b border-divider pb-5 text-caption">
                {summary.map(([term, value]) => (
                  <div key={term} className="flex justify-between gap-4">
                    <dt className="text-muted">{term}</dt>
                    <dd className="text-right font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 flex items-center gap-2 text-caption text-muted">
                <Tag
                  color={ready ? 'success' : undefined}
                  icon={ready ? <LuCheck aria-hidden /> : undefined}
                >
                  {ready ? '필수 입력 완료' : '필수 입력 필요'}
                </Tag>
                가게 · 업종
              </p>
              <Button
                type="primary"
                size="large"
                block
                className="mt-4"
                icon={<LuArrowRight aria-hidden />}
                iconPlacement="end"
                loading={start.isPending}
                onClick={submit}
              >
                이번 주 브리핑 받기
              </Button>
              <p className="mt-4 text-center text-caption text-muted">
                브리핑은 약 1분이면 준비돼요
              </p>
            </section>
          </Card>

          <Card>
            <ul className="flex flex-col gap-4">
              {BENEFITS.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex items-start gap-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-divider">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <span>
                    <span className="block text-body-strong">{title}</span>
                    <span className="block text-caption text-muted">
                      {body}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
      {start.isError && (
        <Alert
          className="mt-4"
          type="error"
          showIcon
          title={
            isAxiosError(start.error) && start.error.response?.status === 422
              ? '서울 안에 있는 가게 주소를 골라 주세요.'
              : serverDown
                ? '분석 서버에 연결할 수 없어 시작하지 못했어요. 위의 예시 가게를 골라 채워 보세요.'
                : '분석을 시작하지 못했어요. 입력 내용을 확인하고 다시 시도해 주세요.'
          }
        />
      )}
      <div className="sticky bottom-0 -mx-4 mt-6 border-t border-divider bg-surface p-4 lg:hidden">
        {!ready && (
          <p className="mb-2 text-center text-caption text-muted">
            가게 이름과 위치, 업종을 입력해 주세요.
          </p>
        )}
        <Button
          type="primary"
          size="large"
          block
          icon={<LuArrowRight aria-hidden />}
          iconPlacement="end"
          loading={start.isPending}
          onClick={submit}
        >
          이번 주 브리핑 받기
        </Button>
      </div>
      <LocationSearchModal
        open={locationOpen}
        location={location}
        onClose={() => setLocationOpen(false)}
        onSelect={(next, category) => {
          setLocation(next)
          setLocationOpen(false)
          // 업종은 고른 가게의 카카오 장소 분류를 따른다. 맞는 업종이 없거나 주소로 고르면 지금 업종을 둔다
          const guess = category
            ? catalog.data?.find(
                ({ name }) => name === industryNameFromPlace(category),
              )
            : undefined
          if (guess) {
            setIndustryId(guess.id)
            setIndustryAuto(true)
          }
        }}
      />
    </AppLayout>
  )
}
