/* 테마 코스 정적 페이지(date/parents/solo/friends.html)를 생성합니다.
   데이터(data.js)가 갱신되면 다시 실행하세요: node tools/generate-pages.mjs
   사이트 자체는 빌드 없이 그대로 열립니다. */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = require(join(root, 'data.js'));
const C = require(join(root, 'course.js'));

const SEED_DATE = '2026-12-22'; /* 정적 코스의 기준 날짜 (같은 입력 = 같은 코스) */

const THEMES = [
  {
    file: 'date.html', variant: 1, companion: 'couple', mood: 'flutter', budget: 'normal',
    title: '데이트 코스 — 오늘, AI 추천대로 살아보기',
    heading: '데이트 코스',
    lede: '연인과 설레는 하루. 이번 주 AI들이 가장 많이 추천한 명소, 양식당, 카페, 영화로 짠 코스예요.',
    desc: '이번 주 AI 추천 순위로 짠 데이트 코스. 관광 명소부터 양식당, 카페, 저녁 영화까지 시간대별로 정리했어요. 출처 GenRank.com, 측정 주 2026-12-20.'
  },
  {
    file: 'parents.html', variant: 1, companion: 'parents', mood: 'calm', budget: 'normal',
    title: '부모님 나들이 코스 — 오늘, AI 추천대로 살아보기',
    heading: '부모님 나들이',
    lede: '부모님과 차분한 하루. 박물관, 한식당, 카페, 그리고 이동 중에 들을 음악까지 무리 없는 순서로 짰어요.',
    desc: '부모님과 가기 좋은 차분한 나들이 코스. 이번 주 AI 추천 순위의 박물관, 한식당, 카페로 구성했어요. 출처 GenRank.com, 측정 주 2026-12-20.'
  },
  {
    file: 'solo.html', variant: 2, companion: 'solo', mood: 'calm', budget: 'light',
    title: '혼자 쉬는 날 코스 — 오늘, AI 추천대로 살아보기',
    heading: '혼자 쉬는 날',
    lede: '혼자 차분하게, 예산은 가볍게. 4위 아래에서 골라 뻔하지 않은 박물관, 한 끼, 커피, 영화로 짰어요.',
    desc: '혼자 쉬는 날을 위한 가벼운 코스. 이번 주 AI 추천 순위 4~12위에서 고른 박물관, 한식, 커피, 영화. 출처 GenRank.com, 측정 주 2026-12-20.'
  },
  {
    file: 'friends.html', variant: 4, companion: 'friends', mood: 'exciting', budget: 'normal',
    title: '친구랑 노는 날 코스 — 오늘, AI 추천대로 살아보기',
    heading: '친구랑',
    lede: '친구들과 신나는 하루. 놀이시설에서 시작해 맛집, 쇼핑, 간식, 집에 와서 게임 한 판으로 마무리해요.',
    desc: '친구들과 신나게 노는 하루 코스. 이번 주 AI 추천 순위의 엔터테인먼트 시설, 식당, 쇼핑 명소, 게임으로 구성했어요. 출처 GenRank.com, 측정 주 2026-12-20.'
  }
];

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const weekLabel = `${data.weekStart} 시작 주`;
const rankMove = (item) => item.prev == null
  ? '지난주 순위 없음'
  : item.prev === item.rank
    ? `지난주도 ${item.rank}위`
    : `지난주 ${item.prev}위 → 이번 주 ${item.rank}위`;

function stopHtml(stop) {
  if (!stop.item) {
    return `      <li class="stop" data-index="${stop.index}">
        <div class="when"><div class="time">${esc(stop.time)}</div><div class="slot">${esc(stop.slotLabel)}</div></div>
        <div class="empty-stop">이번 주 측정에서 「${esc(stop.categoryName)}」 칸에 넣을 항목을 찾지 못했어요. 첫 화면에서 조건을 바꿔 다시 뽑아 보세요.</div>
      </li>`;
  }
  const item = stop.item;
  const actions = [
    '<button type="button" class="check-btn" aria-pressed="false">해봤어요</button>',
    stop.hasMap ? `<a href="https://map.naver.com/p/search/${encodeURIComponent(item.name)}" target="_blank" rel="noopener">지도에서 찾기</a>` : '',
    `<a href="https://search.naver.com/search.naver?query=${encodeURIComponent(item.name)}" target="_blank" rel="noopener">검색해 보기</a>`
  ].join('');
  return `      <li class="stop" data-index="${stop.index}" data-time="${esc(stop.time)}" data-name="${esc(item.name)}" data-rank="${item.rank}" data-category="${esc(stop.categoryName)}">
        <div class="when"><div class="time">${esc(stop.time)}</div><div class="slot">${esc(stop.slotLabel)}</div></div>
        <div>
          <div class="cat">${esc(stop.categoryName)}</div>
          <div class="name">${esc(item.name)}</div>
          <p class="action">${esc(stop.action)}</p>
          <div class="rank-line">AI 추천 <b>${item.rank}위</b> · ${esc(rankMove(item))} · 측정 주 ${esc(weekLabel)}</div>
          <div class="rank-line">출처: <a href="https://www.genrank.com/ko-kr/c/${encodeURIComponent(stop.categoryKey)}" target="_blank" rel="noopener">GenRank.com 「${esc(stop.categoryName)}」 순위</a></div>
          <div class="stop-actions">${actions}</div>
        </div>
      </li>`;
}

const NAV = `  <nav class="themes" aria-label="테마 코스">
    <h2>다른 테마 코스</h2>
    <ul>
      <li><a href="index.html"><span class="t">내 조건으로 뽑기</span><span class="d">동행·기분·예산 고르기</span></a></li>
      <li><a href="date.html"><span class="t">데이트 코스</span><span class="d">연인 · 설레는 하루</span></a></li>
      <li><a href="parents.html"><span class="t">부모님 나들이</span><span class="d">부모님 · 차분한 하루</span></a></li>
      <li><a href="solo.html"><span class="t">혼자 쉬는 날</span><span class="d">혼자 · 차분한 하루</span></a></li>
      <li><a href="friends.html"><span class="t">친구랑</span><span class="d">친구 · 신나는 하루</span></a></li>
    </ul>
  </nav>`;

const FOOTER = `  <footer>
    <p>순위는 <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener">GenRank.com</a>이
    매주 AI 답변을 모아 만든 추천 순위예요(측정 주 ${esc(weekLabel)}, 방법론 ${esc(data.methodologyVersion)}).
    순위는 같은 카테고리·같은 주 안에서만 견줄 수 있어요.</p>
    <p>가게 영업시간과 가격은 가기 전에 한 번 확인하세요. 체크 기록은 이 기기의 브라우저에만 저장돼요.</p>
    <p>이 페이지는 AI 코딩 도구 Muse로 만들었어요.</p>
    <div class="barcode" aria-hidden="true"></div>
    <div class="barcode-label">GENRANK · ${esc(data.weekStart)}</div>
  </footer>`;

for (const theme of THEMES) {
  const course = C.buildCourse(data, {
    companion: theme.companion, mood: theme.mood, budget: theme.budget,
    dateISO: SEED_DATE, variant: theme.variant ?? 0
  });
  const title = C.courseTitle(course);
  const retry = `index.html?companion=${theme.companion}&mood=${theme.mood}&budget=${theme.budget}`;
  const html = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(theme.title)}</title>
<meta name="description" content="${esc(theme.desc)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(theme.heading)} — 오늘, AI 추천대로 살아보기">
<meta property="og:description" content="${esc(theme.desc)}">
<meta property="og:image" content="og.png">
<meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect x='14' y='4' width='36' height='56' fill='%23f8f3e8' stroke='%2326221a' stroke-width='3'/%3E%3Cpath d='M22 18h20M22 28h20M22 38h12' stroke='%23b3402a' stroke-width='4'/%3E%3C/svg%3E">
<link rel="stylesheet" href="style.css">
</head>
<body>
<main class="receipt">
  <header class="masthead">
    <div class="shop">GenRank Weekly Course</div>
    <h1>${esc(theme.heading)}</h1>
    <p class="lede">${esc(theme.lede)}</p>
  </header>

  <div class="meta-line">
    <span>측정 주 ${esc(weekLabel)}</span>
    <span>출처: GenRank.com</span>
  </div>

  <section id="course" data-static="true" data-signature="${esc(course.signature)}" data-title="${esc(title)}" aria-label="${esc(theme.heading)} 코스">
    <div class="course-head">
      <h2 class="course-title">${esc(title)}</h2>
      <p class="course-sub">측정 주 ${esc(weekLabel)} · 출처: GenRank.com</p>
      <div class="stamp">오늘의 코스<small>GENRANK</small></div>
    </div>
    <div class="progress"><div class="bar"><div class="fill"></div></div>
      <div class="pct"><span class="pct-text"></span><span>체크는 이 기기에만 저장돼요</span></div></div>
    <ol class="stops">
${course.stops.map(stopHtml).join('\n')}
    </ol>
    <div class="course-tools">
      <a href="${retry}">내 조건으로 다시 짜기</a>
      <button type="button" class="share-btn primary">코스 공유하기</button>
    </div>
    <p class="toast" role="status" aria-live="polite"></p>
  </section>

${NAV}

${FOOTER}
</main>
<script src="data.js"></script>
<script src="course.js"></script>
<script src="app.js"></script>
</body>
</html>
`;
  writeFileSync(join(root, theme.file), html, 'utf8');
  console.log(theme.file, '—', course.stops.map((s) => s.item ? `${s.item.name}(${s.item.rank}위)` : '빈칸').join(' → '));
}
