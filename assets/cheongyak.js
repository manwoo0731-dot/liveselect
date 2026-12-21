/* =====================================================================
   LIVESELECT — 청약 가이드 · 민영주택 청약 가점 계산기 (84점 만점)
   - 점수표: 「주택공급에 관한 규칙」 별표 1 (시행 2026.11.24, 국토교통부령 제1635호)
     ① 무주택기간 32점 · ② 부양가족수 35점 · ③ 청약통장 가입기간 17점
     (배우자 통장 가입기간의 50% → 최대 3점 합산, 합산 상한 17점 · 특별공급 미적용)
   - 모든 계산은 브라우저에서만 수행하며 입력값을 전송하지 않습니다.
   ===================================================================== */

/* Header · mobile menu · scroll shadow */
(function () {
  'use strict';

  var header = document.getElementById('siteHeader');
  var menuBtn = document.getElementById('menuBtn');
  if (!header || !menuBtn) return;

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
})();

/* 청약 가점 계산기 */
(function () {
  'use strict';

  var form = document.getElementById('cyForm');
  if (!form) return;

  var MAX_HOME = 32;
  var MAX_DEP = 35;
  var MAX_ACC = 17;
  var MAX_TOTAL = MAX_HOME + MAX_DEP + MAX_ACC; /* 84 */
  var MAX_SPOUSE = 3;

  function num(id) {
    var el = document.getElementById(id);
    if (!el) return 0;
    var v = parseInt(el.value, 10);
    return isFinite(v) ? v : 0;
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function setBar(id, value, max) {
    var el = document.getElementById(id);
    if (!el) return;
    var pct = max > 0 ? Math.round((value / max) * 1000) / 10 : 0;
    el.style.width = Math.max(0, Math.min(100, pct)) + '%';
  }

  function render() {
    var home = Math.max(0, Math.min(MAX_HOME, num('cyHomeless')));
    var dep = Math.max(0, Math.min(MAX_DEP, num('cyDependents')));
    var own = Math.max(0, Math.min(MAX_ACC, num('cyAccount')));
    var spouseRaw = Math.max(0, num('cySpouseAccount'));
    var spouseAdd = Math.min(MAX_SPOUSE, spouseRaw);

    var accRaw = own + spouseAdd;
    var acc = Math.min(MAX_ACC, accRaw);
    var accCapped = accRaw > MAX_ACC;
    var total = home + dep + acc;

    setText('cyTotal', total + '점');
    setText('cySub',
      '84점 만점 중 ' + total + '점 · 무주택기간 ' + home + '점 + 부양가족수 ' + dep +
      '점 + 청약통장 ' + acc + '점');

    setBar('cyBarHomeless', home, MAX_HOME);
    setBar('cyBarDependents', dep, MAX_DEP);
    setBar('cyBarAccount', acc, MAX_ACC);

    setText('cyValHomeless', home + '점 / 32점');
    setText('cyValDependents', dep + '점 / 35점');
    setText('cyValAccount', acc + '점 / 17점');

    setText('cyOutHomeless', home + '점 / 32점');
    setText('cyOutDependents', dep + '점 / 35점');
    setText('cyOutAccount', acc + '점 / 17점');
    setText('cyOutSpouse',
      spouseAdd > 0
        ? '배우자 ' + spouseAdd + '점 반영' + (accCapped ? ' · 합산 상한 17점 적용' : '')
        : '해당 없음');

    setText('cyFormula',
      '무주택기간 ' + home + '점 + 부양가족수 ' + dep + '점 + 청약통장 ' +
      (spouseAdd > 0 ? '본인 ' + own + '점 + 배우자 ' + spouseAdd + '점 → ' : '') +
      acc + '점 = 총점 ' + total + '점 / 84점' +
      (accCapped ? ' (청약통장 가입기간 합산 상한 17점 적용)' : ''));

    var notes = [
      '이 점수는 민영주택 85㎡ 이하 1순위 가점제에서 쓰는 배점입니다. 합격선은 단지·시점마다 달라 공식 기준이 없으며, 서울·수도권 인기 단지의 가점제 물량은 고가점 경쟁이 치열합니다. 추첨제 물량·특별공급·바로 계약 가능한 현장도 함께 검토하세요.'
    ];
    if (home === 0) {
      notes.push('무주택기간이 0점이면 세대원 중 주택 소유자가 있거나 만 30세 미만 미혼에 해당합니다. 기산일(만 30세가 되는 날 또는 그 전 혼인신고일)과 세대원 주택 소유 여부를 먼저 확인하세요.');
    }
    if (accCapped) {
      notes.push('청약통장 가입기간은 본인·배우자 점수를 합산해도 17점이 상한입니다.');
    }
    if (spouseAdd > 0) {
      notes.push('배우자 통장 가입기간 합산은 가입기간의 50%(최대 3점)만 인정되며, 특별공급에는 적용되지 않습니다.');
    }
    setText('cyInterpret', notes.join(' '));
  }

  var ids = ['cyHomeless', 'cyDependents', 'cyAccount', 'cySpouseAccount'];
  ids.forEach(function (id) {
    var el = document.getElementById(id);
    if (el) {
      el.addEventListener('change', render);
      el.addEventListener('input', render);
    }
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  render();
})();
