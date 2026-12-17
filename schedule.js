// 시간표 화면 동작: 과정 필터 · 적용일(한국 시간) 전후 안내 전환 · 오늘 요일 표시 · 과정별 체험 신청 연결
// 시간표 내용은 index.html에 정적으로 들어 있으며(원본: data/schedule.json), 이 스크립트가 없어도 모두 보입니다.
(function () {
  var root = document.getElementById('schedule');
  if (!root) return;

  // 오늘 날짜(한국 시간). 미리보기 확인용으로 ?schedule_date=YYYY-MM-DD 를 붙이면 그 날짜로 봅니다.
  var q = /[?&]schedule_date=(\d{4}-\d{2}-\d{2})/.exec(location.search);
  var today = q ? q[1] : new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  var from = root.getAttribute('data-effective-from');
  var started = today >= from;
  root.classList.toggle('is-effective', started);

  // 적용일이 지나면 '현재 시간표(이전)' 영역을 숨기고 배지를 바꿉니다. 적용일 전에는 새 시간표를 먼저 보여주고 현재 시간표는 접어 둡니다.
  var current = root.querySelector('.ns-current');
  if (current && today >= current.getAttribute('data-until')) current.hidden = true;
  var badge = root.querySelector('.ns-badge');
  if (badge && !started) badge.insertAdjacentHTML('afterbegin', '<span class="ns-upcoming">예정</span>');

  // 오늘 요일 강조(일요일은 없음)
  var dayIds = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  var dow = dayIds[new Date(today + 'T12:00:00Z').getUTCDay()];
  root.querySelectorAll('[data-day="' + dow + '"]').forEach(function (el) { el.classList.add('is-today'); });

  // 고정 헤더 아래에 요일 이동 막대가 붙도록 헤더 높이를 반영
  function syncTop() {
    var h = document.querySelector('.site-header');
    if (h) root.style.setProperty('--ns-top', Math.max(0, Math.round(h.getBoundingClientRect().bottom)) + 'px');
  }
  syncTop();
  window.addEventListener('resize', syncTop);
  window.addEventListener('scroll', syncTop, { passive: true });

  // 과정 필터
  var chips = root.querySelectorAll('.ns-chip');
  var status = root.querySelector('.ns-status');
  var total = root.querySelectorAll('.ns-days li[data-course]').length;
  function apply(filter) {
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-filter') === filter)); });
    root.classList.toggle('is-filtered', filter !== 'all');
    root.querySelectorAll('.ns-cell').forEach(function (td) {
      td.classList.toggle('is-dim', filter !== 'all' && td.getAttribute('data-course') !== filter);
    });
    var shown = 0;
    root.querySelectorAll('.ns-day').forEach(function (day) {
      var n = 0;
      day.querySelectorAll('li[data-course]').forEach(function (li) {
        var on = filter === 'all' || li.getAttribute('data-course') === filter;
        li.hidden = !on; if (on) n++;
      });
      shown += n;
      var none = day.querySelector('.ns-none');
      if (none) none.hidden = n > 0;
      day.classList.toggle('is-empty', n === 0);
    });
    if (status) {
      var chip = root.querySelector('.ns-chip[data-filter="' + filter + '"]');
      status.textContent = filter === 'all'
        ? '주간 수업 ' + total + '개를 모두 보고 있습니다.'
        : (chip ? chip.textContent.trim() : '') + ' 수업 ' + shown + '개만 보고 있습니다.';
    }
  }
  chips.forEach(function (c) { c.addEventListener('click', function () { apply(c.getAttribute('data-filter')); }); });

  // 과정 안내의 '체험 신청' → 신청폼의 희망 클래스를 미리 선택(값은 기존 선택지 그대로 사용, 폼 전송 방식은 바꾸지 않음)
  root.querySelectorAll('[data-trial-class]').forEach(function (a) {
    a.addEventListener('click', function () {
      var sel = document.querySelector('.trial-form select[name="class"]');
      var want = a.getAttribute('data-trial-class');
      if (!sel) return;
      for (var i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value === want || sel.options[i].text === want) { sel.selectedIndex = i; break; }
      }
    });
  });
})();
