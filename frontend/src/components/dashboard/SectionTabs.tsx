import { useEffect, useState } from 'react'

const SECTIONS = [
  { id: 'events', label: '행사' },
  { id: 'prices', label: '관심 품목' },
  { id: 'area', label: '지역 현황' },
  { id: 'support', label: '지원사업' },
]

// 대시보드 섹션 바로가기. 내용을 바꾸는 탭이 아니라 링크라서 nav로 두고(리뷰 F-03),
// 스크롤해도 위에 붙어 있어서 어디서든 옮겨 갈 수 있고 지금 보는 섹션을 채운 칩으로 알려 준다
export default function SectionTabs() {
  const [current, setCurrent] = useState(SECTIONS[0].id)

  useEffect(() => {
    // 화면 위쪽 띠(30~40%)에 걸친 섹션들. 두 칸 배치에서는 여럿이 걸리므로 목록 순서상 앞의 것을 고른다
    const visible = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(({ target, isIntersecting }) =>
          isIntersecting ? visible.add(target.id) : visible.delete(target.id),
        )
        const first = SECTIONS.find(({ id }) => visible.has(id))
        if (first) setCurrent(first.id)
      },
      { rootMargin: '-30% 0px -60% 0px' },
    )
    SECTIONS.forEach(({ id }) => {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    })
    return () => observer.disconnect()
  }, [])

  return (
    <nav
      aria-label="섹션 바로가기"
      data-section-nav
      className="sticky top-0 z-[5] -mx-4 bg-canvas/95 px-4 py-2 backdrop-blur lg:mx-0 lg:px-0"
    >
      <ul className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
        {SECTIONS.map(({ id, label }) => (
          <li key={id} className="shrink-0">
            <a
              href={`#${id}`}
              aria-current={current === id ? 'location' : undefined}
              onClick={() => setCurrent(id)}
              className="flex min-h-11 items-center rounded-full border border-line-strong bg-surface px-4 text-caption font-semibold whitespace-nowrap text-muted hover:text-fg aria-[current]:border-fg aria-[current]:bg-fg aria-[current]:text-surface lg:min-h-9"
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
