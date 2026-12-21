/* =====================================================================
   LIVESELECT — 현장 목록(assets/sites.json) 렌더링 · 필터 · 상세 모달 · 상담 폼
   새 현장은 assets/sites.json에만 추가하면 카드·필터·모달·상담 폼 칩에 자동 반영됩니다.
   ===================================================================== */
(function () {
  'use strict';

  /* 상담 폼 접수 URL — 리브셀렉트 전용 Google 시트·알림 메일을 처리하는 Apps Script 웹앱(/exec) */
  var FORM_ENDPOINT = 'https://script.google.com/macros/s/AKfycbyOmIQpN19mJtMIjHLaMBnqm0XrNfh3IjQ9zM_VWbMSoSoQpUgeCfOLRFGa0KutkOGqRQ/exec';
  var DATA_URL = 'assets/sites.json';

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  /* -------------------------------------------------------------------
     Header · mobile menu · scroll shadow · FAQ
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

  var faqItems = $$('#faq details.faq-item');
  faqItems.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) faqItems.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* -------------------------------------------------------------------
     Project data (assets/sites.json)
     ------------------------------------------------------------------- */
  var state = { region: 'all', type: 'all' };
  var sites = [];
  var categories = [];
  var siteMap = {};
  var grid = $('#cardGrid');
  var regionFilters = $('#regionFilters');
  var typeFilter = $('#typeFilter');
  var statusEl = $('#filterStatus');
  var emptyEl = $('#cardsEmpty');
  var soonCard = null;

  function init(data) {
    categories = Array.isArray(data.categories) ? data.categories : [];
    sites = Array.isArray(data.sites) ? data.sites.filter(function (s) { return s && s.id && !s.hidden; }) : [];
    sites.forEach(function (s) { siteMap[s.id] = s; });

    renderRegionFilters();
    renderTypeFilter();
    renderCards();
    renderChips();
    renderFilter();
    bindForm();

    /* index.html?interest=recommend#apply 처럼 이동한 경우 해당 상담 칩 자동 선택 */
    var m = /[?&]interest=([^&]+)/.exec(window.location.search);
    if (m) {
      var key = decodeURIComponent(m[1]);
      if (document.getElementById('chip-' + key)) {
        window.setTimeout(function () { goApply(key); }, 60);
      }
    } else if (window.location.hash) {
      /* 카드 렌더링 후 높이가 늘어나 해시 위치가 어긋나는 문제 보정 */
      try {
        var hashTarget = document.querySelector(window.location.hash);
        if (hashTarget) window.setTimeout(function () { hashTarget.scrollIntoView({ block: 'start' }); }, 40);
      } catch (e) { /* 잘못된 해시 무시 */ }
    }
  }

  function countByRegion(key) {
    return sites.filter(function (s) { return s.region === key; }).length;
  }

  function renderRegionFilters() {
    if (!regionFilters) return;
    regionFilters.innerHTML = '';
    var total = sites.length;
    var allBtn = makeFilterBtn('all', '전체', total);
    regionFilters.appendChild(allBtn);
    categories.forEach(function (c) {
      var n = countByRegion(c.key);
      if (n > 0) regionFilters.appendChild(makeFilterBtn(c.key, c.label, n));
    });
  }

  function makeFilterBtn(key, label, count) {
    var b = el('button', 'filter-btn');
    b.type = 'button';
    b.setAttribute('data-filter', key);
    b.setAttribute('aria-pressed', 'false');
    b.appendChild(document.createTextNode(label + ' '));
    var sp = el('span', null, String(count));
    b.appendChild(sp);
    b.addEventListener('click', function () { state.region = key; renderFilter(); });
    return b;
  }

  function renderTypeFilter() {
    if (!typeFilter) return;
    var seen = {};
    typeFilter.innerHTML = '';
    var optAll = document.createElement('option');
    optAll.value = 'all';
    optAll.textContent = '전체 유형';
    typeFilter.appendChild(optAll);
    sites.forEach(function (s) {
      if (!s.type || seen[s.type]) return;
      seen[s.type] = true;
      var o = document.createElement('option');
      o.value = s.type;
      o.textContent = s.typeLabel || s.type;
      typeFilter.appendChild(o);
    });
    typeFilter.addEventListener('change', function () {
      state.type = typeFilter.value;
      renderFilter();
    });
  }

  function regionLabel(key) {
    if (key === 'all') return '전체';
    for (var i = 0; i < categories.length; i++) {
      if (categories[i].key === key) return categories[i].label;
    }
    return key;
  }

  function renderCards() {
    if (!grid) return;
    grid.innerHTML = '';
    sites.forEach(function (s) { grid.appendChild(buildCard(s)); });
    soonCard = buildSoonCard();
    grid.appendChild(soonCard);
  }

  function buildCard(s) {
    var card = el('article', 'card');
    card.setAttribute('data-id', s.id);
    card.setAttribute('data-region', s.region || '');
    card.setAttribute('data-type', s.type || '');

    var hit = el('button', 'card__hit');
    hit.type = 'button';
    hit.setAttribute('data-open', s.id);
    hit.setAttribute('aria-label', (s.name || '현장') + ' 상세 보기');
    hit.addEventListener('click', function () { openModal(s.id); });
    card.appendChild(hit);

    var art = el('div', 'card__art');
    if (s.image) {
      var img = document.createElement('img');
      img.className = 'art__img';
      img.src = s.image;
      img.alt = s.imageAlt || ((s.name || '현장') + ' 이미지');
      img.loading = 'lazy';
      img.decoding = 'async';
      art.appendChild(img);
    }
    var top = el('div', 'art__top');
    if (s.badge) top.appendChild(el('span', 'art__badge', s.badge));
    top.appendChild(el('span', 'art__type', s.typeLabel || '현장'));
    art.appendChild(top);

    var bottom = el('div', 'art__bottom');
    bottom.appendChild(el('span', 'art__loc', s.regionLabel || ''));
    bottom.appendChild(el('strong', 'art__title', s.name || ''));
    if (s.en) bottom.appendChild(el('span', 'art__en', s.en));
    art.appendChild(bottom);
    card.appendChild(art);

    var body = el('div', 'card__body');
    var badges = el('div', 'card__badges');
    if (s.status) badges.appendChild(el('span', 'card__status', s.status));
    if (s.regionLabel) badges.appendChild(el('span', 'card__region', s.regionLabel));
    body.appendChild(badges);

    if (s.summary) body.appendChild(el('p', 'card__desc', s.summary));

    if (s.price) {
      var price = el('p', 'card__price');
      price.appendChild(el('b', null, '공급금액'));
      price.appendChild(el('strong', null, s.price));
      if (s.priceNote) price.appendChild(el('em', null, s.priceNote));
      body.appendChild(price);
    }

    if (Array.isArray(s.cardSpecs) && s.cardSpecs.length) {
      var specs = el('dl', 'card__specs');
      s.cardSpecs.slice(0, 4).forEach(function (pair) {
        var d = el('div');
        d.appendChild(el('dt', null, pair[0]));
        d.appendChild(el('dd', null, pair[1]));
        specs.appendChild(d);
      });
      body.appendChild(specs);
    }

    if (Array.isArray(s.tags) && s.tags.length) {
      var tags = el('div', 'card__tags');
      s.tags.forEach(function (t) { tags.appendChild(el('span', 'card__tag', t)); });
      body.appendChild(tags);
    }

    var foot = el('div', 'card__foot');
    var more = el('span', 'card__more');
    more.appendChild(document.createTextNode('자세히 보기 '));
    more.appendChild(el('i', null, '→'));
    more.setAttribute('aria-hidden', 'true');
    foot.appendChild(more);
    if (s.site) {
      var link = el('a', 'card__site');
      link.href = s.site;
      link.target = '_blank';
      link.rel = 'noopener';
      link.appendChild(document.createTextNode('공식 홈페이지 '));
      var arrow = el('span', null, '↗');
      arrow.setAttribute('aria-hidden', 'true');
      link.appendChild(arrow);
      foot.appendChild(link);
    }
    body.appendChild(foot);

    card.appendChild(body);
    return card;
  }

  function buildSoonCard() {
    var box = el('div', 'card--soon');
    box.setAttribute('aria-label', '다음 현장 등록 예정');
    var mark = el('span', 'card--soon__mark', '+');
    mark.setAttribute('aria-hidden', 'true');
    box.appendChild(mark);
    box.appendChild(el('strong', null, '다음 현장 등록 예정'));
    box.appendChild(el('p', null, '추가 아파트·미분양 현장 순차 업데이트 예정'));
    return box;
  }

  function renderFilter() {
    var cards = $$('.card', grid);
    var shown = 0;
    cards.forEach(function (card) {
      var regionOk = state.region === 'all' || card.getAttribute('data-region') === state.region;
      var typeOk = state.type === 'all' || card.getAttribute('data-type') === state.type;
      var show = regionOk && typeOk;
      card.classList.toggle('is-hidden', !show);
      if (show) shown++;
    });

    if (soonCard) soonCard.hidden = shown === 0;

    var btns = $$('.filter-btn', regionFilters);
    btns.forEach(function (b) {
      var on = b.getAttribute('data-filter') === state.region;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });

    if (statusEl) {
      statusEl.innerHTML = '';
      statusEl.appendChild(document.createTextNode(regionLabel(state.region) + ' '));
      var strong = document.createElement('strong');
      strong.textContent = String(shown);
      statusEl.appendChild(strong);
      statusEl.appendChild(document.createTextNode('곳 표시 중'));
    }
    if (emptyEl) emptyEl.classList.toggle('is-visible', shown === 0);
  }

  /* -------------------------------------------------------------------
     Detail modal
     ------------------------------------------------------------------- */
  var modal = $('#detailModal');
  var dialog = $('.modal__dialog', modal);
  var lastFocus = null;
  var currentId = '';

  function openModal(id) {
    var p = siteMap[id];
    if (!p || !modal) return;
    currentId = id;
    lastFocus = document.activeElement;

    $('#modalEyebrow').textContent = [p.regionLabel, p.typeLabel, p.status].filter(Boolean).join(' · ');
    $('#modalTitle').textContent = p.name || '';
    $('#modalEn').textContent = p.en || '';
    $('#modalSummary').textContent = p.description || p.summary || '';

    var specsEl = $('#modalSpecs');
    specsEl.innerHTML = '';
    (p.specs || []).forEach(function (pair) {
      var row = document.createElement('div');
      row.appendChild(el('dt', null, pair[0]));
      row.appendChild(el('dd', null, pair[1]));
      specsEl.appendChild(row);
    });

    var pointsEl = $('#modalPoints');
    pointsEl.innerHTML = '';
    (p.points || []).forEach(function (text) {
      pointsEl.appendChild(el('li', null, text));
    });

    $('#modalNote').textContent = p.note || '';

    var siteLink = $('#modalSite');
    if (p.site) {
      siteLink.href = p.site;
      siteLink.hidden = false;
    } else {
      siteLink.hidden = true;
      siteLink.removeAttribute('href');
    }

    var art = $('#modalArt');
    art.innerHTML = '';
    var src = $('.card[data-id="' + id + '"] .card__art', grid);
    if (src) {
      var clone = src.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      art.appendChild(clone);
    }

    modal.hidden = false;
    document.body.classList.add('modal-open');
    dialog.scrollTop = 0;
    window.requestAnimationFrame(function () { dialog.focus(); });
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  if (modal) {
    $$('[data-close="modal"]', modal).forEach(function (el) { el.addEventListener('click', closeModal); });
    document.addEventListener('keydown', function (e) {
      if (modal.hidden) return;
      if (e.key === 'Escape') { closeModal(); return; }
      if (e.key === 'Tab') {
        var focusables = $$('button, a[href], input, [tabindex]:not([tabindex="-1"])', dialog).filter(function (el) {
          return !el.disabled && el.offsetParent !== null && !el.hidden;
        });
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
          e.preventDefault(); last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault(); first.focus();
        }
      }
    });
    var modalApply = $('#modalApply');
    if (modalApply) {
      modalApply.addEventListener('click', function () {
        var id = currentId;
        closeModal();
        goApply(id);
      });
    }
  }

  /* -------------------------------------------------------------------
     Apply form (posts to the Google Apps Script web app at FORM_ENDPOINT)
     ------------------------------------------------------------------- */
  var EXTRA_INTERESTS = [
    { id: 'recommend', name: '현장·미분양 추천', note: '' }
  ];

  function renderChips() {
    var box = $('#projectChips');
    if (!box) return;
    box.innerHTML = '';
    EXTRA_INTERESTS.forEach(function (x) { box.appendChild(makeChip(x.id, x.name, x.note)); });
    sites.forEach(function (s) { box.appendChild(makeChip(s.id, s.name, s.regionLabel || s.typeLabel || '')); });
  }

  function makeChip(id, name, note) {
    var label = el('label', 'chip');
    var input = document.createElement('input');
    input.className = 'chip__input';
    input.type = 'checkbox';
    input.name = 'project';
    input.value = id;
    input.setAttribute('data-id', id);
    input.id = 'chip-' + id;
    label.appendChild(input);

    var ui = el('span', 'chip__ui');
    var bx = el('span', 'chip__box');
    bx.setAttribute('aria-hidden', 'true');
    ui.appendChild(bx);
    ui.appendChild(document.createTextNode(name + ' '));
    if (note) ui.appendChild(el('small', null, note));
    label.appendChild(ui);
    return label;
  }

  function goApply(chipId) {
    var form = $('#vipForm');
    var success = $('#formSuccess');
    if (form && success && form.hidden && !success.hidden) {
      var reset = $('#resetForm');
      if (reset) reset.click();
    }
    var chip = chipId ? document.getElementById('chip-' + chipId) : null;
    if (chip) chip.checked = true;
    var apply = $('#apply');
    if (apply) apply.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(function () {
      var name = $('#fName');
      if (name) name.focus({ preventScroll: true });
    }, 450);
  }

  function bindForm() {
    var form = $('#vipForm');
    if (!form) return;
    var nameInput = $('#fName');
    var phoneInput = $('#fPhone');
    var consent = $('#fConsent');
    var errName = $('#errName');
    var errPhone = $('#errPhone');
    var consentArea = $('#consentArea');
    var submitError = $('#formSubmitError');
    var success = $('#formSuccess');
    var summary = $('#successSummary');
    var resetBtn = $('#resetForm');

    function setError(fieldId, errId, msg) {
      var f = document.getElementById(fieldId);
      var e = document.getElementById(errId);
      if (f) f.classList.toggle('has-error', !!msg);
      if (e) e.textContent = msg || '';
    }

    function formatPhone(v) {
      var d = v.replace(/[^0-9]/g, '').slice(0, 11);
      if (d.length < 4) return d;
      if (d.length < 8) return d.slice(0, 3) + '-' + d.slice(3);
      if (d.length < 11) return d.slice(0, 3) + '-' + d.slice(3, d.length === 10 ? 6 : 7) + '-' + d.slice(d.length === 10 ? 6 : 7);
      return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
    }

    phoneInput.addEventListener('input', function () { phoneInput.value = formatPhone(phoneInput.value); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      var nameVal = nameInput.value.trim();
      var phoneVal = phoneInput.value.trim();

      if (nameVal.length < 2) { setError('fieldName', 'errName', '성명을 2자 이상 입력해 주세요.'); ok = false; }
      else setError('fieldName', 'errName', '');

      if (!/^01[016789]-\d{3,4}-\d{4}$/.test(phoneVal)) { setError('fieldPhone', 'errPhone', '연락처를 010-0000-0000 형식으로 입력해 주세요.'); ok = false; }
      else setError('fieldPhone', 'errPhone', '');

      if (!consent.checked) { consentArea.classList.add('has-error'); ok = false; }
      else consentArea.classList.remove('has-error');

      if (!ok) {
        if (submitError) submitError.hidden = true;
        return;
      }

      var picks = $$('#projectChips .chip__input:checked').map(function (c) {
        return c.closest('.chip').querySelector('.chip__ui').textContent.trim();
      });

      function showSuccess() {
        summary.innerHTML = '';
        [['성명', nameVal], ['연락처', phoneVal], ['관심 사항', picks.length ? picks.join(', ') : '상담 희망']].forEach(function (row) {
          var d = document.createElement('div');
          d.appendChild(el('dt', null, row[0]));
          d.appendChild(el('dd', null, row[1]));
          summary.appendChild(d);
        });
        form.hidden = true;
        success.hidden = false;
        var t = $('#successTitle');
        if (t) t.focus();
        success.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }

      if (!FORM_ENDPOINT) {
        if (submitError) { submitError.textContent = '접수 연결이 원활하지 않습니다. 잠시 후 다시 시도해 주세요.'; submitError.hidden = false; }
        return;
      }

      var btn = $('#submitBtn');
      if (btn.disabled) return;
      btn.disabled = true;
      btn.textContent = '접수 중…';
      /* Apps Script 웹앱은 form-urlencoded 본문(또는 JSON)을 읽는다.
         URLSearchParams는 CORS 단순 요청(Content-Type: application/x-www-form-urlencoded)이라 no-cors로도 그대로 전송된다. */
      var body = new URLSearchParams();
      body.append('name', nameVal);
      body.append('phone', phoneVal);
      body.append('projects', picks.length ? picks.join(', ') : '상담 희망');
      body.append('page', 'liveselect');
      body.append('referrer', document.referrer || '');
      body.append('pageUrl', window.location.href);
      body.append('userAgent', navigator.userAgent);
      fetch(FORM_ENDPOINT, { method: 'POST', mode: 'no-cors', body: body })
        .then(function () { btn.disabled = false; btn.innerHTML = '상담 신청하기 <span class="btn__arrow" aria-hidden="true">→</span>'; showSuccess(); })
        .catch(function () {
          btn.disabled = false;
          btn.innerHTML = '상담 신청하기 <span class="btn__arrow" aria-hidden="true">→</span>';
          if (submitError) { submitError.textContent = '접수 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.'; submitError.hidden = false; }
        });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        form.reset();
        form.hidden = false;
        success.hidden = true;
        setError('fieldName', 'errName', '');
        setError('fieldPhone', 'errPhone', '');
        consentArea.classList.remove('has-error');
        nameInput.focus();
      });
    }

    /* 외부에서 상담 폼 칩으로 연결할 수 있게 노출 */
    window.LIVESELECT_goApply = goApply;
  }

  /* fetch + boot */
  if (grid) {
    fetch(DATA_URL, { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(init)
      .catch(function () {
        grid.innerHTML = '';
        var msg = el('div', 'cards-empty is-visible', '현장 데이터를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.');
        grid.appendChild(msg);
      });
  }
})();
