import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { Alert, Button, Input, Radio, Spin, Tag, type InputRef } from 'antd'
import { useRef, useState } from 'react'
import { LuCircleAlert, LuInfo, LuSearch, LuStore } from 'react-icons/lu'
import EmptyState from '@/components/common/EmptyState'
import ResponsiveDialog from '@/components/common/ResponsiveDialog'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { validate } from '@/lib/api/generated'
import { searchAddresses } from '@/lib/kakao/maps'
import type { StoreLocation } from '@/types/search'

const isSeoul = (road: string) => /^서울(?:특별시)?\s/.test(road)

export default function LocationSearchModal({
  open,
  onClose,
  location,
  onSelect,
}: {
  open: boolean
  onClose: () => void
  location?: StoreLocation
  // category: 고른 결과가 장소면 카카오 분류. 입력 화면이 업종을 미리 고르는 데 쓴다
  onSelect: (value: StoreLocation, category?: string) => void
}) {
  const [keyword, setKeyword] = useState(location?.address.road ?? '')
  const [selected, setSelected] = useState(location?.address)
  const [name, setName] = useState(location?.name ?? '')
  const [category, setCategory] = useState<string>()
  const searchInput = useRef<InputRef>(null)
  const query = useDebouncedValue(keyword.trim())
  const {
    data: results = [],
    isFetching,
    isError,
  } = useQuery({
    queryKey: ['search', 'kakao-address', query],
    queryFn: () => searchAddresses(query),
    // 지원하는 서울 결과를 위로 올린다. 같은 묶음 안에서는 카카오 순서를 지킨다(안정 정렬)
    select: (rows) =>
      rows.toSorted(
        (a, b) => Number(isSeoul(b.road)) - Number(isSeoul(a.road)),
      ),
    enabled: open && Boolean(query),
    placeholderData: keepPreviousData,
    retry: false,
  })

  const outsideSeoul = Boolean(selected && !isSeoul(selected.road))
  const validation = useMutation({
    mutationFn: async ({ address }: StoreLocation) => {
      const { data } = await validate({
        body: {
          roadAddress: address.road,
          latitude: address.latitude,
          longitude: address.longitude,
        },
        throwOnError: true,
      })
      if (typeof data?.valid !== 'boolean') {
        throw new Error('주소 검증 응답을 확인할 수 없어요.')
      }
      return data
    },
  })
  const validationMessage = validation.isError
    ? '주소를 확인하지 못했어요. 다시 시도해 주세요.'
    : validation.data?.valid === false
      ? validation.data.message ||
        '이 주소는 사용할 수 없어요. 다른 주소를 골라 주세요.'
      : null
  const error = outsideSeoul
    ? '서울 밖 주소는 아직 지원하지 않아요. 서울 안의 가게 주소를 골라 주세요.'
    : validationMessage

  function close() {
    validation.reset()
    onClose()
  }

  return (
    <ResponsiveDialog
      open={open}
      onClose={close}
      afterOpenChange={(visible) => {
        // 열 때마다 바로 입력할 수 있게 검색칸으로 포커스를 옮긴다
        if (visible) return searchInput.current?.focus()
        setKeyword(location?.address.road ?? '')
        setSelected(location?.address)
        setName(location?.name ?? '')
        setCategory(undefined)
      }}
      title="가게 위치 검색"
      width={560}
      height="42.3125rem" // 기본 글자 크기에서 검색 결과 두 건이 들어가는 팝업 높이
      footer={
        <>
          <Button className="max-lg:hidden" onClick={close}>
            취소
          </Button>
          <Button
            type="primary"
            loading={validation.isPending}
            disabled={!selected || !name.trim() || outsideSeoul}
            onClick={() => {
              if (!selected || validation.isPending) return
              validation.mutate(
                { name: name.trim(), address: selected },
                {
                  onSuccess: (result, value) => {
                    if (result.valid) {
                      validation.reset()
                      onSelect(value, category)
                    }
                  },
                },
              )
            }}
          >
            {location ? '이 주소로 변경' : '이 주소로 정하기'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-6 py-2">
        <section aria-labelledby="location-label">
          <div className="mb-2 flex items-center gap-2">
            <label
              id="location-label"
              htmlFor="location-search"
              className="text-item"
            >
              가게 위치
            </label>
            <Tag>필수</Tag>
          </div>
          <Input
            ref={searchInput}
            id="location-search"
            placeholder="예: 합정 국밥집, 양화로 45"
            allowClear
            disabled={validation.isPending}
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            suffix={isFetching ? <Spin size="small" /> : null}
            prefix={<LuSearch aria-hidden />}
          />
          <div className="mt-3 mb-2 flex justify-between text-caption text-muted">
            <span className="font-semibold" aria-live="polite">
              {isFetching
                ? '찾는 중…'
                : query && `검색 결과 ${results.length}건`}
            </span>
            <span>가게 이름이나 주소로 찾아요</span>
          </div>
          {isError && (
            <Alert type="error" showIcon title="주소를 불러오지 못했어요." />
          )}
          {Boolean(query) &&
            results.length === 0 &&
            !isFetching &&
            !isError && (
              <EmptyState
                title="검색 결과가 없어요."
                description="가게 이름이나 도로명, 지번으로 다시 찾아 주세요."
              />
            )}
          <Radio.Group
            disabled={validation.isPending}
            value={
              selected
                ? `${selected.latitude}:${selected.longitude}`
                : undefined
            }
            onChange={(event) => {
              validation.reset()
              const row = results.find(
                (item) =>
                  `${item.latitude}:${item.longitude}` === event.target.value,
              )
              if (!row) return
              // 장소 이름은 저장하는 주소에 넣지 않고, 가게 이름이 비었거나 다른 결과의 장소 이름 그대로일 때만 바꿔 준다(직접 쓴 이름은 둔다)
              const { placeName, placeCategory, ...address } = row
              setSelected(address)
              setCategory(placeCategory)
              const autoName =
                !name.trim() || results.some((item) => item.placeName === name)
              if (placeName && autoName) setName(placeName)
            }}
            className="flex max-h-[calc(10.25rem+4px)] w-full flex-col gap-2 overflow-y-auto"
            aria-label="검색 결과"
          >
            {results.map((result) => (
              <Radio
                key={`${result.latitude}:${result.longitude}:${result.road}`}
                value={`${result.latitude}:${result.longitude}`}
                className="m-0 flex shrink-0 items-center rounded-xl border border-divider p-4 has-[:checked]:border-primary-700 has-[:checked]:bg-primary-50"
              >
                <span className="flex items-center gap-2 text-body-strong">
                  {result.placeName ?? result.road}
                  {/* 고르기 전에 지원 지역인지 보이게 한다 */}
                  {!isSeoul(result.road) && <Tag>서울 밖</Tag>}
                </span>
                <span className="block text-caption text-muted">
                  {result.placeName ? result.road : result.jibun}
                </span>
              </Radio>
            ))}
          </Radio.Group>
          {/* 안내와 오류를 같은 자리·같은 모양으로 두고 색과 아이콘만 바꾼다 */}
          <p
            aria-live="polite"
            className={`mt-3 flex items-center gap-2 rounded-xl p-4 text-caption ${error ? 'bg-stage-rise-1 text-rise' : 'bg-canvas text-muted'}`}
          >
            {error ? (
              <LuCircleAlert aria-hidden className="shrink-0" />
            ) : (
              <LuInfo aria-hidden className="shrink-0" />
            )}
            {error ??
              '현재 서울 지역만 지원해요. 주소를 바꾸면 주변 행사를 다시 찾아요.'}
          </p>
        </section>

        <section className="border-t border-divider pt-6">
          <div className="mb-2 flex items-center gap-2">
            <label htmlFor="store-name" className="text-item">
              가게 이름
            </label>
            <Tag>필수</Tag>
          </div>
          <Input
            id="store-name"
            placeholder="간판에 적힌 이름"
            maxLength={40}
            disabled={validation.isPending}
            value={name}
            onChange={(event) => setName(event.target.value)}
            prefix={<LuStore aria-hidden />}
          />
          <p className="mt-2 text-caption text-muted">
            브리핑과 대시보드 위쪽에 이 이름으로 보여드려요.
          </p>
        </section>
      </div>
    </ResponsiveDialog>
  )
}
