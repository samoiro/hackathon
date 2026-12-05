// 모바일에서 긴 목록은 앞 두 개만 보여주고 나머지는 '더 보기'로 펼친다. PC는 전부 보여준다
export const MOBILE_PREVIEW = 2

export const hiddenOnMobile = (index: number, expanded: boolean) =>
  !expanded && index >= MOBILE_PREVIEW ? 'max-lg:hidden' : ''
