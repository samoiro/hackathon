import { App, Button, Checkbox, Popconfirm, Tag } from 'antd'
import { useId, useState } from 'react'
import { LuBan, LuCheck, LuChevronDown, LuChevronUp, LuX } from 'react-icons/lu'
import DueBadge from '@/components/dashboard/DueBadge'
import { useSuggestionFeedback } from '@/lib/api/analysis'
import { useTodos } from '@/lib/dashboard/todos'
import type { Todo } from '@/types/todo'

// AI 추천(강추) 한 줄: 이유 · 준비 기한 · 이미 했어요 · 해당 없어요.
// 해당 없어요는 추천 카드와 같은 피드백을 보내고 목록에서 뺀다 (다음 분석에서도 제외)
function StrongItem({ todo, analysisId }: { todo: Todo; analysisId: string }) {
  const { toggleDone, dismiss } = useTodos()
  const { notification } = App.useApp()
  const vote = useSuggestionFeedback(analysisId, todo.id, {
    onSuccess: () => {
      dismiss(todo.id)
      notification.open({
        role: 'status',
        icon: <LuCheck aria-hidden className="text-primary-300" />,
        title: <span className="text-body-strong">알려 주셔서 고마워요</span>,
        description: (
          <span className="text-caption">
            사장님 의견을 반영해 다음 추천을 더 잘 맞춰 드릴게요.
          </span>
        ),
        duration: 5,
        closable: false,
      })
    },
    onError: () =>
      notification.error({
        title: '의견을 저장하지 못했어요. 다시 시도해 주세요.',
      }),
  })

  return (
    <li className="flex items-start gap-3 py-3">
      <Checkbox
        checked={false}
        onChange={() => toggleDone(todo.id)}
        aria-label={`${todo.title} 완료`}
        className="mt-1"
      />
      <div className="min-w-0 flex-1">
        <p className="text-item">{todo.title}</p>
        <p className="mt-1 flex gap-1">
          <Tag color="#241a0d" variant="solid">
            강추
          </Tag>
          <Tag>{todo.tag}</Tag>
        </p>
        {todo.reason && (
          <p className="mt-1 text-caption text-muted">이유 · {todo.reason}</p>
        )}
        <p className="mt-2">
          <DueBadge dueDate={todo.dueDate} />
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button
            size="small"
            icon={<LuCheck aria-hidden />}
            onClick={() => toggleDone(todo.id)}
          >
            이미 했어요
          </Button>
          <Button
            size="small"
            icon={<LuBan aria-hidden />}
            loading={vote.isPending}
            onClick={() => vote.mutate('NOT_RELEVANT')}
          >
            해당 없어요
          </Button>
        </div>
      </div>
    </li>
  )
}

// 직접 추가한 할 일: 체크 · 준비 기한 · 삭제(확인 창)
function AddedItem({ todo }: { todo: Todo }) {
  const { remove, toggleDone } = useTodos()
  return (
    <li className="flex items-start gap-3 py-3">
      <Checkbox
        checked={false}
        onChange={() => toggleDone(todo.id)}
        aria-label={`${todo.title} 완료`}
        className="mt-1"
      />
      <div className="min-w-0 flex-1">
        <p className="text-item">{todo.title}</p>
        <p className="mt-1 flex gap-1">
          <Tag className="border-fg">직접 추가</Tag>
          <Tag>{todo.tag}</Tag>
        </p>
        <p className="mt-2">
          <DueBadge dueDate={todo.dueDate} />
        </p>
      </div>
      {/* 삭제 확인(BI-PC-05): 아이콘 없이 제목·설명, 같은 너비의 아니요 / 예, 삭제해요(빨강) */}
      <Popconfirm
        icon={null}
        placement="topRight"
        title={<span className="text-item">정말 삭제할까요?</span>}
        description={
          <span className="text-caption text-muted">
            ‘{todo.title}’이 오늘 확인할 일에서 빠져요. 추천 할 일에서 다시 담을
            수 있어요.
          </span>
        }
        okText="예, 삭제해요"
        cancelText="아니요"
        classNames={{ root: 'w-100 max-w-[calc(100vw-32px)]' }}
        okButtonProps={{
          danger: true,
          size: 'middle',
          className: 'w-[calc(50%-4px)]',
        }}
        cancelButtonProps={{
          size: 'middle',
          className: 'w-[calc(50%-4px)]',
        }}
        onConfirm={() => remove(todo.id)}
      >
        <Button
          type="text"
          size="small"
          aria-label={`${todo.title} 지우기`}
          icon={<LuX aria-hidden />}
        />
      </Popconfirm>
    </li>
  )
}

function GroupHeading({ title }: { title: string }) {
  return <h3 className="mt-4 text-body-strong first:mt-0">{title}</h3>
}

// 오늘 확인할 일(피드백 반영안): AI 추천 · 직접 추가 · 완료한 일(접힘) 세 묶음.
// 제목·진행률은 감싸는 위젯(TodayChecklistBar)이 보여주므로 목록만 그린다
export default function TodayChecklist({ analysisId }: { analysisId: string }) {
  const { todos, toggleDone } = useTodos()
  const doneListId = useId()
  const [doneOpen, setDoneOpen] = useState(false)
  const strong = todos.filter((todo) => todo.strong && !todo.done)
  const added = todos.filter((todo) => !todo.strong && !todo.done)
  const done = todos.filter((todo) => todo.done)

  return (
    <>
      {strong.length > 0 && (
        <>
          <GroupHeading title={`AI 추천 · ${strong.length}`} />
          <ul className="flex flex-col divide-y divide-divider">
            {strong.map((todo) => (
              <StrongItem key={todo.id} todo={todo} analysisId={analysisId} />
            ))}
          </ul>
        </>
      )}

      {added.length > 0 && (
        <>
          <GroupHeading title={`직접 추가 · ${added.length}`} />
          <ul className="flex flex-col divide-y divide-divider">
            {added.map((todo) => (
              <AddedItem key={todo.id} todo={todo} />
            ))}
          </ul>
        </>
      )}

      {done.length > 0 && (
        <div className="mt-3 rounded-xl bg-canvas">
          <button
            type="button"
            aria-expanded={doneOpen}
            aria-controls={doneListId}
            onClick={() => setDoneOpen((open) => !open)}
            className="flex min-h-11 w-full items-center gap-2 px-3 text-caption font-semibold"
          >
            <LuCheck aria-hidden className="text-success" />
            완료한 일 · {done.length}
            <span className="ml-auto flex items-center gap-1 text-muted">
              {doneOpen ? '접기' : '펼치기'}
              {doneOpen ? (
                <LuChevronUp aria-hidden />
              ) : (
                <LuChevronDown aria-hidden />
              )}
            </span>
          </button>
          {doneOpen && (
            <ul id={doneListId} className="reveal px-3 pb-2">
              {done.map((todo) => (
                <li key={todo.id} className="py-1">
                  <Checkbox checked onChange={() => toggleDone(todo.id)}>
                    <span className="text-caption text-muted line-through">
                      {todo.title}
                    </span>
                  </Checkbox>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  )
}
