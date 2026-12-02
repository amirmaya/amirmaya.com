/* Fiyat simülatörü — drag price / deal / coupon / ads; everything recomputes via ENGINE.simulate. */
(function (root) {
  var h = root.DOM.h, qm = root.DOM.qm, delta = root.DOM.delta;
  function defaultSku(ctx) {
    var a = ctx.E.topActions(ctx.model).filter(function (x) { return x.simulator && x.sku && x.rule === 'BB-05'; })[0]
      || ctx.E.actions(ctx.model).filter(function (x) { return x.simulator && x.sku; })[0];
    return a ? a.sku : ctx.model.list[0].sku;
  }
  function render(el, ctx, route) {
    var F = ctx.F, E = ctx.E, P = ctx.P, model = ctx.model;
    var sku = route.query.sku && model.skus[route.query.sku] ? route.query.sku : defaultSku(ctx);
    root.UI.pageHead(el, { title: 'Fiyat simülatörü', what: 'Fiyatı, deal indirimini, kuponu ve reklam bütçesini değiştir. Komisyon, birim marj, buy box, deal uygunluğu, haftalık adet ve aylık kâr anında yeniden hesaplanır.',
      range: F.date(P.TODAY) + ' · anlık', ruleId: 'SIM-01' });

    // ---------- SKU picker
    var pickCard = h('div.card'), body = h('div');
    var input = h('input', { type: 'search', id: 'sku-search', placeholder: 'SKU veya ürün adı ara', autocomplete: 'off', 'aria-label': 'SKU ara' });
    var results = h('div.results', { hidden: true });
    function showResults() {
      var t = input.value.trim().toLowerCase();
      root.DOM.clear(results);
      var list = model.list.filter(function (s) { return !t || s.sku.toLowerCase().indexOf(t) >= 0 || s.title.toLowerCase().indexOf(t) >= 0; }).slice(0, 12);
      list.forEach(function (s) {
        results.appendChild(h('button', { type: 'button', onmousedown: function (e) { e.preventDefault(); choose(s.sku); } },
          h('span.code', null, s.sku), h('span', null, E.shortTitle(s)), h('span.spacer'), h('span.faint', null, s.channel + ' · ' + F.tl(s.price))));
      });
      if (!list.length) results.appendChild(h('div.empty', { style: 'padding:10px 12px' }, 'Eşleşen SKU yok.'));
      results.hidden = false;
    }
    input.addEventListener('focus', showResults);
    input.addEventListener('input', showResults);
    input.addEventListener('blur', function () { results.hidden = true; });
    pickCard.appendChild(h('div.search', null, input, results));
    pickCard.appendChild(body);
    el.appendChild(pickCard);
    var main = h('div.grid.grid-7-5', { style: 'margin-top:16px' });
    el.appendChild(main);

    function choose(newSku) {
      sku = newSku; input.value = ''; results.hidden = true;
      try { history.replaceState(null, '', '#/simulator?sku=' + encodeURIComponent(sku)); } catch (e) { /* file:// may refuse */ }
      draw();
    }

    function draw() {
      var s = model.skus[sku], mo = s.months[P.MONTH];
      var cur = E.currentOpts(s), st = Object.assign({}, cur);
      root.DOM.clear(body); root.DOM.clear(main);
      var chanTxt = s.channel === 'FBA' ? 'FBA · Prime' : (s.channel === 'SF' ? 'Seller Flex · Prime' : 'MFN · Prime yok');
      body.appendChild(h('div.row', { style: 'margin-top:20px;align-items:flex-start' },
        h('div', null, h('div.card-title', { id: 'sim-title' }, s.title), h('div.faint.small', { style: 'margin-top:2px' }, s.sku + ' · ' + s.asin)),
        h('span.spacer'), h('span.chip', null, chanTxt), s.deal ? h('span.chip.accent', null, 'Deal açık −' + F.pct(s.deal.pct, 0)) : null,
        s.coupon ? h('span.chip', null, 'Kupon ' + F.tl(s.coupon.tl)) : null, s.downtime ? h('span.chip.neg', null, E.downtimeLabel(s.downtime)) : null));
      var down = s.downtime, liveTxt = null;
      if (down) liveTxt = down.liveDays >= P.DAYS_IN_MONTH ? F.monthOnly(P.MONTH) + ' satış hızına göre'
        : (down.liveDays > 0 ? '1–' + F.dateShort(P.MONTH + '-' + (down.liveDays < 10 ? '0' : '') + down.liveDays) + ' satış hızına göre' : 'durmadan önce satış verisi yok');
      function fact(k, v, sub, rule) { return h('div.kpi', null, h('div.k', null, k, rule ? qm(rule) : null), h('div.v', null, v), sub ? h('div.s', null, sub) : null); }
      var ptw = s.foep.status === 'VALID_FOEP' ? s.foep.priceToWin : null;
      body.appendChild(h('div.facts', null,
        fact('Mevcut fiyat', F.tl(s.price), s.deal ? 'deal fiyatı ' + F.tl(s.deal.price) : 'liste fiyatı'),
        fact('Buy box payı', F.pct(mo.bb, 0), F.monthOnly(P.MONTH), 'BB-01'),
        fact('Kutuyu kazanma', ptw !== null ? F.price(ptw) : '—', s.foep.status === 'NO_COMPETING_OFFER' ? 'rakip teklif yok' : (ptw !== null ? 'FOEP' : 'teklif uygun değil'), 'SIM-08'),
        fact('Referans fiyat', s.ref.wasPrice ? F.price(s.ref.wasPrice) : '—', 'WasPrice', 'SIM-04'),
        fact('Son 30 gün en düşük', s.ref.ownT30Low ? F.price(s.ref.ownT30Low) : '—', 'kendi satış fiyatın', 'SIM-04'),
        down ? fact('Adet / hafta', '0', 'satış durdu · öncesi ' + F.num(down.liveDays > 0 ? mo.units * 7 / down.liveDays : 0, 1) + '/hafta', 'SIM-09')
          : fact('Adet / hafta', F.num(mo.units * 7 / 30, 1), F.monthOnly(P.MONTH) + ' ortalaması')));

      // ---------- controls
      var be0 = E.breakEvenPrice(s, {}, P);
      var lo = Math.floor(Math.min(0.6 * s.price, be0 ? be0 * 0.92 : Infinity, ptw ? ptw * 0.92 : Infinity));
      var hi = Math.ceil(1.4 * s.price);
      lo = Math.max(1, lo);
      var priceRange = h('input', { type: 'range', id: 'sim-price', min: lo, max: hi, step: 1, value: Math.round(st.price), 'aria-label': 'Liste fiyatı' });
      var priceNum = h('input', { type: 'number', id: 'sim-price-num', min: lo, max: hi, step: 1, value: Math.round(st.price), 'aria-label': 'Liste fiyatı ₺' });
      var markerBox = h('div');
      var dealRange = h('input', { type: 'range', id: 'sim-deal', min: 0, max: 50, step: 1, value: Math.round(st.dealPct * 100), 'aria-label': 'Deal indirimi %' });
      var dealVal = h('span.num', { id: 'sim-deal-val' });
      var dealState = h('div.ctl-state', { id: 'sim-deal-state' });
      var couponMax = Math.max(10, Math.round(0.3 * s.price));
      var couponRange = h('input', { type: 'range', id: 'sim-coupon', min: 0, max: couponMax, step: 1, value: Math.round(st.couponTL), 'aria-label': 'Kupon ₺' });
      var couponVal = h('span.num', { id: 'sim-coupon-val' });
      var adsRange = h('input', { type: 'range', id: 'sim-ads', min: 0, max: 20000, step: 250, value: 0, 'aria-label': 'Ek reklam bütçesi ₺/ay' });
      var adsVal = h('span.num', { id: 'sim-ads-val' });
      var adsState = h('div.ctl-state', { id: 'sim-ads-state' });
      var resetBtn = h('button.btn', { type: 'button', id: 'sim-reset' }, 'Mevcuda dön');
      var T = model.inputs.targetMargin;
      var targetBtn = h('button.btn.primary', { type: 'button', id: 'sim-target', title: 'Fiyatı, hedef net kârı (%' + F.num(T * 100, 0) + ') veren fiyata getirir' }, 'Hedef fiyatı bul (%' + F.num(T * 100, 0) + ')');
      var targetMsg = h('div.ctl-state', { id: 'sim-target-msg' });
      var controls = h('div.card', null,
        h('div.row', { style: 'margin-bottom:8px' }, h('div.card-title', null, 'Kontroller'), h('span.spacer'), targetBtn, resetBtn),
        h('div', { style: 'margin-bottom:12px' }, targetMsg),
        h('div.ctl', null, h('div.ctl-head', null, h('span.lbl', null, 'Liste fiyatı'), h('span.help', null, 'KDV dahil'), qm('SIM-01'), h('span.val', null, '₺', priceNum)),
          h('div.slider', null, priceRange, markerBox, h('div.range-ends', null, h('span', null, F.tl(lo)), h('span', null, F.tl(hi))))),
        h('div.ctl', null, h('div.ctl-head', null, h('span.lbl', null, 'Deal indirimi'), qm('SIM-04'), h('span.val', null, dealVal)),
          h('div.slider', null, dealRange), dealState),
        h('div.ctl', null, h('div.ctl-head', null, h('span.lbl', null, 'Kupon'), h('span.help', null, 'müşterilerin bir kısmı kullanır'), qm('SIM-02'), h('span.val', null, couponVal)),
          h('div.slider', null, couponRange), h('div.ctl-state', null, 'Kullanım oranı ' + F.pct(s.couponShare, 0) + (s.couponShareFromData ? ' (bu ürünün ' + F.monthOnly(P.MONTH) + ' verisi)' : ' (varsayılan)'))),
        h('div.ctl', null, h('div.ctl-head', null, h('span.lbl', null, 'Ek reklam bütçesi'), h('span.help', null, 'aylık'), h('span.chip.ads', null, 'Ads API'), qm('SIM-05'), h('span.val', null, adsVal)),
          h('div.slider', null, adsRange), adsState));

      // ---------- results
      var bigProfit = h('div.v', { id: 'sim-profit' }), bigProfitD = h('div', { id: 'sim-profit-delta' });
      var bigUnits = h('div.v', { id: 'sim-units' }), bigUnitsD = h('div', { id: 'sim-units-delta' });
      var bbRow = h('div.v', { id: 'sim-bb' }), dlRow = h('div.v', { id: 'sim-deal-res' }), bbDot = h('span.dot'), dlDot = h('span.dot');
      var warn = h('div', { id: 'sim-warn' });
      var downBox = down ? h('div.warnline', { id: 'sim-downtime', style: 'margin-bottom:16px' }, h('span.dot.neg', { style: 'margin-top:5px' }),
        h('span', null, 'Şu an satış yok: ' + E.downtimeLabel(down).toLowerCase() + ', ' + F.dateShort(down.since) + ' itibarıyla. Şimdiki adet 0/hafta, aylık kâr ₺0. Aşağıdaki sonuç düzeltildikten sonrası için, ' + liveTxt + '.'), qm('SIM-09')) : null;
      var baseTxt = down ? 'düzeltilince, bugünkü ayarla' : 'mevcut durum', vsTxt = down ? ' bugünkü ayara göre' : ' mevcuda göre';
      var unitBody = h('tbody'), chainBox = h('div', { id: 'sim-chain' });
      var results = h('div.card', null,
        h('div.card-title', { style: 'margin-bottom:16px' }, down ? 'Sonuç · düzeltildikten sonra' : 'Sonuç', qm('SIM-06')),
        downBox,
        h('div.res-big', null,
          h('div.kpi', null, h('div.k', null, 'Aylık kâr'), bigProfit, bigProfitD),
          h('div.kpi', null, h('div.k', null, 'Adet / hafta', qm('SIM-05')), bigUnits, bigUnitsD)),
        h('div', { style: 'margin-top:20px' },
          h('div.status-row', null, h('span.k', null, 'Buy box'), bbDot, bbRow, h('span.spacer'), qm('SIM-03')),
          h('div.status-row', null, h('span.k', null, 'Deal'), dlDot, dlRow, h('span.spacer'), qm('SIM-04'))),
        warn,
        h('div.divider'),
        h('div.row', { style: 'margin-bottom:6px' }, h('div.card-title', null, 'Adet başına'), qm('MRJ-01')),
        h('table.tbl.unit-tbl', null, unitBody),
        h('div.divider'), chainBox);
      main.appendChild(controls); main.appendChild(results);

      function row(label, value, extra, strong) {
        return h('tr', null, h('td', { style: strong ? 'color:var(--text);font-weight:600' : '' }, label, extra || null),
          h('td.r', { style: strong ? 'font-weight:600' : '' }, value));
      }
      function update() {
        var r = E.simulate(s, st, model), m = r.margin;
        priceRange.value = Math.round(st.price);
        if (document.activeElement !== priceNum) priceNum.value = Math.round(st.price);   // never overwrite what the seller is typing
        dealVal.textContent = st.dealPct > 0 ? '−' + F.pct(st.dealPct, 0) : 'yok';
        couponVal.textContent = st.couponTL > 0 ? F.tl(st.couponTL) : 'yok';
        adsVal.textContent = st.extraAdsTL > 0 ? '+' + F.tl(st.extraAdsTL) : '₺0';
        // markers
        root.DOM.clear(markerBox);
        var mk = [{ id: 'be', value: r.breakEven, label: 'Başa baş', valueText: r.breakEven ? F.tl(Math.ceil(r.breakEven)) : '—', kind: 'grey' }];
        if (r.priceToWinList !== null) mk.push({ id: 'ptw', value: r.priceToWinList, label: 'Kutuyu kazanma', valueText: F.price(r.priceToWinList), kind: 'accent' });
        if (r.maxDealListPrice !== null) mk.push({ id: 'deal', value: r.maxDealListPrice, label: 'Maks. deal', valueText: F.price(r.maxDealListPrice), kind: 'dashed' });
        var tp = E.targetPrice(s, { dealPct: r.deal.eligible ? st.dealPct : 0, couponTL: st.couponTL || 0 }, P, T);
        if (tp !== null) mk.push({ id: 'target', value: tp, label: 'Hedef %' + F.num(T * 100, 0), valueText: F.tl(Math.ceil(tp)), kind: 'grey' });
        var sm = root.CHART.sliderMarkers(lo, hi, mk);
        markerBox.appendChild(sm.ticks); markerBox.appendChild(sm.marks);
        if (sm.outside.length) markerBox.appendChild(h('div.faint.small', { style: 'margin-top:4px' }, sm.outside.map(function (x) { return x.label + ' ' + x.valueText + ' aralık dışında'; }).join(' · ')));
        // deal state
        root.DOM.clear(dealState);
        if (!(st.dealPct > 0)) dealState.appendChild(h('span', null, 'Deal yok. Maks. deal fiyatı ' + F.price(r.deal.maxDealPrice) + ' (en az −' + F.pct(r.deal.neededPct, 1) + ')'));
        else dealState.appendChild(h('span', null, 'Deal fiyatı ' + F.price(r.deal.dealPrice) + ' · maks. ' + F.price(r.deal.maxDealPrice)));
        // ads state
        root.DOM.clear(adsState);
        adsState.appendChild(h('span', null, st.extraAdsTL > 0 ? '+' + F.num(r.extraClicksMonth, 0) + ' tıklama, +' + F.num(r.extraUnitsMonth, 1) + ' adet / ay' : 'Mevcut reklam aynı kalır (adet başına ' + F.tl(m.adsPerUnit) + ')'));
        // big numbers
        bigProfit.textContent = F.tl(r.monthlyProfit);
        root.DOM.clear(bigProfitD); bigProfitD.appendChild(Math.abs(r.deltaProfit) < 0.5 ? h('span.delta', null, baseTxt) : delta(r.deltaProfit, F.tlSigned(r.deltaProfit) + vsTxt));
        bigUnits.textContent = F.num(r.unitsWeek, 1);
        root.DOM.clear(bigUnitsD); bigUnitsD.appendChild(Math.abs(r.deltaUnitsWeek) < 0.05 ? h('span.delta', null, baseTxt) : delta(r.deltaUnitsWeek, (r.deltaUnitsWeek >= 0 ? '+' : '−') + F.num(Math.abs(r.deltaUnitsWeek), 1) + vsTxt));
        // buy box
        var bb = r.buyBox;
        bbDot.className = 'dot ' + (bb.win ? 'pos' : 'neg');
        root.DOM.clear(bbRow);
        if (bb.status === 'NO_COMPETING_OFFER') bbRow.appendChild(document.createTextNode('Kazanır'));
        else if (bb.status !== 'VALID_FOEP') { bbDot.className = 'dot'; bbRow.appendChild(document.createTextNode('Teklif kutuya uygun değil (' + bb.status + ')')); if (down) bbRow.appendChild(h('small', null, 'düzeltilince yeniden hesaplanır')); }
        else if (bb.win) bbRow.append('Kazanır', h('small', null, 'kazanma fiyatı ' + F.price(bb.priceToWin) + ', ' + F.price(-bb.gapTL) + ' payın var'));
        else bbRow.append('Kaybeder', h('small', null, 'kazanmak için ' + F.price(bb.gapTL) + ' düşür'));
        bbRow.setAttribute('data-win', bb.win ? '1' : '0');
        // deal
        var d = r.deal;
        root.DOM.clear(dlRow);
        if (!d.active) { dlDot.className = 'dot'; dlRow.appendChild(document.createTextNode('Deal yok')); dlRow.setAttribute('data-eligible', ''); }
        else if (d.eligible) { dlDot.className = 'dot pos'; dlRow.append('Uygun', h('small', null, 'rozet görünür')); dlRow.setAttribute('data-eligible', '1'); }
        else { dlDot.className = 'dot neg'; dlRow.append('Uygun değil', h('small', null, 'gereken deal fiyatı ' + F.price(d.neededPrice) + ' (−' + F.pct(d.neededPct, 1) + ')')); dlRow.setAttribute('data-eligible', '0'); }
        // warning
        root.DOM.clear(warn);
        if (st.extraAdsTL > 0 && !bb.win) warn.appendChild(h('div.warnline', null, h('span.dot.warn', { style: 'margin-top:5px' }), h('span', null, 'Kutu sende değil: ek reklam rakibin teklifine trafik taşır (ADS-01). Ek reklamdan adet sayılmadı.')));
        else if (d.active && !d.eligible) warn.appendChild(h('div.warnline', null, h('span.dot.warn', { style: 'margin-top:5px' }), h('span', null, 'Deal bu fiyatta bastırılır: müşteri liste fiyatını görür, rozet çıkmaz.')));
        else if (m.margin < 0) warn.appendChild(h('div.warnline', null, h('span.dot.warn', { style: 'margin-top:5px' }), h('span', null, 'Bu fiyatta her satış zarar: başa baş ' + F.tl(Math.ceil(r.breakEven)) + '.')));
        // per unit
        root.DOM.clear(unitBody);
        unitBody.appendChild(row('Müşteri fiyatı', F.tl(m.customerPrice, 2), m.dealPct ? h('span.faint.small', null, ' deal −' + F.pct(m.dealPct, 0)) : null));
        unitBody.appendChild(row('KDV', F.tl(-m.kdv, 2)));
        unitBody.appendChild(row('Amazon komisyonu', F.tl(-m.commission, 2), h('span.faint.small', null, ' ' + F.pct(m.commissionRate))));
        unitBody.appendChild(row(m.fulfilLabel, F.tl(-m.fulfil, 2), s.channel !== 'FBA' ? h('span.chip.manual', { style: 'margin-left:6px' }, 'girdi') : null));
        unitBody.appendChild(row('Ürün maliyeti', F.tl(-m.cogs, 2), h('span.chip.manual', { style: 'margin-left:6px' }, m.cogsSource)));
        unitBody.appendChild(row('Reklam / adet', F.tl(-m.adsPerUnit, 2)));
        if (m.coupon) unitBody.appendChild(row('Kupon (beklenen)', F.tl(-m.coupon, 2)));
        unitBody.appendChild(row('İade karşılığı', F.tl(-m.returnProvision, 2), h('span.faint.small', null, ' iade ' + F.pct(m.returnRate))));
        unitBody.appendChild(row('Stopaj', F.tl(-m.stopaj, 2), h('span.faint.small', null, ' ' + F.pct(model.inputs.stopajRate, 1))));
        unitBody.appendChild(row('Faturalardaki KDV (geri)', F.tl(m.kdvBack, 2)));
        unitBody.appendChild(row('Net birim marj', F.tl(m.margin, 2), h('span.faint.small', { style: 'font-weight:400' }, ' ' + F.pct(m.marginPct)), true));
        root.DOM.clear(chainBox);
        chainBox.appendChild(h('div.faint.small', { style: 'margin-bottom:2px' }, 'Zincir'));
        chainBox.appendChild(root.DOM.chain(r.chain));
      }
      priceRange.addEventListener('input', function () { st.price = +priceRange.value; update(); });
      // typing: recompute only for in-range values and leave the field alone; commit (clamp) on change / blur
      priceNum.addEventListener('input', function () { var v = +priceNum.value; if (priceNum.value !== '' && v >= lo && v <= hi) { st.price = v; update(); } });
      function commitPrice() { var v = +priceNum.value; if (priceNum.value !== '' && v > 0) st.price = Math.min(hi, Math.max(lo, v)); priceNum.value = Math.round(st.price); update(); }
      priceNum.addEventListener('change', commitPrice);
      priceNum.addEventListener('blur', commitPrice);
      dealRange.addEventListener('input', function () { st.dealPct = +dealRange.value / 100; update(); });
      couponRange.addEventListener('input', function () { st.couponTL = +couponRange.value; update(); });
      adsRange.addEventListener('input', function () { st.extraAdsTL = +adsRange.value; update(); });
      targetBtn.addEventListener('click', function () {
        var tp = E.targetPrice(s, { dealPct: E.dealAt(s, st.price, st.dealPct, P).eligible ? st.dealPct : 0, couponTL: st.couponTL || 0 }, P, T);
        root.DOM.clear(targetMsg);
        if (tp === null) { targetMsg.appendChild(h('span', null, 'Bu maliyetlerle %' + F.num(T * 100, 0) + ' hedefe hiçbir fiyatta ulaşılamıyor. Maliyeti düşürmen gerek.')); return; }
        var p = Math.ceil(tp), below = p < s.price;
        if (p > hi || p < lo) { targetMsg.appendChild(h('span', null, 'Hedef fiyat ' + F.tl(p) + ', aralığın dışında (' + F.tl(lo) + '–' + F.tl(hi) + ').')); return; }
        st.price = p; update();
        var r = E.simulate(s, st, model);
        targetMsg.appendChild(h('span', null, (below ? 'Bu ürün hedefin üstünde; hedefi koruyan en düşük fiyat ' : 'Hedef fiyat ') + F.tl(p) + ': net kâr ' + F.pct(r.margin.marginPct) + '. ' +
          (r.buyBox.status === 'VALID_FOEP' && !r.buyBox.win ? 'Bu fiyatta kutu rakibe geçer (kazanma fiyatı ' + F.price(r.priceToWin) + '); maliyeti düşürmek daha iyi olabilir.' : 'Kutu bu fiyatta sende kalır.')), ' ', qm('MRJ-05'));
      });
      resetBtn.addEventListener('click', function () { root.DOM.clear(targetMsg);
        st = Object.assign({}, cur);
        dealRange.value = Math.round(st.dealPct * 100); couponRange.value = Math.round(st.couponTL); adsRange.value = 0; update();
      });
      update();
    }
    draw();
  }
  root.PAGES = root.PAGES || {};
  root.PAGES.simulator = { render: render };
})(typeof self !== 'undefined' ? self : this);
