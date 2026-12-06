# 사모이로 · 사장님의 1분 경영회의

Samoiro AI Hackathon 2026 출품작입니다. 가게 주소와 업종만 넣으면 이번 주 주변 행사, 관심 품목 가격, 날씨, 지역 혼잡도, 지원사업을 모아 1분이면 읽는 브리핑과 할 일로 정리해 드려요. 숫자는 서버가 공공데이터에서 계산하고, AI는 그 근거를 바탕으로 할 일 문장만 씁니다.

[바로 보기](https://samoiro-hackathon.pages.dev) · 지금은 서버를 내려 두어 저장해 둔 예시 가게(이문설농탕, 학림다방)로 둘러볼 수 있어요.

## 화면 둘러보기

### 1. 가게 정보 입력

가게 이름으로 주소를 찾고 업종을 고르면 시작할 수 있어요. 운영 형태와 관심 원자재·부자재를 더하면 브리핑이 더 구체적이 돼요.

![가게 정보 입력 화면](docs/images/readme/onboarding.png)

### 2. 분석 진행

가게 정보 확인, 주변 행사 조회, 품목 가격 조회, 준비할 일 정리를 차례로 보여줘요.

![분석 진행 화면](docs/images/readme/progress.png)

### 3. 오늘의 1분 경영회의

이번 주 중요한 변화 3가지와 먼저 할 일 3개를 한 화면에 모았어요. 오른쪽 "오늘 확인할 일"에서 할 일을 체크하거나 해당 없음으로 넘길 수 있어요.

![대시보드 화면](docs/images/readme/dashboard.png)

### 4. 근거 자세히 보기

모든 숫자에 출처와 기준 시각을 붙였어요.

| 주변 예정 행사 | 관심 품목 가격 |
| --- | --- |
| 가게에서 1.5km 안 행사와 행사별 준비할 일 (서울시 문화행사 정보) | 4주 변동률로 나눈 가격 단계와 추천 할 일 (한국농수산식품유통공사) |
| ![주변 예정 행사](docs/images/readme/events.png) | ![관심 품목 가격](docs/images/readme/prices.png) |
| **지역 현황** | **마감 임박 지원사업** |
| 지금 혼잡도, 날씨, 앞으로 12시간 예상 인구 (서울 실시간 도시데이터) | 서울 소상공인 대상 공고를 마감 순으로 (기업마당) |
| ![지역 현황](docs/images/readme/area.png) | ![마감 임박 지원사업](docs/images/readme/support.png) |

### 5. 모바일

같은 내용을 한 줄로 쌓고, 오늘 확인할 일은 아래 막대에서 열어요.

<img src="docs/images/readme/mobile.png" alt="모바일 대시보드 화면" width="320" />

## 처음 클론하면

레포 루트에서 한 번 실행해 git 훅(husky)을 켭니다.

```sh
npm install
```

- `server/`: Spring Boot 백엔드 ([server/README.md](server/README.md))
- `frontend/`: React 프론트엔드 ([frontend/README.md](frontend/README.md))
- `ai-server/`: 할 일 문장을 쓰는 FastAPI 서버 ([ai-server/README.md](ai-server/README.md))

## 브랜치 이름 규칙

```
{영역}/{종류}/{이니셜}/{YYMMDD}/{작업-설명}
```

| 자리 | 값 |
| --- | --- |
| 영역 | `fe` 프론트, `be` 백엔드, `common` 공통·루트 설정 |
| 종류 | `feature`, `bugfix`, `hotfix`, `chore` |
| 이니셜 | 영문 소문자 2~4자 |
| 날짜 | 브랜치를 만든 날 (예: `261109`) |
| 작업 설명 | 영문 소문자, 숫자, `-` |

예: `be/feature/jm/261109/public-data-api`, `fe/bugfix/dw/261110/login-redirect`

규칙에 맞지 않으면 커밋·푸시가 막힙니다 (`main` 제외). 이름 바꾸기: `git branch -m <새-이름>`

## 커밋 메시지 규칙

```
{종류}({범위}): {설명}
```

| 자리 | 값 |
| --- | --- |
| 종류 | `feat` 기능, `fix` 버그 수정, `refactor`, `style` 포맷, `docs`, `test`, `chore` 설정·잡무, `perf`, `build`, `ci`, `revert` |
| 범위 | 생략 가능. `server`, `frontend`, `ai-server` 등 영문 소문자, 숫자, `-` |
| 설명 | **한글**로 씀. 첫 줄 100자 이하. 호환이 깨지는 변경은 `feat(server)!: ...`처럼 `!`를 붙임 |

예: `feat(server): aT 가격 추이 API 추가`, `fix(frontend): 로그인 후 원래 페이지로 이동`, `chore: husky 훅 추가`

커밋 본문과 PR 제목·본문도 한글로 씁니다. 종류·범위, 코드·파일 이름 같은 고유명사는 영문 그대로 둡니다.

규칙에 맞지 않으면 커밋이 막힙니다. git이 만드는 `Merge ...`, `Revert ...` 메시지는 검사하지 않습니다. 메시지 고치기: `git commit --amend`

## 커밋할 때 자동 검사

- 브랜치 이름 검사 (커밋, 푸시)
- 커밋 메시지 검사 (`.husky/check-commit-msg.sh`)
- 프론트 파일: 커밋하는 파일만 Prettier 정리 + ESLint (`frontend/.lintstagedrc.json`)
