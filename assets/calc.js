/* =====================================================================
   LIVESELECT — 세금·수수료 계산기 4종 (2026.12 현행 세법·상한요율 기준)
   1) 취득세  2) 양도소득세  3) 중개수수료(복비)  4) 분양권 전매 실수령액
   모든 계산은 브라우저에서만 수행되며 입력값을 전송하지 않습니다.
   ===================================================================== */
(function () {
  'use strict';

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* -------------------------------------------------------------------
     Money helpers
     ------------------------------------------------------------------- */
  function parseMoney(raw) {
    if (typeof raw === 'number') return Math.max(0, Math.round(raw));
    var v = String(raw == null ? '' : raw).replace(/,/g, '').replace(/\s/g, '');
    if (!v) return 0;
    if (/^\d+(\.\d+)?$/.test(v)) return Math.round(parseFloat(v));
    var total = 0;
    var eok = v.match(/(\d+(?:\.\d+)?)억/);
    if (eok) total += parseFloat(eok[1]) * 1e8;
    var man = v.match(/(\d+(?:\.\d+)?)만/);
    if (man) total += parseFloat(man[1]) * 1e4;
    if (total > 0) return Math.round(total);
    var digits = v.replace(/[^0-9]/g, '');
    return digits ? parseInt(digits, 10) : 0;
  }

  function formatKRW(n) {
    n = Math.round(Number(n) || 0);
    var neg = n < 0;
    var s = Math.abs(n).toLocaleString('ko-KR') + '원';
    return neg ? '-' + s : s;
  }

  function formatKorean(n) {
    n = Math.max(0, Math.round(Number(n) || 0));
    var eok = Math.floor(n / 1e8);
    var man = Math.floor((n % 1e8) / 1e4);
    var won = n % 1e4;
    var parts = [];
    if (eok) parts.push(eok.toLocaleString('ko-KR') + '억');
    if (man) parts.push(man.toLocaleString('ko-KR') + '만');
    if (won) parts.push(won.toLocaleString('ko-KR'));
    return parts.length ? parts.join(' ') + '원' : '0원';
  }

  function pct(frac) {
    var p = Math.round(frac * 100 * 100) / 100;
    var s = String(p);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s + '%';
  }

  function money(id) {
    var el = document.getElementById(id);
    return el ? parseMoney(el.value) : 0;
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function setDD(id, main, smallText) {
    var dd = document.getElementById(id);
    if (!dd) return;
    dd.textContent = '';
    dd.appendChild(document.createTextNode(main));
    if (smallText) {
      var s = document.createElement('small');
      s.textContent = smallText;
      dd.appendChild(s);
    }
  }

  function setBadges(id, arr) {
    var box = document.getElementById(id);
    if (!box) return;
    box.textContent = '';
    arr.forEach(function (b) {
      var span = document.createElement('span');
      span.className = 'result-badge' + (b.accent === 'navy' ? ' result-badge--navy' : '');
      span.textContent = b.text;
      box.appendChild(span);
    });
  }

  /* -------------------------------------------------------------------
     Money inputs · helpers · presets
     ------------------------------------------------------------------- */
  var HELPERS = {
    acqPrice: 'acqPriceHelper',
    transAcqPrice: 'transAcqHelper',
    transSalePrice: 'transSaleHelper',
    transPaidAmount: 'transPaidHelper',
    transPremium: 'transPremiumHelper',
    transNeeds: 'transNeedsHelper',
    brokerPrice: 'brokerPriceHelper',
    brokerPaid: 'brokerPaidHelper',
    brokerPremium: 'brokerPremiumHelper',
    resalePaid: 'resalePaidHelper',
    resalePremium: 'resalePremiumHelper',
    resaleNeeds: 'resaleNeedsHelper'
  };

  function updateHelpers() {
    Object.keys(HELPERS).forEach(function (id) {
      var helper = document.getElementById(HELPERS[id]);
      if (helper) helper.textContent = '= ' + formatKorean(money(id));
    });
  }

  function bindMoneyInputs() {
    $$('.money-input').forEach(function (input) {
      input.addEventListener('focus', function () {
        /* 전체 선택: 새 금액을 바로 덮어써 입력할 수 있게 (억·만 단위 입력도 가능) */
        try { input.select(); } catch (e) { /* ignore */ }
      });
      input.addEventListener('blur', function () {
        var v = parseMoney(input.value);
        input.value = v ? v.toLocaleString('ko-KR') : '0';
        updateHelpers();
      });
      input.addEventListener('input', function () {
        updateHelpers();
      });
    });

    $$('.preset-chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = document.getElementById(btn.getAttribute('data-preset'));
        if (!target) return;
        target.value = Number(btn.getAttribute('data-value')).toLocaleString('ko-KR');
        target.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });
  }

  /* -------------------------------------------------------------------
     01 · 취득세
     ------------------------------------------------------------------- */
  var HOUSE_LABEL = {
    '1': '1주택',
    temp2: '일시적 2주택',
    nonadj2: '비조정대상지역 2주택',
    adj2: '조정대상지역 2주택',
    nonadj3: '비조정대상지역 3주택',
    adj3: '조정대상지역 3주택 이상',
    nonadj4: '비조정대상지역 4주택 이상',
    corp: '법인 주택 취득'
  };

  function acqRateInfo(base, house) {
    var standard = (house === '1' || house === 'temp2' || house === 'nonadj2');
    if (standard) {
      if (base <= 6e8) return { acq: 0.01, edu: 0.001, rural: 0.002, kind: '기본세율 1%' };
      if (base <= 9e8) {
        /* (취득가액 × 2 / 3억 − 3) × 1/100, 소수점 다섯째 자리에서 반올림하여 넷째 자리까지 */
        var r = Math.round(((base * 2 / 3e8 - 3) / 100) * 10000) / 10000;
        if (r < 0.01) r = 0.01;
        if (r > 0.03) r = 0.03;
        return { acq: r, edu: r * 0.1, rural: 0.002, kind: '기본세율 누진(6억 초과~9억 이하)' };
      }
      return { acq: 0.03, edu: 0.003, rural: 0.002, kind: '기본세율 3%' };
    }
    if (house === 'adj2' || house === 'nonadj3') {
      return { acq: 0.08, edu: 0.004, rural: 0.006, kind: '중과 8%' };
    }
    return { acq: 0.12, edu: 0.004, rural: 0.01, kind: '중과 12%' };
  }

  function recalcAcq() {
    var base = money('acqPrice');
    var houseEl = $('#acqHouse');
    if (!houseEl) return;
    var house = houseEl.value;
    var areaEl = $('input[name="acqArea"]:checked');
    var over85 = areaEl && areaEl.value === 'gt85';
    var houseLabel = HOUSE_LABEL[house] || '';
    var areaLabel = over85 ? '전용 85㎡ 초과' : '전용 85㎡ 이하';

    if (base <= 0) {
      setText('acqTotal', '0원');
      setText('acqSub', '취득가액(분양가·매수가)을 입력해 주세요.');
      setText('acqOutPrice', '0원');
      setText('acqOutRate', '-');
      setText('acqOutTax', '0원');
      setText('acqOutEdu', '0원');
      setText('acqOutRural', '-');
      setText('acqOutEff', '-');
      setBadges('acqOutBadges', []);
      setText('acqFormula', '취득가액을 입력하면 세액이 표시됩니다.');
      return;
    }

    var info = acqRateInfo(base, house);
    var acqTax = Math.round(base * info.acq);
    var eduTax = Math.round(base * info.edu);
    var ruralTax = over85 ? Math.round(base * info.rural) : 0;
    var total = acqTax + eduTax + ruralTax;
    var eff = total / base;

    setText('acqTotal', formatKRW(total));
    setText('acqSub', '취득가액 ' + formatKorean(base) + ' · ' + houseLabel + ' · ' + areaLabel);
    setText('acqOutPrice', formatKRW(base));
    setDD('acqOutRate', pct(info.acq), info.kind);
    setDD('acqOutTax', formatKRW(acqTax), '취득가액 × ' + pct(info.acq));
    setDD('acqOutEdu', formatKRW(eduTax), '취득가액 × ' + pct(info.edu));
    if (over85) setDD('acqOutRural', formatKRW(ruralTax), '전용 85㎡ 초과 · ' + pct(info.rural));
    else setDD('acqOutRural', '해당 없음', '전용 85㎡ 이하 비과세');
    setDD('acqOutEff', (Math.round(eff * 10000) / 100).toFixed(2) + '%', '총 납부 세액 ÷ 취득가액');

    setBadges('acqOutBadges', [
      { text: houseLabel },
      { text: areaLabel },
      { text: info.kind, accent: 'navy' },
      { text: over85 ? '농어촌특별세 포함' : '농어촌특별세 비과세' }
    ]);

    setText('acqFormula',
      '취득가액 ' + formatKRW(base) + ' × 취득세율 ' + pct(info.acq) + ' = 취득세 ' + formatKRW(acqTax) +
      ' · 지방교육세 ' + formatKRW(eduTax) +
      (over85 ? ' · 농어촌특별세 ' + formatKRW(ruralTax) : '') +
      ' · 합계 ' + formatKRW(total) + '.');
  }

  /* -------------------------------------------------------------------
     02 · 양도소득세
     ------------------------------------------------------------------- */
  var APT_HOLDING = [
    { v: 'lt1', label: '1년 미만 (70%)', rate: 0.7, ltd: 0 },
    { v: '1to2', label: '1년 이상 ~ 2년 미만 (60%)', rate: 0.6, ltd: 0 },
    { v: '2to3', label: '2년 이상 ~ 3년 미만 (기본세율 · 장특공제 없음)', rate: 0, ltd: 0 },
    { v: '3to4', label: '3년 이상 ~ 4년 미만 (기본세율 · 장특공제 6%)', rate: 0, ltd: 0.06 },
    { v: '4to5', label: '4년 이상 ~ 5년 미만 (기본세율 · 장특공제 8%)', rate: 0, ltd: 0.08 },
    { v: '5to6', label: '5년 이상 ~ 6년 미만 (기본세율 · 장특공제 10%)', rate: 0, ltd: 0.10 },
    { v: '6to7', label: '6년 이상 ~ 7년 미만 (기본세율 · 장특공제 12%)', rate: 0, ltd: 0.12 },
    { v: '7to8', label: '7년 이상 ~ 8년 미만 (기본세율 · 장특공제 14%)', rate: 0, ltd: 0.14 },
    { v: '8to9', label: '8년 이상 ~ 9년 미만 (기본세율 · 장특공제 16%)', rate: 0, ltd: 0.16 },
    { v: '9to10', label: '9년 이상 ~ 10년 미만 (기본세율 · 장특공제 18%)', rate: 0, ltd: 0.18 },
    { v: '10to11', label: '10년 이상 ~ 11년 미만 (기본세율 · 장특공제 20%)', rate: 0, ltd: 0.20 },
    { v: '11to12', label: '11년 이상 ~ 12년 미만 (기본세율 · 장특공제 22%)', rate: 0, ltd: 0.22 },
    { v: '12to13', label: '12년 이상 ~ 13년 미만 (기본세율 · 장특공제 24%)', rate: 0, ltd: 0.24 },
    { v: '13to14', label: '13년 이상 ~ 14년 미만 (기본세율 · 장특공제 26%)', rate: 0, ltd: 0.26 },
    { v: '14to15', label: '14년 이상 ~ 15년 미만 (기본세율 · 장특공제 28%)', rate: 0, ltd: 0.28 },
    { v: 'gte15', label: '15년 이상 (기본세율 · 장특공제 30%)', rate: 0, ltd: 0.30 }
  ];
  var PRESALE_HOLDING = [
    { v: 'lt1', label: '1년 미만 (70%)', rate: 0.7, ltd: 0 },
    { v: 'gte1', label: '1년 이상 (60%)', rate: 0.6, ltd: 0 }
  ];
  var TRANS_BRACKETS = [
    [14e6, 0.06, 0, '6%'],
    [50e6, 0.15, 126e4, '15%'],
    [88e6, 0.24, 576e4, '24%'],
    [150e6, 0.35, 1544e4, '35%'],
    [300e6, 0.38, 1994e4, '38%'],
    [500e6, 0.40, 2594e4, '40%'],
    [1000e6, 0.42, 3594e4, '42%'],
    [Infinity, 0.45, 6594e4, '45%']
  ];

  function progressiveTax(taxBase) {
    for (var i = 0; i < TRANS_BRACKETS.length; i++) {
      var b = TRANS_BRACKETS[i];
      if (taxBase <= b[0]) {
        return { tax: Math.max(0, taxBase * b[1] - b[2]), rateLabel: b[3] };
      }
    }
    return { tax: 0, rateLabel: '-' };
  }

  function currentAsset() {
    var el = $('input[name="transAsset"]:checked');
    return el ? el.value : 'apt';
  }

  function populateHolding(asset) {
    var sel = $('#transHolding');
    if (!sel) return;
    var list = asset === 'presale' ? PRESALE_HOLDING : APT_HOLDING;
    var prev = sel.value;
    sel.textContent = '';
    list.forEach(function (h) {
      var o = document.createElement('option');
      o.value = h.v;
      o.textContent = h.label;
      sel.appendChild(o);
    });
    var valid = list.some(function (h) { return h.v === prev; });
    if (valid) sel.value = prev;
    else sel.value = asset === 'presale' ? 'gte1' : '2to3';
  }

  function syncTransFields() {
    var asset = currentAsset();
    var isApt = asset === 'apt';
    var acqField = $('#transFieldAcq');
    var saleField = $('#transFieldSale');
    var paidField = $('#transFieldPaid');
    var premField = $('#transFieldPremium');
    if (acqField) acqField.hidden = !isApt;
    if (saleField) saleField.hidden = !isApt;
    if (paidField) paidField.hidden = isApt;
    if (premField) premField.hidden = isApt;
    populateHolding(asset);
    setText('transHoldingNote', isApt
      ? '일반 아파트는 1년 미만 70%, 1년 이상 2년 미만 60%, 2년 이상 기본세율(6~45%)이 적용됩니다. 3년 이상 보유 시 일반 장기보유특별공제(표1)를 반영합니다.'
      : '분양권은 보유 1년 미만 70%, 1년 이상 60%의 단일 세율이며 장기보유특별공제가 적용되지 않습니다.');
    recalcTrans();
  }

  function findHolding(asset, v) {
    var list = asset === 'presale' ? PRESALE_HOLDING : APT_HOLDING;
    for (var i = 0; i < list.length; i++) if (list[i].v === v) return list[i];
    return list[list.length - 1];
  }

  function recalcTrans() {
    var asset = currentAsset();
    var isApt = asset === 'apt';
    var acq, sale, gain;

    if (isApt) {
      acq = money('transAcqPrice');
      sale = money('transSalePrice');
    } else {
      acq = money('transPaidAmount');
      sale = acq + money('transPremium');
      setText('transSaleComputed', '양도가액 = 기납입금 + 프리미엄 = ' + formatKRW(sale));
    }

    var needs = money('transNeeds');
    var holdingEl = $('#transHolding');
    var h = findHolding(asset, holdingEl ? holdingEl.value : '');
    var basicDedEl = $('#transBasicDed');
    var basicDed = basicDedEl && basicDedEl.checked;

    gain = Math.max(0, sale - acq - needs);
    var ltdRate = (isApt && h.ltd) ? h.ltd : 0;
    var ltd = Math.round(gain * ltdRate);
    var afterLtd = Math.max(0, gain - ltd);
    var basic = (basicDed && afterLtd > 0) ? Math.min(2500000, afterLtd) : 0;
    var taxBase = Math.max(0, afterLtd - basic);

    var tax, rateMain, rateSmall;
    if (isApt && !h.rate) {
      var prog = progressiveTax(taxBase);
      tax = Math.round(prog.tax);
      rateMain = '기본세율 ' + (taxBase > 0 ? prog.rateLabel : '-');
      rateSmall = '누진세율 · 지방소득세 10% 별도';
    } else {
      tax = Math.round(taxBase * h.rate);
      rateMain = pct(h.rate);
      rateSmall = isApt ? '단기보유 세율' : '분양권 단일세율';
    }
    var local = Math.round(tax * 0.1);
    var total = tax + local;

    if (sale <= 0 || acq <= 0) {
      setText('transTotal', '0원');
      setText('transSub', isApt ? '취득가액(매수가)과 양도가액(매도가)을 입력해 주세요.' : '기납입금과 프리미엄을 입력해 주세요.');
      setText('transOutSale', formatKRW(sale));
      setText('transOutAcq', formatKRW(acq));
      setText('transOutNeeds', formatKRW(needs));
      setText('transOutGain', '0원');
      setText('transOutLtd', '0원');
      setText('transOutBasic', '0원');
      setText('transOutBase', '0원');
      setText('transOutRate', '-');
      setText('transOutTax', '0원');
      setText('transOutLocal', '0원');
      setBadges('transOutBadges', []);
      setText('transFormula', '금액을 입력하면 예상 양도소득세가 표시됩니다.');
      return;
    }

    setText('transTotal', formatKRW(total));
    setText('transSub', '양도차익 ' + formatKRW(gain) + ' · 과세표준 ' + formatKRW(taxBase) + ' · ' + rateMain + (tax > 0 ? '' : ' (과세표준 없음)'));
    setText('transOutSale', formatKRW(sale));
    setText('transOutAcq', formatKRW(acq));
    setText('transOutNeeds', formatKRW(needs));
    setText('transOutGain', formatKRW(gain));
    setDD('transOutLtd', formatKRW(ltd), ltdRate ? '장특공제 ' + pct(ltdRate) + ' (일반 표1)' : '적용 없음');
    setDD('transOutBasic', formatKRW(basic), basicDed ? '연 250만 원 한도' : '미적용');
    setText('transOutBase', formatKRW(taxBase));
    setDD('transOutRate', rateMain, rateSmall);
    setText('transOutTax', formatKRW(tax));
    setText('transOutLocal', formatKRW(local));

    var badges = [
      { text: isApt ? '일반 아파트' : '분양권' },
      { text: h.label, accent: 'navy' },
      { text: '지방소득세 10% 포함' }
    ];
    if (isApt && !h.rate && taxBase > 0) badges.push({ text: '1세대 1주택 비과세 여부 별도 확인' });
    setBadges('transOutBadges', badges);

    var formula;
    if (gain <= 0) {
      formula = '양도차익이 없어 예상 양도소득세는 0원입니다. (양도가액 ' + formatKRW(sale) + ' − 취득가액 ' + formatKRW(acq) + ' − 필요경비 ' + formatKRW(needs) + ')';
    } else {
      formula = '양도차익 ' + formatKRW(gain) +
        (ltd ? ' − 장특공제 ' + formatKRW(ltd) : '') +
        (basic ? ' − 기본공제 ' + formatKRW(basic) : '') +
        ' = 과세표준 ' + formatKRW(taxBase) +
        ' × ' + rateMain + ' = 양도소득세 ' + formatKRW(tax) +
        ' + 지방소득세 ' + formatKRW(local) + ' = ' + formatKRW(total) + ' (모의 계산)';
      if (isApt && taxBase > 0) formula += ' · 1세대 1주택 비과세 요건(보유 2년 이상·양도가액 12억 원 이하 등)에 해당하면 세액은 0원입니다.';
    }
    setText('transFormula', formula);
  }

  /* -------------------------------------------------------------------
     03 · 중개수수료 (공인중개사법 시행규칙 별표1 · 주택 매매/분양권)
     ------------------------------------------------------------------- */
  var BROKER_BANDS = [
    { max: 5e7, rate: 0.006, cap: 250000, label: '5천만 원 미만' },
    { max: 2e8, rate: 0.005, cap: 800000, label: '5천만 원 이상 ~ 2억 원 미만' },
    { max: 9e8, rate: 0.004, cap: 0, label: '2억 원 이상 ~ 9억 원 미만' },
    { max: 12e8, rate: 0.005, cap: 0, label: '9억 원 이상 ~ 12억 원 미만' },
    { max: 15e8, rate: 0.006, cap: 0, label: '12억 원 이상 ~ 15억 원 미만' },
    { max: Infinity, rate: 0.007, cap: 0, label: '15억 원 이상' }
  ];

  function brokerBand(amount) {
    for (var i = 0; i < BROKER_BANDS.length; i++) {
      if (amount < BROKER_BANDS[i].max) return BROKER_BANDS[i];
    }
    return BROKER_BANDS[BROKER_BANDS.length - 1];
  }

  function brokerCalc(amount, customRate) {
    var band = brokerBand(amount);
    var appliedRate = band.rate;
    var clamped = false;
    if (typeof customRate === 'number' && customRate > 0) {
      if (customRate > band.rate) clamped = true;
      else appliedRate = customRate;
    }
    var rawFee = Math.round(amount * appliedRate);
    var fee = rawFee;
    var capApplied = false;
    if (band.cap && fee > band.cap) { fee = band.cap; capApplied = true; }
    return { band: band, appliedRate: appliedRate, fee: fee, capApplied: capApplied, clamped: clamped };
  }

  function currentBrokerType() {
    var el = $('input[name="brokerType"]:checked');
    return el ? el.value : 'sale';
  }

  function syncBrokerFields() {
    var type = currentBrokerType();
    var isSale = type === 'sale';
    var pf = $('#brokerFieldPrice');
    var paid = $('#brokerFieldPaid');
    var prem = $('#brokerFieldPremium');
    if (pf) pf.hidden = !isSale;
    if (paid) paid.hidden = isSale;
    if (prem) prem.hidden = isSale;
    recalcBroker();
  }

  function recalcBroker() {
    var type = currentBrokerType();
    var isSale = type === 'sale';
    var amount;
    if (isSale) {
      amount = money('brokerPrice');
    } else {
      amount = money('brokerPaid') + money('brokerPremium');
      setText('brokerAmountComputed', '분양권 거래금액 = 기납입금 + 프리미엄 = ' + formatKRW(amount));
    }
    var autoEl = $('#brokerAutoRate');
    var auto = autoEl && autoEl.checked;
    var customWrap = $('#brokerCustomWrap');
    if (customWrap) customWrap.hidden = auto;
    var customRate = null;
    if (!auto) {
      var crEl = $('#brokerCustomRate');
      var cr = crEl ? parseFloat(crEl.value) : NaN;
      customRate = (isFinite(cr) && cr > 0) ? cr / 100 : null;
    }
    var vatEl = $('#brokerVat');
    var useVat = vatEl && vatEl.checked;

    if (amount <= 0) {
      setText('brokerTotal', '0원');
      setText('brokerSub', isSale ? '거래금액(매매가)을 입력해 주세요.' : '기납입금과 프리미엄을 입력해 주세요.');
      setText('brokerOutAmount', '0원');
      setText('brokerOutBand', '-');
      setText('brokerOutRate', '-');
      setText('brokerOutCap', '-');
      setText('brokerOutFee', '0원');
      setText('brokerOutVat', '0원');
      setText('brokerOutTotal', '0원');
      setBadges('brokerOutBadges', []);
      setText('brokerFormula', '거래금액을 입력하면 중개수수료가 표시됩니다.');
      return;
    }

    var res = brokerCalc(amount, customRate);
    var vat = useVat ? Math.round(res.fee * 0.1) : 0;
    var total = res.fee + vat;

    setText('brokerTotal', formatKRW(total));
    setText('brokerSub', res.band.label + ' · ' + (customRate ? '협의 요율 ' + pct(res.appliedRate) : '상한요율 ' + pct(res.band.rate)) + (res.capApplied ? ' · 한도액 ' + formatKRW(res.band.cap) : '') + (useVat ? ' · 부가세 10% 별도' : ' · 부가세 미포함'));
    setText('brokerOutAmount', formatKRW(amount));
    setText('brokerOutBand', res.band.label);
    setDD('brokerOutRate', pct(res.appliedRate), customRate ? ('상한요율 ' + pct(res.band.rate) + ' 이하 협의') : '상한요율 자동 적용');
    setDD('brokerOutCap', res.band.cap ? formatKRW(res.band.cap) : '없음', res.capApplied ? '한도액 적용됨' : (res.band.cap ? '한도액 이하' : '해당 구간 한도 없음'));
    setDD('brokerOutFee', formatKRW(res.fee), res.capApplied ? '한도액 ' + formatKRW(res.band.cap) + ' 적용' : '거래금액 × ' + pct(res.appliedRate));
    setText('brokerOutVat', useVat ? formatKRW(vat) : '0원');
    setText('brokerOutTotal', formatKRW(total));

    var badges = [
      { text: isSale ? '주택 매매' : '분양권 전매' },
      { text: res.band.label, accent: 'navy' },
      { text: '상한요율 ' + pct(res.band.rate) }
    ];
    if (res.capApplied) badges.push({ text: '한도액 ' + formatKRW(res.band.cap) + ' 적용' });
    if (res.clamped) badges.push({ text: '입력 요율이 상한 초과 → 상한요율 적용' });
    if (useVat) badges.push({ text: '부가세 10% 포함' });
    setBadges('brokerOutBadges', badges);

    setText('brokerFormula',
      '거래금액 ' + formatKRW(amount) +
      ' × ' + pct(res.appliedRate) +
      ' = ' + formatKRW(res.fee) +
      (res.capApplied ? ' (한도액 적용)' : '') +
      (useVat ? ' + 부가가치세 10% ' + formatKRW(vat) : '') +
      ' = ' + formatKRW(total) + '.');
  }

  /* -------------------------------------------------------------------
     04 · 분양권 전매 실수령액
     ------------------------------------------------------------------- */
  function recalcResale() {
    var paid = money('resalePaid');
    var premium = money('resalePremium');
    var needs = money('resaleNeeds');
    var holdEl = $('input[name="resaleHold"]:checked');
    var hold = holdEl ? holdEl.value : 'gte1';
    var rate = hold === 'lt1' ? 0.7 : 0.6;
    var basicEl = $('#resaleBasicDed');
    var useBasic = basicEl && basicEl.checked;
    var vatEl = $('#resaleVat');
    var useVat = vatEl && vatEl.checked;

    var amount = paid + premium;
    var b = brokerCalc(amount, null);
    var fee = amount > 0 ? b.fee : 0;
    var vat = useVat ? Math.round(fee * 0.1) : 0;
    var feeTotal = fee + vat;

    var totalNeeds = needs + feeTotal;
    var gain = Math.max(0, premium - totalNeeds);
    var basic = (useBasic && gain > 0) ? Math.min(2500000, gain) : 0;
    var taxBase = Math.max(0, gain - basic);
    var tax = Math.round(taxBase * rate);
    var local = Math.round(tax * 0.1);
    var taxTotal = tax + local;
    var net = premium - taxTotal - feeTotal;

    if (premium <= 0) {
      setText('resaleNet', '0원');
      setText('resaleSub', '프리미엄을 입력해 주세요.');
      setText('resaleOutPremium', '0원');
      setText('resaleOutTax', '0원');
      setText('resaleOutFee', formatKRW(feeTotal));
      setText('resaleOutAmount', formatKRW(amount));
      setText('resaleOutBand', '-');
      setText('resaleOutBase', '0원');
      setText('resaleOutRate', pct(rate));
      setBadges('resaleOutBadges', []);
      setText('resaleFormula', '프리미엄을 입력하면 예상 양도세와 최종 실수령액이 표시됩니다.');
      return;
    }

    setText('resaleNet', formatKRW(net));
    setText('resaleSub', '프리미엄 ' + formatKorean(premium) + ' · 양도세율 ' + pct(rate) + (useBasic ? ' · 기본공제 250만 원 반영' : ' · 기본공제 미적용'));
    setText('resaleOutPremium', formatKRW(premium));
    setDD('resaleOutTax', formatKRW(taxTotal), '국세 ' + formatKRW(tax) + ' + 지방소득세 ' + formatKRW(local));
    setDD('resaleOutFee', formatKRW(feeTotal), '수수료 ' + formatKRW(fee) + (useVat ? ' + 부가세 ' + formatKRW(vat) : ' (부가세 미포함)'));
    setText('resaleOutAmount', formatKRW(amount));
    setDD('resaleOutBand', pct(b.appliedRate) + ' · ' + b.band.label, b.capApplied ? '한도액 ' + formatKRW(b.band.cap) + ' 적용' : '상한요율 자동 적용');
    setDD('resaleOutBase', formatKRW(taxBase), '양도차익 ' + formatKRW(gain) + (basic ? ' − 기본공제 ' + formatKRW(basic) : ''));
    setDD('resaleOutRate', pct(rate), hold === 'lt1' ? '보유 1년 미만 · 단일세율' : '보유 1년 이상 · 단일세율');

    var badges = [
      { text: '분양권 전매' },
      { text: hold === 'lt1' ? '보유 1년 미만 70%' : '보유 1년 이상 60%', accent: 'navy' },
      { text: '지방소득세 10% 포함' }
    ];
    if (b.capApplied) badges.push({ text: '중개수수료 한도액 적용' });
    if (net < 0) badges.push({ text: '세금·수수료가 프리미엄 초과' });
    setBadges('resaleOutBadges', badges);

    setText('resaleFormula',
      '과세표준 = 프리미엄 ' + formatKRW(premium) + ' − 필요경비 ' + formatKRW(totalNeeds) +
      (basic ? ' − 기본공제 ' + formatKRW(basic) : '') +
      ' = ' + formatKRW(taxBase) + ' × ' + pct(rate) + ' = 양도소득세 ' + formatKRW(tax) + ' + 지방소득세 ' + formatKRW(local) +
      ' / 최종 실수령액 = 프리미엄 − 양도세 ' + formatKRW(taxTotal) + ' − 중개수수료 ' + formatKRW(feeTotal) + ' = ' + formatKRW(net) + ' (모의 계산).');
  }

  /* -------------------------------------------------------------------
     Tabs · hash routing
     ------------------------------------------------------------------- */
  var ORDER = ['acq', 'transfer', 'broker', 'resale'];
  var tabEls = $$('.calc-tab');
  var panels = $$('.calc-panel');

  function scrollToPanel(key, smooth) {
    var panel = document.getElementById(key);
    if (!panel) return;
    var header = $('#siteHeader');
    var tabsWrap = $('.calc-tabs-wrap');
    var offset = (header ? header.offsetHeight : 0) + (tabsWrap ? tabsWrap.offsetHeight : 0) + 10;
    var y = panel.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, y), behavior: smooth ? 'smooth' : 'auto' });
  }

  function activateTab(key, opts) {
    opts = opts || {};
    if (ORDER.indexOf(key) === -1) key = 'acq';
    tabEls.forEach(function (t) {
      var on = t.getAttribute('data-tab') === key;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach(function (p) {
      p.hidden = p.getAttribute('data-panel') !== key;
    });
    if (opts.hash) {
      try { history.replaceState(null, '', '#' + key); } catch (e) { /* ignore */ }
    }
    if (opts.scroll) scrollToPanel(key, !!opts.smooth);
  }

  if (tabEls.length) {
    tabEls.forEach(function (tab, i) {
      tab.addEventListener('click', function () {
        activateTab(tab.getAttribute('data-tab'), { hash: true, scroll: true, smooth: true });
      });
      tab.addEventListener('keydown', function (e) {
        var k = e.key;
        var next = null;
        if (k === 'ArrowRight' || k === 'ArrowDown') next = (i + 1) % tabEls.length;
        else if (k === 'ArrowLeft' || k === 'ArrowUp') next = (i - 1 + tabEls.length) % tabEls.length;
        else if (k === 'Home') next = 0;
        else if (k === 'End') next = tabEls.length - 1;
        if (next !== null) {
          e.preventDefault();
          tabEls[next].focus();
          tabEls[next].click();
        }
      });
    });

    window.addEventListener('hashchange', function () {
      var key = (location.hash || '').replace('#', '');
      if (ORDER.indexOf(key) !== -1) activateTab(key, { scroll: true });
    });

    var initial = (location.hash || '').replace('#', '');
    activateTab(ORDER.indexOf(initial) !== -1 ? initial : 'acq', {});
    if (ORDER.indexOf(initial) !== -1) {
      window.setTimeout(function () { scrollToPanel(initial, false); }, 30);
    }
  }

  /* -------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------- */
  function boot() {
    updateHelpers();

    var acqForm = $('#acqForm');
    if (acqForm) {
      acqForm.addEventListener('input', recalcAcq);
      acqForm.addEventListener('change', recalcAcq);
      acqForm.addEventListener('submit', function (e) { e.preventDefault(); });
      recalcAcq();
    }

    var transForm = $('#transForm');
    if (transForm) {
      populateHolding(currentAsset());
      syncTransFields();
      $$('input[name="transAsset"]', transForm).forEach(function (r) {
        r.addEventListener('change', syncTransFields);
      });
      transForm.addEventListener('input', function (e) {
        if (e.target && e.target.name === 'transAsset') return;
        recalcTrans();
      });
      transForm.addEventListener('change', function (e) {
        if (e.target && e.target.name === 'transAsset') return;
        recalcTrans();
      });
      transForm.addEventListener('submit', function (e) { e.preventDefault(); });
      recalcTrans();
    }

    var brokerForm = $('#brokerForm');
    if (brokerForm) {
      syncBrokerFields();
      $$('input[name="brokerType"]', brokerForm).forEach(function (r) {
        r.addEventListener('change', syncBrokerFields);
      });
      brokerForm.addEventListener('input', function (e) {
        if (e.target && e.target.name === 'brokerType') return;
        recalcBroker();
      });
      brokerForm.addEventListener('change', function (e) {
        if (e.target && e.target.name === 'brokerType') return;
        recalcBroker();
      });
      brokerForm.addEventListener('submit', function (e) { e.preventDefault(); });
      recalcBroker();
    }

    var resaleForm = $('#resaleForm');
    if (resaleForm) {
      resaleForm.addEventListener('input', recalcResale);
      resaleForm.addEventListener('change', recalcResale);
      resaleForm.addEventListener('submit', function (e) { e.preventDefault(); });
      recalcResale();
    }

    /* Header scroll shadow / mobile menu */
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
  }

  bindMoneyInputs();
  boot();
})();
