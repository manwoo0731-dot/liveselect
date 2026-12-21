/* =====================================================================
   LIVESELECT — 아파트 입주 원스탑 준비 체크리스트 (9단계)
   - 체크 상태는 브라우저 localStorage에 저장됩니다. (기기 밖으로 전송되지 않음)
   - '입주 원스탑 패키지 상담 신청' 버튼은 상담 폼의 패키지 칩을 자동 선택합니다.
   ===================================================================== */
(function () {
  'use strict';

  var STORAGE_KEY = 'liveselect.movein.v1';
  var list = document.getElementById('moveinList');
  if (!list) return;

  var inputs = Array.prototype.slice.call(list.querySelectorAll('.chk-item__input'));
  var countEl = document.getElementById('moveinCount');
  var barEl = document.getElementById('moveinBar');
  var barWrap = document.getElementById('moveinBarWrap');
  var resetBtn = document.getElementById('moveinReset');
  var applyBtn = document.getElementById('moveinApply');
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

  if (applyBtn) {
    applyBtn.addEventListener('click', function () {
      if (typeof window.LIVESELECT_goApply === 'function') {
        window.LIVESELECT_goApply('package');
        return;
      }
      /* movein.html(별도 페이지)에서는 메인 상담 창구로 이동하며 패키지 칩이 자동 선택됩니다. */
      if (document.getElementById('chip-package')) {
        document.getElementById('chip-package').checked = true;
        var apply = document.getElementById('apply');
        if (apply) apply.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      window.location.href = 'index.html?interest=package#apply';
    });
  }
})();
