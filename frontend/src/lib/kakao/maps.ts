import { Loader } from 'react-kakao-maps-sdk'
import type { AddressResult } from '@/types/search'

const appkey = import.meta.env.VITE_KAKAO_MAP_JS_KEY?.trim()
export const kakaoOptions = appkey
  ? {
      appkey,
      url: 'https://dapi.kakao.com/v2/maps/sdk.js',
      libraries: ['services'] satisfies 'services'[],
    }
  : undefined

// 가게 이름(장소)과 주소를 함께 찾는다. 장소를 먼저, 같은 좌표는 한 번만 보여준다
export async function searchAddresses(
  keyword: string,
): Promise<AddressResult[]> {
  if (!kakaoOptions) throw new Error('지도 설정이 필요해요.')
  await new Loader(kakaoOptions).load()
  const services = kakao.maps.services

  const places = new Promise<AddressResult[] | null>((resolve) =>
    new services.Places().keywordSearch(keyword, (rows, status) =>
      resolve(
        status === services.Status.ERROR
          ? null
          : rows.map((place) => ({
              placeName: place.place_name,
              placeCategory: place.category_name,
              road: place.road_address_name || place.address_name,
              jibun: place.address_name,
              latitude: Number(place.y),
              longitude: Number(place.x),
            })),
      ),
    ),
  )
  const addresses = new Promise<AddressResult[] | null>((resolve) =>
    new services.Geocoder().addressSearch(keyword, (rows, status) =>
      resolve(
        status === services.Status.ERROR
          ? null
          : rows.map((row) => ({
              road: row.road_address?.address_name || row.address_name,
              jibun: row.address?.address_name ?? '',
              latitude: Number(row.y),
              longitude: Number(row.x),
            })),
      ),
    ),
  )
  const [placeRows, addressRows] = await Promise.all([places, addresses])
  // 둘 다 실패했을 때만 오류로 본다. 한쪽만 되면 그 결과를 보여준다
  if (!placeRows && !addressRows) throw new Error('주소를 불러오지 못했어요.')
  const seen = new Set<string>()
  return [...(placeRows ?? []), ...(addressRows ?? [])].filter((row) => {
    const key = `${row.latitude}:${row.longitude}`
    if (
      !row.road ||
      !Number.isFinite(row.latitude) ||
      !Number.isFinite(row.longitude) ||
      seen.has(key)
    )
      return false
    seen.add(key)
    return true
  })
}
