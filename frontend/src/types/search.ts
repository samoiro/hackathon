export type SearchOption = { value: string; label: string }

export type Address = {
  road: string
  jibun: string
  latitude: number
  longitude: number
}
export type StoreLocation = { name: string; address: Address }
// 위치 검색 결과. 가게 이름으로 찾은 장소면 장소 이름과 카카오 분류(업종 추정용)가 붙는다 (저장하는 주소에는 넣지 않는다)
export type AddressResult = Address & {
  placeName?: string
  placeCategory?: string
}

export type InterestItemGroup = 'raw' | 'sub'
export type InterestItem = { id: number; name: string }
export type InterestItems = Record<InterestItemGroup, InterestItem[]>
