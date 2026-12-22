/* =====================================================================
   제일풍경채 광주 포에듀 — 분양 가이드 공통 스크립트
   모바일 메뉴 · FAQ 아코디언 · 상담 폼(LIVESELECT 상담접수 DB) · 플로팅바
   ===================================================================== */
(function () {
  'use strict';
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* Header — scroll state */
  var header = $('#siteHeader');
  function onScroll() { if (header) header.classList.toggle('is-solid', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Mobile menu */
  var menuBtn = $('#menuBtn'), mMenu = $('#mMenu');
  function setMenu(open) {
    if (!menuBtn || !mMenu) return;
    mMenu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  }
  if (menuBtn && mMenu) {
    menuBtn.addEventListener('click', function () { setMenu(mMenu.hidden); });
    $$('a', mMenu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mMenu.hidden) { setMenu(false); menuBtn.focus(); } });
    window.addEventListener('resize', function () { if (window.innerWidth > 1040) setMenu(false); });
  }

  /* Floating bar close */
  var floatClose = $('#floatClose'), floatBar = $('#floatBar');
  if (floatClose && floatBar) {
    floatClose.addEventListener('click', function () {
      floatBar.style.transition = 'opacity .25s, transform .25s';
      floatBar.style.opacity = '0';
      floatBar.style.transform = 'translate(-50%, 10px)';
      window.setTimeout(function () { floatBar.hidden = true; }, 260);
    });
  }

  /* FAQ — exclusive accordion */
  (function () {
    var items = $$('.faq details, .gd-faq details');
    items.forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (d.open) items.forEach(function (o) { if (o !== d) o.open = false; });
      });
    });
  })();

  /* Lead form */
  var WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbyOmIQpN19mJtMIjHLaMBnqm0XrNfh3IjQ9zM_VWbMSoSoQpUgeCfOLRFGa0KutkOGqRQ/exec';
  var PROJECT_NAME = '제일풍경채 광주 포에듀';
  var PAGE_KEY = 'jeil-gwangju-foredu';
  var form = $('#leadForm'), successEl = $('#formSuccess');
  if (!form || !successEl) return;
  var nameInput = $('#fName'), phoneInput = $('#fPhone'), consentInput = $('#fConsent');
  var fieldName = $('#fieldName'), fieldPhone = $('#fieldPhone'), consentArea = $('#consentArea');
  var submitBtn = $('#submitBtn'), submitError = $('#formSubmitError');
  var submitLabel = submitBtn ? submitBtn.innerHTML : '';
  var submitting = false;

  function formatPhone(raw) {
    var d = String(raw).replace(/\D/g, '').slice(0, 11);
    if (d.length <= 3) return d;
    if (d.length <= 7) return d.slice(0, 3) + '-' + d.slice(3);
    if (d.length <= 10) return d.slice(0, 3) + '-' + d.slice(3, d.length - 4) + '-' + d.slice(-4);
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }
  function setFieldError(field, errEl, msg) { field.classList.add('has-error'); if (errEl) errEl.textContent = msg; var input = $('input', field); if (input) input.setAttribute('aria-invalid', 'true'); }
  function clearFieldError(field, errEl) { field.classList.remove('has-error'); if (errEl) errEl.textContent = ''; var input = $('input', field); if (input) input.removeAttribute('aria-invalid'); }

  nameInput.addEventListener('input', function () { if (fieldName.classList.contains('has-error')) clearFieldError(fieldName, $('#errName')); });
  phoneInput.addEventListener('input', function () { phoneInput.value = formatPhone(phoneInput.value); if (fieldPhone.classList.contains('has-error')) clearFieldError(fieldPhone, $('#errPhone')); });
  consentInput.addEventListener('change', function () { if (consentInput.checked) { consentArea.classList.remove('has-error'); $('#errConsent').textContent = ''; consentInput.removeAttribute('aria-invalid'); } });

  function renderSuccess(payload) {
    var summary = $('#successSummary'); summary.innerHTML = '';
    [['성명', payload.name], ['연락처', payload.phone], ['관심 현장', payload.site]].forEach(function (pair) {
      var row = document.createElement('div'); var dt = document.createElement('dt'); var dd = document.createElement('dd');
      dt.textContent = pair[0]; dd.textContent = pair[1]; row.appendChild(dt); row.appendChild(dd); summary.appendChild(row);
    });
    form.hidden = true; successEl.hidden = false;
    var title = $('#successTitle'); if (title) title.focus({ preventScroll: true });
    successEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var valid = true, firstInvalid = null;
    var name = nameInput.value.trim();
    if (name.length < 2) { setFieldError(fieldName, $('#errName'), '성명을 2자 이상 입력해 주세요.'); valid = false; firstInvalid = firstInvalid || nameInput; } else { clearFieldError(fieldName, $('#errName')); }
    var digits = phoneInput.value.replace(/\D/g, '');
    if (!/^01[016789]\d{7,8}$/.test(digits)) { setFieldError(fieldPhone, $('#errPhone'), '휴대폰 번호를 정확히 입력해 주세요. (예: 010-0000-0000)'); valid = false; firstInvalid = firstInvalid || phoneInput; } else { clearFieldError(fieldPhone, $('#errPhone')); }
    if (!consentInput.checked) { consentArea.classList.add('has-error'); $('#errConsent').textContent = '개인정보 수집·이용에 동의해 주세요.'; consentInput.setAttribute('aria-invalid', 'true'); valid = false; firstInvalid = firstInvalid || consentInput; } else { consentArea.classList.remove('has-error'); $('#errConsent').textContent = ''; consentInput.removeAttribute('aria-invalid'); }
    if (!valid) { if (firstInvalid) firstInvalid.focus(); return; }
    if (submitting) return;

    var payload = { name: name, phone: formatPhone(digits), site: PROJECT_NAME };
    submitError.hidden = true; submitError.textContent = '';
    submitting = true; submitBtn.disabled = true; submitBtn.innerHTML = '접수 중…';

    var body = new URLSearchParams();
    body.append('name', payload.name);
    body.append('phone', payload.phone);
    body.append('projects', PROJECT_NAME);
    body.append('page', PAGE_KEY);
    body.append('referrer', document.referrer || '');
    body.append('pageUrl', window.location.href);
    body.append('userAgent', navigator.userAgent);

    fetch(WEB_APP_URL, { method: 'POST', mode: 'no-cors', body: body })
      .then(function () { submitting = false; submitBtn.disabled = false; submitBtn.innerHTML = submitLabel; renderSuccess(payload); })
      .catch(function () { submitting = false; submitBtn.disabled = false; submitBtn.innerHTML = submitLabel; submitError.textContent = '접수 중 문제가 발생했습니다. 잠시 후 다시 시도하시거나 대표번호 1800-1887로 연락 주세요.'; submitError.hidden = false; });
  });

  var resetBtn = $('#resetForm');
  if (resetBtn) { resetBtn.addEventListener('click', function () { form.reset(); clearFieldError(fieldName, $('#errName')); clearFieldError(fieldPhone, $('#errPhone')); consentArea.classList.remove('has-error'); $('#errConsent').textContent = ''; consentInput.removeAttribute('aria-invalid'); submitError.hidden = true; submitError.textContent = ''; successEl.hidden = true; form.hidden = false; nameInput.focus({ preventScroll: true }); }); }

  /* 본문 복사·우클릭 보호 (입력 필드는 예외) */
  var EDITABLE = 'input, textarea, select, option, label, [contenteditable="true"]';
  function editable(t) { return !!(t && t.closest && t.closest(EDITABLE)); }
  document.addEventListener('contextmenu', function (e) { if (!editable(e.target)) e.preventDefault(); }, true);
  document.addEventListener('dragstart', function (e) { if (!editable(e.target)) e.preventDefault(); }, true);
  document.addEventListener('selectstart', function (e) { if (!editable(e.target)) e.preventDefault(); }, true);
  document.addEventListener('copy', function (e) { if (!editable(e.target) && !editable(document.activeElement)) e.preventDefault(); }, true);
  document.addEventListener('cut', function (e) { if (!editable(e.target) && !editable(document.activeElement)) e.preventDefault(); }, true);
  document.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase();
    var mod = e.ctrlKey || e.metaKey;
    var block = (k === 'f12') ||
      (mod && !e.altKey && e.shiftKey && (k === 'i' || k === 'j' || k === 'c')) ||
      (mod && !e.shiftKey && !e.altKey && k === 'u') ||
      (e.metaKey && e.altKey && (k === 'i' || k === 'j' || k === 'c'));
    if (block) { e.preventDefault(); e.stopPropagation(); return false; }
  }, true);
})();
