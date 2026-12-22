/* 「오늘, AI 추천대로 살아보기」 코스 생성 규칙.
   입력(동행·기분·예산)에 따라 카테고리 구성과 순위 구간이 달라지고,
   같은 날짜·같은 입력이면 같은 코스가 나옵니다(날짜 시드). */
(function (root) {
  'use strict';

  var COMPANIONS = [
    { id: 'solo', label: '혼자' },
    { id: 'couple', label: '연인' },
    { id: 'parents', label: '부모님' },
    { id: 'friends', label: '친구' }
  ];
  var MOODS = [
    { id: 'flutter', label: '설레는' },
    { id: 'calm', label: '차분한' },
    { id: 'exciting', label: '신나는' },
    { id: 'tasty', label: '맛있는' }
  ];
  var BUDGETS = [
    { id: 'light', label: '가볍게', window: [3, 12], note: '4~12위에서 골라요' },
    { id: 'normal', label: '보통', window: [0, 6], note: '1~6위에서 골라요' },
    { id: 'special', label: '특별하게', window: [0, 3], note: '1~3위만 골라요' }
  ];

  /* 시간대 슬롯: 오전 / 점심 / 오후 / 늦은 오후 / 저녁 */
  var TIMES = ['10:00', '12:30', '15:00', '17:30', '19:30'];
  var SLOT_LABELS = ['오전', '점심', '오후', '늦은 오후', '저녁'];

  /* 동행별 기본 구성 (카테고리 키 5개) */
  var BASE_PLAN = {
    solo:    ['places-cultural', 'places-dining-korean', 'products-food-coffee', 'content-music', 'content-film'],
    couple:  ['places-travel-attractions', 'places-dining-western', 'places-cafes', 'places-shopping', 'content-film'],
    parents: ['places-cultural', 'places-dining-korean', 'places-cafes', 'places-travel-attractions', 'content-music'],
    friends: ['places-entertainment', 'places-dining', 'places-shopping', 'products-food-snacks', 'content-gaming']
  };

  /* 기분이 바꾸는 슬롯 (인덱스 -> 카테고리). 동행 기본값 위에 덮어씁니다. */
  var MOOD_SWAPS = {
    flutter:  { 0: 'places-travel-attractions', 3: 'places-shopping' },
    calm:     { 0: 'places-cultural', 2: 'products-food-coffee', 3: 'content-music' },
    exciting: { 0: 'places-entertainment', 2: 'places-sports', 4: 'content-gaming' },
    tasty:    { 1: 'places-dining-japanese', 3: 'products-food-snacks', 4: 'places-dining' }
  };

  /* 부모님 + 신나는처럼 어울리지 않는 조합은 완만하게 조정합니다. */
  var GENTLE = {
    parents: { 'places-entertainment': 'places-travel-attractions', 'places-sports': 'places-cultural', 'content-gaming': 'content-music' }
  };

  /* 슬롯별 행동 문구: 카테고리 성격에 맞춘 한 줄 */
  var ACTION = {
    'places-dining': '점심으로 먹기',
    'places-dining-korean': '든든하게 한 끼',
    'places-dining-japanese': '점심으로 먹기',
    'places-dining-western': '자리 잡고 앉기',
    'places-cafes': '커피 한 잔 쉬어가기',
    'products-food-coffee': '오늘의 커피로 마시기',
    'products-food-snacks': '간식으로 사 먹기',
    'places-cultural': '천천히 둘러보기',
    'places-travel-attractions': '가서 사진 한 장',
    'places-entertainment': '들어가서 놀기',
    'places-shopping': '한 바퀴 돌아보기',
    'places-sports': '몸 움직이기',
    'content-film': '오늘 밤 영화로 보기',
    'content-music': '이동 중에 듣기',
    'content-gaming': '집에 와서 한 판'
  };

  /* 지도 검색이 의미 있는 카테고리 */
  var MAP_CATEGORIES = {
    'places-dining': true, 'places-dining-korean': true, 'places-dining-japanese': true,
    'places-dining-western': true, 'places-cafes': true, 'places-cultural': true,
    'places-travel-attractions': true, 'places-entertainment': true,
    'places-shopping': true, 'places-sports': true
  };

  function hashString(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function planCategories(companion, mood, budget) {
    var plan = (BASE_PLAN[companion] || BASE_PLAN.solo).slice();
    var swaps = MOOD_SWAPS[mood] || {};
    Object.keys(swaps).forEach(function (idx) { plan[Number(idx)] = swaps[idx]; });

    /* 예산이 구성을 바꿉니다: 가볍게는 간식·커피 쪽으로, 특별하게는 저녁을 식당으로 */
    if (budget === 'light' && plan[3] !== 'products-food-snacks' && plan[3] !== 'products-food-coffee') {
      plan[3] = 'products-food-snacks';
    }
    if (budget === 'special' && plan[4] === 'content-film') {
      plan[4] = 'places-dining-western';
    }

    var gentle = GENTLE[companion];
    if (gentle) {
      plan = plan.map(function (key) { return gentle[key] || key; });
    }

    /* 기분·예산 교체로 같은 카테고리가 두 번 나오면 시간대에 맞는 다른 카테고리로 바꿉니다. */
    var FALLBACKS = [
      ['places-cultural', 'places-travel-attractions', 'places-entertainment'],
      ['places-dining', 'places-dining-korean', 'places-dining-japanese'],
      ['places-cafes', 'products-food-coffee', 'products-food-snacks'],
      ['places-shopping', 'products-food-snacks', 'content-music', 'places-travel-attractions'],
      ['content-film', 'content-music', 'places-dining', 'content-gaming']
    ];
    var seen = {};
    plan = plan.map(function (key, idx) {
      if (!seen[key]) { seen[key] = true; return key; }
      var replacement = FALLBACKS[idx].filter(function (candidate) {
        return !seen[candidate] && !(gentle && gentle[candidate]);
      })[0] || key;
      seen[replacement] = true;
      return replacement;
    });
    return plan;
  }

  /* data: GENRANK_DATA, input: {companion, mood, budget, dateISO, variant}
     반환: { stops: [...], signature, empty: bool } */
  function buildCourse(data, input) {
    var companion = input.companion || 'solo';
    var mood = input.mood || 'calm';
    var budget = BUDGETS.filter(function (b) { return b.id === input.budget; })[0] || BUDGETS[1];
    var variant = input.variant || 0;
    var dateISO = input.dateISO || new Date().toISOString().slice(0, 10);
    var signature = [dateISO, companion, mood, budget.id, variant].join('|');
    var rng = mulberry32(hashString(signature));
    var plan = planCategories(companion, mood, budget.id);
    var usedNames = {};
    var stops = [];

    plan.forEach(function (key, i) {
      var cat = data && data.categories ? data.categories[key] : null;
      var items = cat && cat.items ? cat.items : [];
      var pool = items.slice(budget.window[0], budget.window[1]);
      if (!pool.length) pool = items.slice();
      var picked = null;
      if (pool.length) {
        var start = Math.floor(rng() * pool.length);
        for (var step = 0; step < pool.length; step++) {
          var candidate = pool[(start + step) % pool.length];
          if (!usedNames[candidate.name]) { picked = candidate; break; }
        }
        if (!picked) picked = pool[start];
        usedNames[picked.name] = true;
      }
      stops.push({
        index: i,
        time: TIMES[i],
        slotLabel: SLOT_LABELS[i],
        categoryKey: key,
        categoryName: cat ? cat.name : key,
        categoryTotal: cat ? cat.total : null,
        action: ACTION[key] || '해보기',
        hasMap: !!MAP_CATEGORIES[key],
        item: picked /* null이면 빈 결과 안내를 보여줍니다 */
      });
    });

    return {
      signature: signature,
      companion: companion,
      mood: mood,
      budget: budget.id,
      variant: variant,
      dateISO: dateISO,
      stops: stops,
      empty: stops.every(function (s) { return !s.item; })
    };
  }

  function labelOf(list, id) {
    var found = list.filter(function (x) { return x.id === id; })[0];
    return found ? found.label : id;
  }

  function courseTitle(course) {
    return labelOf(COMPANIONS, course.companion) + ' · ' +
           labelOf(MOODS, course.mood) + ' 하루 · ' +
           labelOf(BUDGETS, course.budget);
  }

  var api = {
    COMPANIONS: COMPANIONS, MOODS: MOODS, BUDGETS: BUDGETS,
    buildCourse: buildCourse, planCategories: planCategories,
    courseTitle: courseTitle, labelOf: labelOf
  };
  root.GenRankCourse = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
