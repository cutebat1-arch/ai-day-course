# 오늘, AI 추천대로 살아보기

동행(혼자/연인/부모님/친구)·기분(설레는/차분한/신나는/맛있는)·예산(가볍게/보통/특별하게)을 고르면,
이번 주 AI들이 가장 많이 추천한 것들로 오전부터 저녁까지 하루 코스를 짜 주는 챌린지형 웹 서비스입니다.
순위는 [GenRank.com](https://www.genrank.com/ko-kr)이 매주 AI 답변을 모아 측정한 추천 순위이며,
각 항목에 순위·지난주 순위·측정 주와 "출처: GenRank.com" 표기, GenRank 카테고리 페이지 링크를 붙였습니다.

GenRank 개발·영상 공모전 2027 개발 트랙 출품작입니다.

## 실행 방법

빌드 도구가 필요 없는 정적 사이트입니다.

```bash
# 방법 1: 로컬 서버 (권장)
cd genrank-app
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000 열기

# 방법 2: index.html 파일을 브라우저로 바로 열기
```

## 파일 구성

| 파일 | 역할 |
| --- | --- |
| `index.html` | 첫 화면. 조건 선택 → 코스 생성 |
| `date.html` / `parents.html` / `solo.html` / `friends.html` | 테마 코스 정적 페이지 (첫 HTML에 실제 코스 포함, 페이지별 title·description·og 태그) |
| `style.css` | 종이 영수증/일정표 질감 디자인, 모바일 우선 |
| `data.js` | GenRank API 실제 응답에서 만든 순위 데이터 (측정 주 2026-12-20 시작) |
| `course.js` | 코스 생성 규칙. 입력 조합마다 카테고리 구성과 순위 구간이 달라지고, 같은 날짜·같은 입력이면 같은 코스(날짜 시드) |
| `app.js` | 화면 동작. 해본 항목 체크(localStorage), 완료율, 공유(클립보드/텍스트 공유), 다른 코스 뽑기 |
| `og.png` | 공유 미리보기 이미지 |
| `tools/generate-pages.mjs` | 테마 페이지 4개를 `data.js` + `course.js`로 다시 생성하는 스크립트 |

## 사용한 GenRank API

- 기본 주소: `https://www.genrank.com/api/v2` (인증: `Authorization: Bearer <key>`, 서버에서만 호출)
- 사용 경로: `GET /api/v2/categories/{key}/rankings?language=ko&limit=20`
  - 사용한 카테고리 키: `places-dining`, `places-cafes`, `places-cultural`, `places-entertainment`,
    `content-film`, `content-music`, `places-shopping`, `places-travel-attractions`,
    `products-food-snacks`, `places-dining-korean`, `places-dining-japanese`, `places-dining-western`,
    `products-food-coffee`, `content-gaming`, `places-sports`
- API 키는 이 저장소와 화면 어디에도 포함되어 있지 않습니다. 데이터는 서버에서 미리 받아
  `data.js`로 구워 넣은 정적 스냅샷이며, 측정 주와 출처를 화면에 표시합니다.

## 데이터 갱신 방법

새 측정 주가 나오면:

1. 서버(키를 보관한 곳)에서 카테고리별 순위를 다시 받습니다.
   `GET https://www.genrank.com/api/v2/categories/{key}/rankings?language=ko&limit=20`
2. 응답의 `rankings` 배열에서 `name`, `rank`, `previous_rank`, `score`만 추려
   `data.js`의 `GENRANK_DATA.categories`를 교체하고 `weekStart`를 새 측정 주로 바꿉니다.
3. 테마 페이지를 다시 생성합니다: `node tools/generate-pages.mjs`
4. `index.html`과 테마 페이지의 측정 주 표기, `og.png`의 날짜를 새 주로 맞춥니다.

## 코스 생성 규칙 요약

- 동행이 기본 구성을 정합니다. 예: 부모님 = 박물관·한식·카페·관광 명소·음악,
  연인 = 관광 명소·양식·카페·쇼핑·영화, 혼자 = 박물관·한식·커피·음악·영화.
- 기분이 일부 시간대를 바꿉니다. 예: 차분한 = 오전 박물관·오후 커피·늦은 오후 음악,
  신나는 = 놀이시설·스포츠·게임, 맛있는 = 일식 점심·간식·식당 저녁.
- 예산은 순위 구간과 저녁 구성을 바꿉니다. 가볍게 = 4~12위, 보통 = 1~6위, 특별하게 = 1~3위만.
- 날짜+조건을 시드로 써서 같은 날 같은 조건이면 같은 코스가 나오고,
  "다른 코스 뽑기"를 누르면 변형 번호가 올라가 다른 조합이 나옵니다.
- 카테고리에 항목이 없으면 빈 칸 안내 문구를 보여줍니다.

## AI 코딩 도구 사용 표시

이 작품은 AI 코딩 도구 **Muse**를 사용해 만들었습니다.
코스 문구와 디자인, 생성 규칙, 정적 페이지 생성 스크립트까지 Muse와 함께 작성했고,
순위 데이터는 GenRank.com API의 실제 응답을 사용했습니다.

## 배포 메모

- 어떤 정적 호스팅에도 폴더째 올리면 됩니다. `noindex`는 없습니다.
- 배포 후에는 각 페이지의 `og:image`를 절대 URL(`https://배포주소/og.png`)로 바꾸는 것을 권장합니다.
- GenRank 카테고리 링크는 `https://www.genrank.com/ko-kr/c/{key}` 형식을 사용합니다.
