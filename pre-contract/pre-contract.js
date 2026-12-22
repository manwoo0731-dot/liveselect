/* =====================================================================
   LIVESELECT — 계약 직전 최종 체크리스트 (/pre-contract/)
   - 상단 헤더 메뉴 토글 · 스크롤 그림자
   - '계약금 말고 총 필요 현금' 체크 상태를 브라우저 localStorage에 저장
     (기기 밖으로 전송되지 않음 · 저장 키: liveselect.precontract.cash.v1)
   ===================================================================== */

(function () {
  'use strict';

  /* Header · mobile menu · scroll shadow */
  var header = document.getElementById('siteHeader');
  var menuBtn = document.getElementById('menuBtn');
  if (header && menuBtn) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 24); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    var closeMenu = function () {
      header.classList.remove('is-open');
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.setAttribute('aria-label', '메뉴 열기');
    };
    menuBtn.addEventListener('click', function () {
      var open = header.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    });
    Array.prototype.forEach.call(document.querySelectorAll('#primaryNav a'), function (a) {
      a.addEventListener('click', closeMenu);
    });
    document.addEventListener('click', function (e) {
      if (header.classList.contains('is-open') && !header.contains(e.target)) closeMenu();
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 980) closeMenu(); });
  }
})();

(function () {
  'use strict';

  var STORAGE_KEY = 'liveselect.precontract.cash.v1';
  var list = document.getElementById('pcList');
  if (!list) return;

  var inputs = Array.prototype.slice.call(list.querySelectorAll('.chk-item__input'));
  var countEl = document.getElementById('pcCount');
  var barEl = document.getElementById('pcBar');
  var barWrap = document.getElementById('pcBarWrap');
  var resetBtn = document.getElementById('pcReset');
  var total = inputs.length;

  function load() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function save() {
    try {
      var arr = inputs.filter(function (i) { return i.checked; }).map(function (i) { return i.getAttribute('data-chk'); });
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
    } catch (e) { /* 저장 불가 환경 무시 */ }
  }

  function render() {
    var done = 0;
    inputs.forEach(function (input) {
      var item = input.closest('.chk-item');
      var on = input.checked;
      if (item) item.classList.toggle('is-done', on);
      if (on) done++;
    });
    if (countEl) countEl.textContent = done + ' / ' + total;
    if (barEl) {
      var pct = total ? Math.round((done / total) * 100) : 0;
      barEl.style.width = pct + '%';
    }
    if (barWrap) barWrap.setAttribute('aria-valuenow', String(done));
    list.setAttribute('data-done', String(done));
    if (resetBtn) resetBtn.disabled = done === 0;
  }

  var saved = load();
  inputs.forEach(function (input) {
    var key = input.getAttribute('data-chk');
    input.checked = saved.indexOf(key) !== -1;
    input.addEventListener('change', function () {
      save();
      render();
    });
  });
  render();

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      inputs.forEach(function (i) { i.checked = false; });
      save();
      render();
    });
  }
})();
