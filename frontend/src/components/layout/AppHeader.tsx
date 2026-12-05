import { Button } from 'antd'
import { useState, type ReactNode } from 'react'
import ResponsiveDialog from '@/components/common/ResponsiveDialog'
import DisplaySettingsPopover from '@/components/layout/DisplaySettingsPopover'
import { clearOnboardingDraft } from '@/lib/onboarding/draft'

// 헤더 v3: 로고 · 상황 영역(화면마다 하나) · 글자·화면 설정. PC 높이 72·좌우 80, 모바일은 한 줄 56·좌우 16에 로고 글자를 빼고 심볼만 둔다
export default function AppHeader({
  context,
  showSettingsCoach = false,
  width = 'max-w-[1280px]',
}: {
  context?: ReactNode
  showSettingsCoach?: boolean
  width?: string
}) {
  const [restartOpen, setRestartOpen] = useState(false)

  return (
    <header className="border-b border-divider bg-surface">
      <div
        className={`relative mx-auto grid h-14 ${width} grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 lg:h-18 lg:gap-5 lg:px-20`}
      >
        {/* 로고: 누르면 확인 뒤 처음부터 새로 시작한다. 모바일은 글자를 화면에서 빼고 낭독기에만 남긴다 */}
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setRestartOpen(true)}
          // 모바일은 심볼만 보여서 누르는 영역을 48로 넓히고 바깥 여백으로 자리를 맞춘다
          className="flex items-center gap-3 rounded-xl text-left whitespace-nowrap max-lg:-m-2 max-lg:p-2"
        >
          <img src="/images/logo.svg" alt="" width={32} height={32} />
          <span className="max-lg:sr-only">
            {/* 이름과 슬로건을 한 덩어리로 붙인다: 이름 줄 높이를 34 → 28로 */}
            <span className="block font-brand text-title leading-7">
              사모이로
            </span>
            <span className="block font-brand text-tag font-normal text-muted">
              사장님의 1분 경영회의
            </span>
          </span>
          <span className="sr-only">, 처음 화면으로</span>
        </button>
        <div className="flex min-w-0">{context}</div>
        <DisplaySettingsPopover showCoach={showSettingsCoach} />
      </div>
      <ResponsiveDialog
        open={restartOpen}
        onClose={() => setRestartOpen(false)}
        title="처음 화면으로 갈까요?"
        footer={
          <>
            <Button
              className="max-lg:hidden"
              onClick={() => setRestartOpen(false)}
            >
              취소
            </Button>
            <Button
              type="primary"
              onClick={() => {
                clearOnboardingDraft()
                // 입력 화면이 이미 열려 있어도 빈 입력으로 다시 그리도록 새로 불러온다
                window.location.assign('/')
              }}
            >
              처음부터 시작하기
            </Button>
          </>
        }
      >
        <p className="text-body">
          입력한 가게 정보를 지우고 처음부터 다시 입력해요. 지금 브리핑은 처음
          화면의 ‘지난 브리핑 다시 보기’로 다시 볼 수 있어요.
        </p>
      </ResponsiveDialog>
    </header>
  )
}
