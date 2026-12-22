/* 화면 동작: 조건 선택, 코스 그리기, 해본 항목 체크(로컬 저장), 공유. */
(function () {
  'use strict';
  var data = window.GENRANK_DATA;
  var C = window.GenRankCourse;
  var courseEl = document.getElementById('course');
  if (!courseEl || !C) return;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function todayISO() {
    var now = new Date();
    var local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  }
  function weekLabel() {
    return data && data.weekStart ? data.weekStart + ' 시작 주' : '이번 주';
  }
  function rankMove(item) {
    if (!item || item.prev == null) return '지난주 순위 없음';
    if (item.prev === item.rank) return '지난주도 ' + item.rank + '위';
    return '지난주 ' + item.prev + '위 → 이번 주 ' + item.rank + '위';
  }
  function mapUrl(name) {
    return 'https://map.naver.com/p/search/' + encodeURIComponent(name);
  }
  function searchUrl(name) {
    return 'https://search.naver.com/search.naver?query=' + encodeURIComponent(name);
  }
  function categoryUrl(key) {
    return 'https://www.genrank.com/ko-kr/c/' + encodeURIComponent(key);
  }

  /* ---------- 체크 상태 저장 ---------- */
  function storageKey() { return 'genrank-course:' + (courseEl.dataset.signature || 'static'); }
  function loadChecked() {
    try {
      var raw = window.localStorage.getItem(storageKey());
      return raw ? JSON.parse(raw) : [];
    } catch (e) { return []; }
  }
  function saveChecked(list) {
    try { window.localStorage.setItem(storageKey(), JSON.stringify(list)); } catch (e) { /* 저장 실패해도 화면은 동작 */ }
  }

  function updateProgress() {
    var stops = courseEl.querySelectorAll('li.stop[data-name]');
    var done = courseEl.querySelectorAll('li.stop.done');
    var total = stops.length;
    var pct = total ? Math.round((done.length / total) * 100) : 0;
    var fill = courseEl.querySelector('.progress .fill');
    var label = courseEl.querySelector('.progress .pct-text');
    if (fill) fill.style.width = pct + '%';
    if (label) {
      label.textContent = total
        ? done.length + ' / ' + total + ' 해냈어요 (' + pct + '%)' + (pct === 100 ? ' — 오늘 코스 완주!' : '')
        : '체크할 항목이 없어요';
    }
  }

  function bindChecks() {
    var checked = loadChecked();
    courseEl.querySelectorAll('li.stop').forEach(function (li) {
      var idx = Number(li.dataset.index);
      var btn = li.querySelector('.check-btn');
      if (!btn) return;
      var apply = function (on) {
        li.classList.toggle('done', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.textContent = on ? '해냈어요' : '해봤어요';
      };
      apply(checked.indexOf(idx) !== -1);
      btn.addEventListener('click', function () {
        var list = loadChecked();
        var pos = list.indexOf(idx);
        if (pos === -1) { list.push(idx); apply(true); }
        else { list.splice(pos, 1); apply(false); }
        saveChecked(list);
        updateProgress();
      });
    });
    updateProgress();
  }

  /* ---------- 공유 ---------- */
  function shareText() {
    var title = courseEl.dataset.title || '오늘, AI 추천대로 살아보기';
    var lines = ['[오늘, AI 추천대로 살아보기] ' + title, '측정 주: ' + weekLabel() + ' · 출처: GenRank.com', ''];
    courseEl.querySelectorAll('li.stop').forEach(function (li) {
      if (li.dataset.name) {
        lines.push(li.dataset.time + ' ' + li.dataset.name +
          ' (' + li.dataset.category + ' ' + li.dataset.rank + '위)' +
          (li.classList.contains('done') ? ' ✓' : ''));
      }
    });
    lines.push('', window.location.href);
    return lines.join('\n');
  }
  function toast(msg) {
    var el = courseEl.querySelector('.toast');
    if (el) el.textContent = msg;
  }
  function bindShare() {
    var btn = courseEl.querySelector('.share-btn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var text = shareText();
      if (navigator.share) {
        navigator.share({ title: '오늘, AI 추천대로 살아보기', text: text })
          .catch(function () { /* 사용자가 취소한 경우 */ });
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          function () { toast('코스를 복사했어요. 붙여넣어 공유하세요.'); },
          function () { toast('복사에 실패했어요. 주소창의 링크를 직접 복사해 주세요.'); }
        );
      } else {
        toast('이 브라우저에서는 복사가 안 돼요. 주소창의 링크를 직접 복사해 주세요.');
      }
    });
  }

  /* ---------- 코스 그리기 (첫 화면) ---------- */
  function stopHtml(stop) {
    if (!stop.item) {
      return '<li class="stop" data-index="' + stop.index + '">' +
        '<div class="when"><div class="time">' + esc(stop.time) + '</div>' +
        '<div class="slot">' + esc(stop.slotLabel) + '</div></div>' +
        '<div class="empty-stop">이번 주 측정에서 「' + esc(stop.categoryName) +
        '」 칸에 넣을 항목을 찾지 못했어요. 다른 코스를 뽑거나 조건을 바꿔 보세요.</div></li>';
    }
    var item = stop.item;
    var actions = '<button type="button" class="check-btn" aria-pressed="false">해봤어요</button>';
    if (stop.hasMap) {
      actions += '<a href="' + mapUrl(item.name) + '" target="_blank" rel="noopener">지도에서 찾기</a>';
    }
    actions += '<a href="' + searchUrl(item.name) + '" target="_blank" rel="noopener">검색해 보기</a>';
    return '<li class="stop" data-index="' + stop.index + '" data-time="' + esc(stop.time) +
      '" data-name="' + esc(item.name) + '" data-rank="' + item.rank +
      '" data-category="' + esc(stop.categoryName) + '">' +
      '<div class="when"><div class="time">' + esc(stop.time) + '</div>' +
      '<div class="slot">' + esc(stop.slotLabel) + '</div></div>' +
      '<div><div class="cat">' + esc(stop.categoryName) + '</div>' +
      '<div class="name">' + esc(item.name) + '</div>' +
      '<p class="action">' + esc(stop.action) + '</p>' +
      '<div class="rank-line">AI 추천 <b>' + item.rank + '위</b> · ' + esc(rankMove(item)) +
      ' · 측정 주 ' + esc(weekLabel()) + '</div>' +
      '<div class="rank-line">출처: <a href="' + categoryUrl(stop.categoryKey) +
      '" target="_blank" rel="noopener">GenRank.com 「' + esc(stop.categoryName) + '」 순위</a></div>' +
      '<div class="stop-actions">' + actions + '</div></div></li>';
  }

  function renderCourse(course) {
    var title = C.courseTitle(course);
    courseEl.dataset.signature = course.signature;
    courseEl.dataset.title = title;
    var body;
    if (course.empty) {
      body = '<div class="empty-stop">이번 주 순위 데이터를 불러오지 못했어요. ' +
        '잠시 뒤 새로고침하거나, 아래 테마 코스부터 구경해 보세요.</div>';
    } else {
      body = '<div class="progress"><div class="bar"><div class="fill"></div></div>' +
        '<div class="pct"><span class="pct-text"></span><span>체크는 이 기기에만 저장돼요</span></div></div>' +
        '<ol class="stops">' + course.stops.map(stopHtml).join('') + '</ol>';
    }
    courseEl.innerHTML =
      '<div class="course-head"><h2 class="course-title"><span class="no">02</span>' + esc(title) + '</h2>' +
      '<p class="course-sub">' + esc(course.dateISO) + ' 코스 · 측정 주 ' + esc(weekLabel()) +
      ' · 출처: GenRank.com</p>' +
      '<div class="stamp">오늘의 코스<small>GENRANK</small></div></div>' +
      body +
      '<div class="course-tools">' +
      '<button type="button" class="reroll-btn">다른 코스 뽑기</button>' +
      '<button type="button" class="share-btn primary">코스 공유하기</button></div>' +
      '<p class="toast" role="status" aria-live="polite"></p>';
    bindChecks();
    bindShare();
    var reroll = courseEl.querySelector('.reroll-btn');
    if (reroll) {
      reroll.addEventListener('click', function () {
        state.variant += 1;
        renderCourse(build());
        courseEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }

  /* ---------- 첫 화면 조건 선택 ---------- */
  var picker = document.getElementById('picker');
  var state = { companion: 'couple', mood: 'flutter', budget: 'normal', variant: 0 };

  function build() {
    return C.buildCourse(data, {
      companion: state.companion, mood: state.mood, budget: state.budget,
      dateISO: todayISO(), variant: state.variant
    });
  }

  if (picker) {
    var params = new URLSearchParams(window.location.search);
    ['companion', 'mood', 'budget'].forEach(function (group) {
      var value = params.get(group);
      if (value) state[group] = value;
    });
    picker.querySelectorAll('.choice').forEach(function (btn) {
      var group = btn.dataset.group;
      var sync = function () {
        btn.setAttribute('aria-pressed', state[group] === btn.dataset.value ? 'true' : 'false');
      };
      sync();
      btn.addEventListener('click', function () {
        state[group] = btn.dataset.value;
        state.variant = 0;
        picker.querySelectorAll('.choice[data-group="' + group + '"]').forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        renderCourse(build());
      });
    });
    var makeBtn = document.getElementById('make-btn');
    if (makeBtn) {
      makeBtn.addEventListener('click', function () {
        renderCourse(build());
        courseEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
    renderCourse(build());
  } else {
    /* 테마 페이지: 정적 코스의 체크·공유만 연결합니다. */
    bindChecks();
    bindShare();
  }
})();
