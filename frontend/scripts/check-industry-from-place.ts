// 카카오 장소 분류 → 업종 이름 표의 자체 점검. 사용: npx tsx scripts/check-industry-from-place.ts
import assert from 'node:assert/strict'
import { industryNameFromPlace } from '../src/lib/onboarding/industryFromPlace'

const cases: [string, string | undefined][] = [
  ['음식점 > 한식 > 국밥', '한식·국밥'],
  ['음식점 > 한식 > 육류,고기 > 삼겹살', '고깃집'],
  ['음식점 > 한식 > 해물,생선 > 조개', '해물·조개구이'],
  ['음식점 > 간식 > 제과,베이커리', '베이커리'],
  ['음식점 > 카페 > 커피전문점', '카페'],
  ['음식점 > 술집 > 실내포장마차', '주점·포차'],
  ['가정,생활 > 반려동물 > 애견미용', '반려동물 미용'],
  ['서비스,산업 > 미용 > 미용실', '미용실'],
  ['교육,학습 > 학원', undefined],
]
for (const [category, expected] of cases)
  assert.equal(industryNameFromPlace(category), expected, category)
console.log(`industryFromPlace: ${cases.length}건 통과`)
