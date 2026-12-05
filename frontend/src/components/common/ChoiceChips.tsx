import { Radio } from 'antd'
import type { ReactNode } from 'react'
import { LuCheck, LuCircleCheck } from 'react-icons/lu'

// 선택할 수 있는 타일(docs/screen.md §5)과 같은 모양: 평소 line-strong 테두리, 고르면 primary 테두리·배경·체크
const SELECTED =
  'has-[:checked]:border-primary-700 has-[:checked]:font-semibold has-[:checked]:text-brand-text has-[:checked]:ring-1 has-[:checked]:ring-primary-700 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus [&_.ant-radio]:sr-only'

// 하나만 고르는 칩(필터 등). 네이티브 라디오라 화살표 키로 옮겨 다니고, 선택은 색 + 체크 + 굵기로 보여준다(리뷰 F-02)
export default function ChoiceChips<T extends string>({
  label,
  options,
  value,
  onChange,
  block = false,
}: {
  label: string
  options: { value: T; label: string; icon?: ReactNode }[]
  value?: T
  onChange: (value: T) => void
  // 칸을 꽉 채우는 타일 (운영 형태 등). 아이콘이 있으면 라벨 위에 둔다
  block?: boolean
}) {
  return (
    <Radio.Group
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={block ? 'grid grid-cols-3 gap-2' : 'flex flex-wrap gap-2'}
    >
      {options.map((option) =>
        block ? (
          <Radio
            key={option.value}
            value={option.value}
            className={`m-0 flex cursor-pointer rounded-xl border border-line-strong bg-surface text-caption has-[:checked]:bg-primary-50 ${SELECTED} [&_.ant-radio-label]:w-full`}
          >
            <span className="relative flex min-h-16 w-full flex-col items-center justify-center gap-1 px-2 py-3 text-center">
              {value === option.value && (
                <LuCircleCheck
                  aria-hidden
                  className="absolute top-1.5 right-1.5 text-primary-700"
                />
              )}
              {option.icon && (
                <span aria-hidden className="flex gap-1">
                  {option.icon}
                </span>
              )}
              {option.label}
            </span>
          </Radio>
        ) : (
          <Radio
            key={option.value}
            value={option.value}
            className={`m-0 flex h-9 cursor-pointer items-center rounded-full border border-line-strong bg-surface px-3 text-caption has-[:checked]:bg-primary-50 ${SELECTED}`}
          >
            <span className="flex items-center gap-1">
              {value === option.value && <LuCheck aria-hidden />}
              {option.label}
            </span>
          </Radio>
        ),
      )}
    </Radio.Group>
  )
}
