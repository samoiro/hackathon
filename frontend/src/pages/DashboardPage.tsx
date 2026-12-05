import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, App, Button, Card, Spin } from 'antd'
import dayjs from 'dayjs'
import { LuChevronDown, LuPencil, LuRefreshCw, LuStore } from 'react-icons/lu'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import AreaStatus from '@/components/dashboard/AreaStatus'
import DashboardHero from '@/components/dashboard/DashboardHero'
import EventsSection from '@/components/dashboard/EventsSection'
import EvidenceSection from '@/components/dashboard/EvidenceSection'
import PriceSection from '@/components/dashboard/PriceSection'
import SupportPrograms from '@/components/dashboard/SupportPrograms'
import TodayChecklistBar from '@/components/dashboard/TodayChecklistBar'
import SectionTabs from '@/components/dashboard/SectionTabs'
import TodoProvider from '@/components/dashboard/TodoProvider'
import AppLayout from '@/components/layout/AppLayout'
import EmptyState from '@/components/common/EmptyState'
import ResponsiveDialog from '@/components/common/ResponsiveDialog'
import {
  readExcludedCards,
  useAnalysis,
  useStartAnalysis,
} from '@/lib/api/analysis'
import type { AnalysisRequest, SuggestionResponse } from '@/lib/api/generated'
import { searchAddresses } from '@/lib/kakao/maps'
import { readLastBriefing } from '@/lib/dashboard/todos'
import { DEMOS } from '@/lib/demo/demo'
import { loadOnboardingDraft } from '@/lib/onboarding/draft'
import type { InterestItems } from '@/types/search'
import type { TodoTag } from '@/types/todo'

const normalizeRoad = (value: string) => value.replace(/^서울특별시 /, '서울 ')

const todoTags: Record<SuggestionResponse['category'], TodoTag> = {
  EVENT: '행사',
  INGREDIENT: '원자재',
  SUPPLY: '부자재',
}

export default function DashboardPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const client = useQueryClient()
  const id = params.get('id') ?? readLastBriefing()
  const demo = DEMOS.some((item) => item.id === id)
  const query = useAnalysis(id, true)
  const analysis = query.data
  const briefing = analysis?.briefing
  const store = analysis?.store
  const original = client.getQueryData<AnalysisRequest>(['analysis-input', id])
  const road = store?.roadAddress ?? ''
  // 가게 좌표: 분석 응답에 좌표가 없어서, 가게 정보 입력 때 로컬스토리지에 저장한 좌표를 쓴다.
  // 저장된 주소가 이 분석의 가게 주소와 같을 때만 쓰고, 다르면(다른 가게를 입력한 뒤 예전 브리핑을 연 경우) 카카오 주소 검색으로 찾는다
  // shortcut: 분석 응답(StoreSummary)에 latitude·longitude가 생기면 그 값만 쓰고 이 저장값·주소 검색은 지운다
  const [saved] = useState(() => loadOnboardingDraft()?.location?.address)
  const [storeSheetOpen, setStoreSheetOpen] = useState(false)
  const savedAddress =
    saved && normalizeRoad(saved.road) === normalizeRoad(road)
      ? saved
      : undefined
  const addressLookup = useQuery({
    queryKey: ['search', 'kakao-address', road],
    enabled: Boolean(briefing && road && !original && !savedAddress),
    queryFn: () => searchAddresses(road),
    retry: false,
  })
  const address = original
    ? {
        road: original.roadAddress,
        latitude: original.latitude,
        longitude: original.longitude,
        jibun: '',
      }
    : (savedAddress ??
      addressLookup.data?.find(
        (item) => normalizeRoad(item.road) === normalizeRoad(road),
      ))
  const start = useStartAnalysis()
  const { notification } = App.useApp()
  const excluded = readExcludedCards()

  // 같은 가게 정보로 오늘 기준 분석을 새로 만든다 (품목 수정·갱신 버튼이 함께 쓴다)
  function restart(items: InterestItems) {
    if (demo) {
      notification.info({
        title: '예시 화면에서는 새로 분석할 수 없어요.',
      })
      return
    }
    if (!store || !address || start.isPending) return
    start.mutate(
      {
        storeName: store.name,
        roadAddress: store.roadAddress,
        latitude: address.latitude,
        longitude: address.longitude,
        industryId: store.industry.id,
        operationType: store.operationType ?? undefined,
        ingredientIds: items.raw.map(({ id }) => id),
        supplyIds: items.sub.map(({ id }) => id),
        excludedKeys: readExcludedCards(),
      },
      {
        onSuccess: ({ analysisId }) =>
          navigate(`/briefing?id=${encodeURIComponent(analysisId)}`),
        onError: () =>
          notification.error({
            title: '새 브리핑을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.',
          }),
      },
    )
  }

  return (
    <AppLayout
      wide
      className="flex flex-col gap-4 lg:gap-6"
      showSettingsCoach
      // 헤더 가게 정보(피그마 BI-PC-03): 구분선 · 가게 아이콘 · 이름 · 위치와 업종, 그 옆에 가게 정보 수정 버튼
      headerContext={
        store && (
          <div className="flex min-w-0 items-center gap-2 lg:gap-5">
            <span aria-hidden className="h-6 w-px shrink-0 bg-divider" />
            <p className="flex min-w-0 items-center gap-2 max-lg:hidden">
              <LuStore aria-hidden className="size-[18px] shrink-0" />
              {/* 좁은 화면 + 큰 글자에서는 말줄임. 전체 이름은 마우스를 올리면 보인다 */}
              <span
                title={store.name}
                className="min-w-0 truncate text-body-strong"
              >
                {store.name}
              </span>
              <span className="truncate text-caption text-muted">
                {[
                  store.areaLabel,
                  store.industry.name,
                  `품목 ${store.ingredients.length + store.supplies.length}개`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </p>
            {/* 입력 화면에 지난 입력과 '지난 브리핑 보기'가 남아 있어 확인 창 없이 바로 간다 */}
            <Button
              size="small"
              className="shrink-0 max-lg:hidden"
              onClick={() => navigate('/')}
            >
              가게 정보 수정
            </Button>
            {/* 모바일 헤더는 로고 · 가게 · 설정만 둔다. 가게 이름을 누르면 가게 동작 시트가 열린다 */}
            <Button
              type="text"
              size="small"
              title={store.name}
              aria-haspopup="dialog"
              icon={<LuChevronDown aria-hidden />}
              iconPlacement="end"
              className="max-w-full min-w-0 lg:hidden"
              onClick={() => setStoreSheetOpen(true)}
            >
              <span className="min-w-0 truncate text-body-strong">
                {store.name}
              </span>
            </Button>
          </div>
        )
      }
    >
      {demo && analysis && store && (
        <Alert
          type="info"
          showIcon
          title="예시 화면이에요"
          description={`${dayjs(analysis.baseTime).format('YYYY년 M월 D일')} ${store.name} 기준으로 저장해 둔 결과예요. 지금은 데모 서버를 내려 두어 새로 분석할 수 없어요.`}
        />
      )}
      {store && (
        <ResponsiveDialog
          open={storeSheetOpen}
          onClose={() => setStoreSheetOpen(false)}
          title={store.name}
        >
          {/* 모바일 헤더에서 뺀 위치·업종·품목을 여기서 보여준다 */}
          <p className="text-caption text-muted">
            {[
              store.areaLabel,
              store.industry.name,
              `품목 ${store.ingredients.length + store.supplies.length}개`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <div className="mt-4 flex flex-col gap-2">
            {/* 입력 화면에 지난 입력과 '지난 브리핑 보기'가 남아 있어 확인 창 없이 바로 간다 */}
            <Button
              block
              icon={<LuPencil aria-hidden />}
              onClick={() => navigate('/')}
            >
              가게 정보 수정
            </Button>
            {!demo && (
              <Button
                block
                icon={<LuRefreshCw aria-hidden />}
                loading={start.isPending}
                disabled={!address}
                onClick={() => {
                  setStoreSheetOpen(false)
                  restart({ raw: store.ingredients, sub: store.supplies })
                }}
              >
                오늘 기준으로 다시 받기
              </Button>
            )}
          </div>
        </ResponsiveDialog>
      )}
      {analysis && briefing ? (
        <TodoProvider
          key={id}
          analysisId={id}
          initial={briefing.suggestions
            .filter(
              (item) => item.recommended && !excluded.includes(item.cardKey),
            )
            .map((item) => ({
              id: item.cardKey,
              title: item.title,
              tag: todoTags[item.category],
              strong: true,
              reason: item.reason,
              dueDate: item.dueDate,
            }))}
        >
          <DashboardHero
            analysis={analysis}
            briefing={briefing}
            // 매일 아침 다시 누르는 버튼: 지금 가게 정보·품목으로 오늘 기준 브리핑을 새로 받는다
            refresh={
              store && !demo
                ? {
                    onClick: () =>
                      restart({ raw: store.ingredients, sub: store.supplies }),
                    loading: start.isPending,
                    disabled: !address,
                  }
                : undefined
            }
          />
          {/* 두 칸(855:400)은 내용 너비 70rem(1120)부터. 화면 너비가 아니라 남은 너비로 정해서, 오늘 확인할 일 패널을 펼치면 한 줄로 쌓인다 */}
          <div className="@container">
            {/* 두 칸 위에 걸쳐 두어야 스크롤하는 동안 위에 붙어 있다(sticky는 부모 높이만큼만 따라온다) */}
            <SectionTabs />
            <div className="mt-2 grid lg:mt-4 grid-cols-[minmax(0,1fr)] items-start gap-4 lg:gap-6 @min-[70rem]:grid-cols-[minmax(0,855fr)_minmax(0,400fr)]">
              <div className="flex flex-col gap-4 lg:gap-6">
                <EventsSection
                  id={id}
                  briefing={briefing}
                  eventSearch={analysis.eventSearch}
                />
                <PriceSection
                  analysis={analysis}
                  briefing={briefing}
                  onSave={restart}
                  saving={start.isPending || addressLookup.isFetching}
                  saveFailed={
                    start.isError || (!address && !addressLookup.isFetching)
                  }
                />
              </div>
              <div className="flex flex-col gap-4 lg:gap-6">
                <AreaStatus
                  label={store?.areaLabel || store?.gu || ''}
                  address={address}
                  events={briefing.events}
                  weather={briefing.weather}
                />
                <SupportPrograms />
              </div>
            </div>
          </div>
          <EvidenceSection sources={briefing.sources} />
          <TodayChecklistBar analysisId={id} />
        </TodoProvider>
      ) : (
        <>
          <Card>
            <h1 className="text-display">오늘의 1분 경영회의</h1>
            {id && query.isPending ? (
              <div className="mt-4">
                <Spin /> 브리핑을 불러오고 있어요.
              </div>
            ) : query.isError ? (
              <Alert
                className="mt-4"
                type="error"
                showIcon
                title="브리핑을 불러오지 못했어요."
                action={
                  <Button size="small" onClick={() => void query.refetch()}>
                    다시 시도
                  </Button>
                }
              />
            ) : (
              <div className="mt-4">
                <EmptyState
                  title={
                    id
                      ? '아직 완료된 브리핑이 없어요.'
                      : '가게 정보로 브리핑을 시작해 보세요.'
                  }
                  description="분석이 끝나면 행사와 가격, 준비할 일을 보여드려요."
                  actions={
                    <Link
                      className="text-brand-text underline"
                      to={id ? `/briefing?id=${encodeURIComponent(id)}` : '/'}
                    >
                      {id ? '분석 상태 확인' : '가게 정보 입력'}
                    </Link>
                  }
                />
              </div>
            )}
          </Card>
          <SupportPrograms />
        </>
      )}
    </AppLayout>
  )
}
