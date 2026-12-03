/* Ürün marjı — per-SKU unit margin after commission, FBA/shipping, COGS, ads and returns; flags negative and deal-negative SKUs. */
(function (root) {
  var h = root.DOM.h, qm = root.DOM.qm, U = root.UI;
  function render(el, ctx, route) {
    var F = ctx.F, E = ctx.E, P = ctx.P, model = ctx.model, M = P.MONTH;
    var rows = E.targetRows(model), sold = rows.filter(function (r) { return r.units > 0; });
    var neg = rows.filter(function (r) { return r.neg; }), dneg = rows.filter(function (r) { return r.dealNeg; });
    var defaults = model.list.filter(function (s) { return s.cogsSource === 'varsayılan'; }).length;
    var wSales = sum(sold, function (r) { return r.units * (r.um.customerPrice - r.um.kdv); });
    var wMargin = wSales ? sum(sold, function (r) { return r.units * r.um.margin; }) / wSales : 0;
    U.pageHead(el, { title: 'Ürün marjı', what: 'Her ürün için bir satıştan elinde kalan: fiyattan KDV, Amazon komisyonu, FBA ücreti veya kendi kargon, ürün maliyeti, adet başı reklam, iade karşılığı ve stopaj düşülür. Hedefin altındaki ürüne ne yapman gerektiği yazar.',
      range: F.monthName(P.MONTH) + ' · son tam ay', ruleId: 'MRJ-02',
      next: defaults ? { text: defaults + ' üründe maliyet tahmini; kendininkini gir.', label: 'Maliyetlerim', onClick: function () { ctx.openInputs(); } } : (neg.length ? null : { text: 'Zararda ürün yok; hedefe yakınları iyileştir.', label: 'Hedefe yakın', href: '#/marj?f=yakin' }), right: h('button.btn', { type: 'button', onclick: function () { ctx.openInputs(); } }, 'Maliyetlerim') });
    var T = model.inputs.targetMargin, tc = { hedefte: 0, 'yakın': 0, zararda: 0 };
    rows.forEach(function (r) { tc[r.target.status]++; });
    var tNum = h('input', { type: 'number', id: 'marj-target', min: 0, max: 90, step: 1, value: Math.round(T * 100), 'aria-label': 'Hedef net kâr %' });
    var tRange = h('input', { type: 'range', min: 0, max: 50, step: 1, value: Math.round(T * 100), 'aria-label': 'Hedef net kâr %' });
    function saveT(v) { var next = root.INPUTS.clone(ctx.inputs); root.INPUTS.setRate(next, 'targetMargin', v / 100, 0.9); ctx.saveInputs(next); }
    tRange.addEventListener('input', function () { tNum.value = tRange.value; });
    tRange.addEventListener('change', function () { saveT(+tRange.value); });
    tNum.addEventListener('change', function () { if (tNum.value !== '') saveT(+tNum.value); });
    el.appendChild(h('div.card.target-card', { id: 'marj-target-card' },
      h('div.row', { style: 'flex-wrap:wrap;gap:16px' }, h('div', null, h('div.in-sentence', null, 'Her üründen en az %', tNum, ' net kâr istiyorum.'),
        null), qm('MRJ-04'),
        h('span.spacer'), h('div.slider', { style: 'width:260px' }, tRange)),
      h('div.row', { style: 'margin-top:14px;gap:24px;flex-wrap:wrap' },
        h('span', null, U.targetChip({ status: 'hedefte' }), h('b', { style: 'margin-left:8px' }, String(tc.hedefte)), h('span.muted', null, ' hedefte')),
        h('span', null, U.targetChip({ status: 'yakın' }), h('b', { style: 'margin-left:8px' }, String(tc['yakın'])), h('span.muted', null, ' hedefe yakın')),
        h('span', null, U.targetChip({ status: 'zararda' }), h('b', { style: 'margin-left:8px' }, String(tc.zararda)), h('span.muted', null, ' zararda')))));
    el.appendChild(h('div', { style: 'height:16px' }));
    el.appendChild(U.kpis([
      { k: 'Zararına satılan ürün', v: String(neg.length), s: F.tl(sum(neg, function (r) { return -r.monthly; })) + ' / ay', rule: 'MRJ-02', tone: neg.length ? 'neg' : null },
      { k: 'Deal fiyatında zarara dönen', v: String(dneg.length), rule: 'MRJ-03', tone: dneg.length ? 'warn' : null },
      { k: 'Ortalama birim marj', v: F.pct(wMargin), rule: 'MRJ-01' },
      { k: 'Varsayılan maliyetli ürün', v: String(defaults), s: h('button.btn.link', { type: 'button', onclick: function () { ctx.openInputs(); } }, 'maliyet gir') }
    ]));
    var f = ['neg', 'deal', 'yakin', 'hedefte'].indexOf(route.query.f) >= 0 ? route.query.f : 'all';
    var selected = (neg[0] || dneg[0] || sold[0]).sku;
    var detail = h('div'), listHolder = h('div');
    function drawDetail() {
      root.DOM.clear(detail);
      var r = rows.filter(function (x) { return x.sku === selected; })[0], u = r.um, s = r.s;
      var wf = [
        { label: 'Müşteri fiyatı', value: u.customerPrice, kind: 'base' },
        { label: 'KDV', value: -u.kdv, ruleId: 'PNL-12' },
        { label: 'Amazon komisyonu (' + F.pct(u.commissionRate) + ')', value: -u.commission, ruleId: 'PNL-03' },
        { label: u.fulfilLabel, value: -u.fulfil, ruleId: s.channel === 'FBA' ? 'PNL-04' : 'PNL-09', tag: s.channel !== 'FBA' ? h('span.chip.manual', null, 'girdi') : null },
        { label: 'Ürün maliyeti', value: -u.cogs, ruleId: 'PNL-10', tag: h('span.chip.manual', null, u.cogsSource) },
        { label: 'Reklam / adet', value: -u.adsPerUnit, ruleId: 'PNL-07' }
      ];
      wf.push({ label: 'Stopaj', value: -u.stopaj, ruleId: 'PNL-17' });
      wf.push({ label: 'Faturalardaki KDV (geri)', value: u.kdvBack, ruleId: 'PNL-16' });
      if (u.coupon) wf.push({ label: 'Kupon (beklenen)', value: -u.coupon, ruleId: 'SIM-02' });
      wf.push({ label: 'İade karşılığı (iade ' + F.pct(u.returnRate) + ')', value: -u.returnProvision, ruleId: 'MRJ-01' });
      wf.push({ label: 'Net birim marj', value: u.margin, kind: 'total', ruleId: 'MRJ-01' });
      var chain = ['Fiyat ' + F.tl(s.price), 'komisyon ' + F.tl(u.commission) + ' + ' + (s.channel === 'FBA' ? 'FBA ' : 'kargo ') + F.tl(u.fulfil) + ' + maliyet ' + F.tl(u.cogs),
        'birim marj ' + F.tl(u.margin) + ' (' + F.pct(u.marginPct) + ')', F.monthOnly(M) + '’da ' + F.num(r.units) + ' adet → ' + F.tl(r.monthly)];
      if (r.breakEven) chain.push('başa baş fiyat ' + F.tl(Math.ceil(r.breakEven)));
      var tg = r.target;
      detail.appendChild(h('div.card', { id: 'marj-detail' },
        h('div.card-head', null, h('div', null, h('div.card-title', null, s.title), h('div.faint.small', null, s.sku + ' · ' + s.channel + (r.deal ? ' · deal ' + F.tl(r.deal.price) : ''))),
          h('span.spacer'), U.targetChip(tg),
          h('a.btn', { href: '#/simulator?sku=' + encodeURIComponent(s.sku) }, 'Simülatörde dene')),
        root.CHART.waterfall(wf, u.customerPrice, function (v) { return F.tl(v, 2); }, function (x) { return F.pct(Math.abs(x)); }),
        r.deal ? h('p.note', null, 'Deal fiyatında (' + F.tl(r.deal.price) + ', ' + r.deal.title + ') birim marj ' + F.tl(r.deal.margin, 2) + ' (' + F.pct(r.deal.marginPct) + ').', ' ', qm('MRJ-03')) : null,
        h('div', { style: 'margin-top:12px' }, root.DOM.chain(chain)),
        tg.fix ? h('div.info', { style: 'margin:12px 0 0' }, h('span', { class: 'dot ' + U.STATUS[tg.status][1] }), h('span', { id: 'marj-fix' }, tg.fix), qm(tg.fixKind === 'cost' ? 'MRJ-06' : 'MRJ-05')) : null));
    }
    function drawList() {
      root.DOM.clear(listHolder);
      var list = f === 'neg' ? neg : (f === 'deal' ? dneg : (f === 'yakin' ? rows.filter(function (r) { return r.target.status === 'yakın'; }) : (f === 'hedefte' ? rows.filter(function (r) { return r.target.status === 'hedefte'; }) : rows)));
      listHolder.appendChild(U.pills([{ id: 'all', label: 'Tümü', count: rows.length }, { id: 'neg', label: 'Zararda', count: neg.length }, { id: 'yakin', label: 'Hedefe yakın', count: tc['yakın'] },
        { id: 'hedefte', label: 'Hedefte', count: tc.hedefte }, { id: 'deal', label: 'Deal fiyatında zarar', count: dneg.length }], f,
        function (id) { f = id; drawList(); }));
      var cols = [
        { key: 'sku', label: 'Ürün', sort: function (r) { return r.sku; }, cell: function (r) {
          return h('div.sku-cell', null, h('button.btn.link', { type: 'button', onclick: function () { selected = r.sku; drawDetail(); detail.scrollIntoView({ block: 'start' }); } }, E.shortTitle(r.s)),
            h('div.faint.small', null, r.sku)); } },
        { key: 'price', label: 'Fiyat', right: true, sort: function (r) { return r.um.customerPrice; }, cell: function (r) { return h('span', { title: 'başa baş ' + (r.breakEven ? F.tl(Math.ceil(r.breakEven)) : '—') }, F.tl(r.um.customerPrice)); } },
        { key: 'm', label: 'Birim marj', right: true, sort: function (r) { return r.um.margin; }, cell: function (r) {
          return h('span', { class: r.um.margin < 0 ? 'neg-text' : '', style: 'font-weight:600' }, F.tl(r.um.margin), h('div.faint.small', { style: 'font-weight:400' }, F.pct(r.um.marginPct))); } },
        { key: 'mo', label: 'Aylık', right: true, sort: function (r) { return r.monthly; }, cell: function (r) { return h('span', null, F.tl(r.monthly), h('div.faint.small', { title: r.deal ? 'deal’de ' + F.tl(r.deal.margin) + '/adet' : null }, F.num(r.units) + ' adet')); } },
        { key: 'tg', label: 'Hedef', sort: function (r) { return { zararda: 0, 'yakın': 1, hedefte: 2 }[r.target.status]; }, cell: function (r) {
          return h('div', { style: 'min-width:190px;max-width:240px' }, U.targetChip(r.target), r.target.fix ? h('div.fix-line', { style: 'margin-top:4px', title: r.target.fix }, U.shortFix(r.target.fix)) : null); } }
      ];
      listHolder.appendChild(h('div.card', { id: 'marj-list' }, list.length ? U.limitedTable(cols, list, 30, { sortKey: 'm', sortDir: 1 })
        : root.SIMPLE.emptyCta('Bu filtrede ürün yok.', 'Tümünü göster', null, function () { f = 'all'; drawList(); }),
        h('p.note', null, 'Tutarlar KDV dahil müşteri fiyatından adet başınadır. Hedefin altındaki üründe: fiyatı artırınca kutu rakibe geçmiyorsa “fiyat ₺X olmalı”, geçiyorsa “maliyet ₺Y’ye düşmeli” yazar. Reklam/adet = ürünün ' + F.monthOnly(M) + ' reklamı / ' + F.monthOnly(M) + ' adedi. Satırdaki ürün adına tıklarsan dökümü yukarıda açılır.')));
    }
    var s1 = U.section('Seçili ürün', null, qm('MRJ-01'));
    s1.appendChild(detail); el.appendChild(s1);
    var s2 = U.section('Tüm ürünler', rows.length + ' ürün');
    s2.appendChild(listHolder); el.appendChild(s2);
    drawDetail(); drawList();
  }
  function sum(a, f) { var t = 0; a.forEach(function (x) { t += f(x); }); return t; }
  root.PAGES = root.PAGES || {};
  root.PAGES.marj = { render: render };
})(typeof self !== 'undefined' ? self : this);
