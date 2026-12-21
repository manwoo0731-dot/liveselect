/* =====================================================================
   LIVESELECT — 뉴스 스크랩 · 칼럼(insights)
   - 상단 헤더 모바일 메뉴 · 스크롤 그림자
   - 카테고리 필터 칩: 전체 · 시장·규제 스크랩 · 청약·대출 가이드 · 실무 칼럼
   - 새 글은 insights/index.html의 .insight-card에 data-category만 맞춰 한 장씩 추가
   ===================================================================== */
(function () {
  'use strict';

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* -------------------------------------------------------------------
     Header · mobile menu · scroll shadow
     ------------------------------------------------------------------- */
  var header = $('#siteHeader');
  var menuBtn = $('#menuBtn');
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
    $$('#primaryNav a').forEach(function (a) { a.addEventListener('click', closeMenu); });
    document.addEventListener('click', function (e) {
      if (header.classList.contains('is-open') && !header.contains(e.target)) closeMenu();
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 980) closeMenu(); });
  }

  /* -------------------------------------------------------------------
     Insight category filter
     ------------------------------------------------------------------- */
  var filterBtns = $$('[data-insight-filter]');
  var grid = $('#insightCards');
  if (!grid || !filterBtns.length) return;

  var cards = $$('.insight-card', grid);
  var statusEl = $('#insightStatus');
  var emptyEl = $('#insightEmpty');

  function apply(filter) {
    var shown = 0;
    cards.forEach(function (card) {
      var match = filter === 'all' || card.getAttribute('data-category') === filter;
      card.classList.toggle('is-hidden', !match);
      if (match) shown++;
    });
    filterBtns.forEach(function (btn) {
      var active = btn.getAttribute('data-insight-filter') === filter;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    if (statusEl) {
      statusEl.innerHTML = '';
      statusEl.appendChild(document.createTextNode('총 '));
      var b = document.createElement('strong');
      b.textContent = String(shown);
      statusEl.appendChild(b);
      statusEl.appendChild(document.createTextNode('편의 글을 보고 있습니다.'));
    }
    if (emptyEl) emptyEl.classList.toggle('is-visible', shown === 0);
  }

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      apply(btn.getAttribute('data-insight-filter') || 'all');
    });
  });

  apply('all');
})();
