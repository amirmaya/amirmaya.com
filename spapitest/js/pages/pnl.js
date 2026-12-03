/* Aylık P&L — plain words first: "₺100'lük satıştan cebine kalan", the month in the same order, products that earn / lose most;
   then the details (settlement, commission by category, full statement, per-product table). Colours only for target status. */
(function (root) {
  var h = root.DOM.h, qm = root.DOM.qm, U = root.UI;
  function signed(F, v) { return Math.abs(v) < 0.5 ? '—' : F.tlSigned(v); }
  function render(el, ctx, route) {
    var F = ctx.F, E = ctx.E, P = ctx.P, model = ctx.model, T0m = P.PREV_MONTH;
    var ez = E.easyPnl(model, P.MONTH), ez0 = E.easyPnl(model, T0m), T = ez.totals;
    var mName = F.monthOnly(P.MONTH), pName = F.monthOnly(T0m), rec = E.settlementRecon(model);
    U.pageHead(el, { title: 'Aylık P&L', what: 'Her ₺100’lük satıştan nereye ne gittiğini ve cebine ne kaldığını gösterir. Her satırdaki “i” ne olduğunu ve rakamın nereden geldiğini söyler.',
      range: F.monthName(P.MONTH) + ' · son tam ay', ruleId: 'PNL-13', right: h('button.btn', { type: 'button', onclick: function () { ctx.openInputs(); } }, 'Maliyetlerim') });
    // ---------- 1. ₺100'lük satış
    var rows = ez.lines, wrap = h('div.ez', { id: 'pnl-100' }), run = 0;
    rows.forEach(function (l) {
      var v = l.per100, left, width, cls = 'bar';
      if (l.kind === 'base') { left = 0; width = 100; run = 100; cls += ' base'; }
      else if (l.kind === 'total') { left = 0; width = Math.max(0, v); cls += ' total'; }
      else if (v < 0) { run += v; left = run; width = -v; }
      else { left = run; width = v; run += v; }
      left = Math.max(0, Math.min(100, left)); width = Math.max(0.3, Math.min(100 - left, width));
      wrap.appendChild(h('div', { class: 'ez-row' + (l.kind === 'total' ? ' total' : ''), 'data-line': l.key },
        h('div.l', null, h('div', null, l.label, l.manual ? h('span.chip.manual', { style: 'margin-left:8px' }, 'senin girdin') : null, l.sub ? h('small', null, l.sub) : null), U.pop(l.pop, l.rule)),
        h('div.track', null, h('div', { class: cls, style: 'left:' + left.toFixed(2) + '%;width:' + width.toFixed(2) + '%' })),
        h('div.v', null, (l.kind || v >= 0 ? '' : '−') + '₺' + F.num(Math.abs(v), 1)),
        h('div.m', null, F.tl(l.value))));
    });
    var hero = h('div.card', null,
      h('div.ez-hero', null, h('div', null, h('div.lbl', null, '₺100’lük satıştan cebine kalan'), h('div.big', { id: 'pnl-per100' }, '₺' + F.num(ez.per100, 1))),
        h('div', null, h('div.lbl', null, mName + '’da cebine kalan'), h('div.big', { id: 'pnl-net', style: 'font-size:32px' }, F.tl(ez.net)),
          h('div.faint.small', null, F.tl(ez.sales) + ' satıştan · ' + pName + ' ' + F.tl(ez0.net) + ' (' + signed(F, ez.net - ez0.net) + ')'))),
      h('div.ez-head', null, h('span', null, ''), h('span', null, ''), h('span', null, '₺100’de'), h('span', null, mName + ' toplam')),
      wrap,
      h('p.note', null, 'Satırların toplamı satışa eşit: ₺100 = cebine kalan + bütün kesintiler. ', qm('PNL-18'), ' Vergi oranları örnektir; kendi durumunu muhasebecinle kontrol et.'));
    var s1 = U.section('Bu ay ne kazandım?', 'satış → kesintiler → cebine kalan');
    s1.appendChild(hero);
    // satıştan net kâra (waterfall, every line a rule) + hesabına yatan — moved here from Özet
    var L = E.pnl(model, P.MONTH).totals, wfRows = [
      { label: 'Ürün satışı', value: L.sales, kind: 'base', ruleId: 'PNL-01' },
      { label: 'İadeler', value: L.refunds, ruleId: 'PNL-02' },
      { label: 'Kupon indirimi', value: L.promo, ruleId: 'PNL-08' },
      { label: 'KDV', value: L.kdv, ruleId: 'PNL-12' },
      { label: 'Amazon komisyonu', value: L.commission, ruleId: 'PNL-03' },
      { label: 'FBA gönderim', value: L.fba, ruleId: 'PNL-04' },
      { label: 'Kendi kargon', value: L.shipping, ruleId: 'PNL-09', tag: h('span.chip.manual', null, 'girdi') },
      { label: 'Depolama + inbound', value: L.storage + L.inbound, ruleId: 'PNL-05' },
      { label: 'Reklam', value: L.ads, ruleId: 'PNL-07', tag: h('span.chip.ads', null, 'Ads API') },
      { label: 'Deal / kupon ücreti', value: L.dealCouponFees, ruleId: 'PNL-08' },
      { label: 'Ürün maliyeti', value: L.cogs, ruleId: 'PNL-10', tag: h('span.chip.manual', null, 'girdi') },
      { label: 'Stopaj', value: L.stopaj, ruleId: 'PNL-17' },
      { label: 'Faturalardaki KDV (geri)', value: L.invoiceKdv, ruleId: 'PNL-16' }
    ];
    if (L.fixed) wfRows.push({ label: 'Sabit giderler', value: L.fixed, ruleId: 'PNL-13', tag: h('span.chip.manual', null, 'girdi') });
    wfRows.push({ label: 'FBA tazminatı', value: L.reimb, ruleId: 'PNL-11' });
    wfRows.push({ label: 'Net kâr', value: L.net, kind: 'total', ruleId: 'PNL-13' });
    var wfCard = h('div.card', null,
      h('div.row', { style: 'margin-bottom:12px' }, h('div.card-title', null, 'Satıştan net kâra', qm('PNL-13')), h('span.faint.small', null, 'yüzdeler ürün satışına göre')),
      root.CHART.waterfall(wfRows, L.sales, function (v) { return F.tl(v); }, function (x) { return F.pct(Math.abs(x)); }));
    var setRows = model.settlement.slice().sort(function (a, b) { return a.deposit < b.deposit ? 1 : -1; });
    var novDep = setRows.filter(function (r) { return r.deposit.slice(0, 7) === P.MONTH; });
    var setCard = h('div.card', null,
      h('div.card-title', null, 'Hesabına yatan', qm('PNL-14')),
      h('div.card-sub', null, 'Amazon’un iki haftada bir yaptığı ödemeler'),
      h('div.kpi', { style: 'margin-top:20px' }, h('div.k', null, mName + '’da yatan'), h('div.v', null, F.tl(novDep.reduce(function (t, r) { return t + r.total; }, 0)))),
      h('table.tbl', { style: 'margin-top:16px' }, h('tbody', null, setRows.map(function (r) {
        return h('tr', null, h('td', null, h('div', null, F.dateShort(r.start) + ' – ' + F.dateShort(r.end)), h('div.faint.small', null, 'yatış ' + F.date(r.deposit))), h('td.r', null, F.tl(r.total)));
      }))),
      h('p.note', { style: 'margin-top:12px' }, F.dateShort('2026-11-26') + ' – 30 Kas dönemi henüz yatmadı. Reklam faturası ödemeden düşülür; yatan tutar kâr değildir (ürün maliyeti ve kargo içinde değil).'),
      h('div', { style: 'margin-top:8px' }, h('span.chip', null, 'Settlement raporu V2')));
    s1.appendChild(h('div.grid', { style: 'grid-template-columns:minmax(0,1fr) 300px;align-items:start;margin-top:16px' }, wfCard, setCard));
    el.appendChild(s1);
    // v5: the Özet v4 block “Nerede para kaybediyorum?” lives here now (PAGES.ozet.leaksCard)
    var sL = U.section('Nerede para kaybediyorum?', null); sL.appendChild(root.PAGES.ozet.leaksCard(ctx)); el.appendChild(sL);
    // ---------- 2. aylık toplamlar, aynı sıra
    var s2 = U.section('Aylık toplamlar', mName + ' ve ' + pName + ', aynı sırayla');
    var by0 = {}; ez0.lines.forEach(function (l) { by0[l.key] = l.value; });
    s2.appendChild(h('div.card', null, U.table([
      { key: 'l', label: '', cell: function (l) { return h('span', { class: 'row-l', style: l.kind ? 'font-weight:600' : '' }, l.label, ' ', U.pop(l.pop, l.rule)); } },
      { key: 'a', label: mName, right: true, cell: function (l) { return h('span', { style: l.kind ? 'font-weight:600' : '' }, F.tl(l.value)); } },
      { key: 'p', label: '₺100’de', right: true, cell: function (l) { return h('span.faint', null, F.num(l.per100, 1)); } },
      { key: 'b', label: pName, right: true, cell: function (l) { return F.tl(by0[l.key] || 0); } },
      { key: 'd', label: 'Fark', right: true, cell: function (l) { return h('span.muted', null, signed(F, l.value - (by0[l.key] || 0))); } }
    ], rows), h('p.note', null, 'Eksi tutarlar satıştan çıkan paradır. “Senin girdin” etiketli satırları Amazon bilmez; Maliyetlerim’den girersin.')));
    el.appendChild(s2);
    // ---------- 3. ürünler
    var tgt = {}; E.targetRows(model).forEach(function (r) { tgt[r.sku] = r.target; });
    var prow = E.pnl(model, P.MONTH).rows;
    var order = route.query.sira === 'kaybettiren' ? 'kaybettiren' : 'kazandiran';
    var s3 = U.section('Ürünler', 'hedef net kâr %' + F.num(model.inputs.targetMargin * 100, 0) + ' · ' + prow.length + ' ürün', qm('MRJ-04'));
    var holder = h('div');
    function drawProducts() {
      root.DOM.clear(holder);
      var list = prow.slice().sort(function (a, b) { return order === 'kazandiran' ? b.net - a.net : a.net - b.net; });
      var cnt = { hedefte: 0, 'yakın': 0, zararda: 0 }; prow.forEach(function (r) { cnt[tgt[r.sku].status]++; });
      holder.appendChild(h('div.row', { style: 'margin-bottom:12px;flex-wrap:wrap' }, U.pills([{ id: 'kazandiran', label: 'En çok kazandıran' }, { id: 'kaybettiren', label: 'En çok kaybettiren' }], order,
        function (id) { order = id; drawProducts(); }), h('span.spacer'),
        h('span.small.muted', null, U.targetChip({ status: 'hedefte' }), ' ' + cnt.hedefte + '  ', U.targetChip({ status: 'yakın' }), ' ' + cnt['yakın'] + '  ', U.targetChip({ status: 'zararda' }), ' ' + cnt.zararda)));
      holder.appendChild(h('div.card', { id: 'pnl-products' }, U.limitedTable([
        { key: 'sku', label: 'Ürün', cell: function (r) { return U.skuCell(model.skus[r.sku], { sim: true }); } },
        { key: 'u', label: 'Adet', right: true, cell: function (r) { return F.num(r.units); } },
        { key: 's', label: 'Satış', right: true, cell: function (r) { return F.tl(r.sales); } },
        { key: 'n', label: 'Cebine kalan', right: true, cell: function (r) { return h('span', { style: 'font-weight:600' }, F.tl(r.net)); } },
        { key: 'p', label: 'Net kâr %', right: true, cell: function (r) { return F.pct(r.netPct); } },
        { key: 't', label: 'Hedef', cell: function (r) { return U.targetChip(tgt[r.sku]); } },
        { key: 'f', label: 'Ne yapmalı', cell: function (r) { var t = tgt[r.sku]; return t.fix ? h('span.fix-line', null, t.fix) : h('span.faint', null, '—'); } }
      ], list, 15), h('p.note', null, 'Cebine kalan = bu ürünün satışı − KDV − komisyon − kargo/FBA − depolama − reklam − ürün maliyeti − stopaj + faturalardaki KDV. Hesap düzeyindeki ücretler (depoya gönderim, deal ücreti, tazminat, sabit gider) ürünlere dağıtılmaz.')));
    }
    drawProducts();
    s3.appendChild(holder); el.appendChild(s3);
    // ---------- 4. ayrıntı
    var s4 = U.section('Hesabına yatan para', 'Amazon ödemeleri ve kâr neden farklı', qm('PNL-14'));
    var setTbl = U.table([
      { key: 'p', label: 'Ödeme dönemi', cell: function (r) { return F.dateShort(r.start) + ' – ' + F.dateShort(r.end); } },
      { key: 'd', label: 'Yatış', cell: function (r) { return F.date(r.deposit); } },
      { key: 's', label: 'Yatan', right: true, cell: function (r) { return F.tl(r.settlement); } },
      { key: 'f', label: 'Amazon hesabı, aynı dönem', right: true, cell: function (r) { return F.tl(r.finances); } },
      { key: 'x', label: 'Fark', right: true, cell: function (r) { return Math.abs(r.diff) < 1 ? h('span.muted', null, 'tutuyor') : F.tlSigned(r.diff); } }
    ], rec.rows);
    var pr = rec.fromPrevRange, op = rec.openRange;
    function dayBefore(d) { return new Date(Date.parse(d) - 86400000).toISOString().slice(0, 10); }
    var bridge = h('div.kv', { id: 'pnl-bridge' },
      h('div.k', null, mName + ' Amazon hesabı (net)'), h('div.v', null, F.tl(rec.amazonNet)),
      h('div.k', null, '+ ' + pName + ' sonu bu ay ödendi (' + F.dateShort(pr[0]) + ' – ' + F.dateShort(dayBefore(pr[1])) + ')'), h('div.v', null, F.tlSigned(rec.fromPrev)),
      h('div.k', null, '− henüz yatmadı (' + F.dateShort(op[0]) + ' – ' + F.dateShort(dayBefore(op[1])) + ')'), h('div.v', null, F.tlSigned(-rec.open)),
      h('div.k.total', null, '= ' + mName + '’da hesabına yatan'), h('div.v.total', null, F.tl(rec.deposited)));
    s4.appendChild(h('div.grid-3', null,
      h('div.card', { style: 'grid-column:span 2' }, h('div.card-head', null, h('div.card-title', null, 'Ödeme dönemleri'), h('span.faint.small', null, 'settlement raporu')), setTbl,
        h('p.note', null, 'Her ödeme, o iki haftanın Amazon hesabıyla kuruşu kuruşuna tutuyor. Fark zamanlamadan gelir: dönem ay sınırını aşar, son günler henüz yatmamıştır.')),
      h('div.card', null, h('div.card-title', { style: 'margin-bottom:12px' }, mName + ' köprüsü'), bridge,
        h('p.note', null, 'Yatan para kâr değildir: KDV, kendi kargon, ürün maliyeti, stopaj ve sabit gider Amazon’un ödeme hesabında yok.'))));
    el.appendChild(s4);
    var cats = E.commissionByCategory(model, P.MONTH), catNames = { AYAKKABI: 'Ayakkabı', GIYIM: 'Giyim', CANTA_AKSESUAR: 'Çanta ve aksesuar' };
    var s5 = U.section('Ayrıntılı tablo', 'muhasebecin için, Finances satırlarıyla', qm('PNL-13'));
    var cur = E.pnl(model, P.MONTH), prev = E.pnl(model, T0m), prevBy = {};
    prev.lines.forEach(function (l) { prevBy[l.key] = l.value; });
    var stmtRows = cur.lines.filter(function (l) { return l.key !== 'net'; }).concat([{ id: 'PNL-13', key: 'net', label: 'Net kâr', value: T.net, total: true }]);
    s5.appendChild(h('div.grid', { style: 'grid-template-columns:minmax(0,1fr) 340px;align-items:start' },
      h('div.card', null, U.table([
        { key: 'l', label: 'Satır', cell: function (l) { return h('span', { style: l.total ? 'font-weight:600' : '' }, l.label, ' ', l.manual ? h('span.chip.manual', null, 'girdi') : null, ' ', qm(l.id)); } },
        { key: 'a', label: mName, right: true, cell: function (l) { return F.tl(l.value); } },
        { key: 'b', label: pName, right: true, cell: function (l) { return F.tl(l.key === 'net' ? prev.totals.net : (prevBy[l.key] || 0)); } }
      ], stmtRows, { sortKey: null }), h('p.note', null, 'Net marj ' + F.pct(T.netMargin) + ' (KDV hariç net satışa göre).')),
      h('div.card', null, h('div.card-title', { style: 'margin-bottom:12px' }, 'Komisyon, kategoriye göre', qm('PNL-15')),
        U.table([
          { key: 'c', label: 'Kategori', cell: function (c) { return h('div', null, h('div', null, catNames[c.category] || c.category), h('div.faint.small', null, F.tl(c.commission) + ' / ' + F.tlShort(c.sales))); } },
          { key: 'e', label: 'Gerçekleşen', right: true, cell: function (c) { return h('span', { style: 'font-weight:600' }, F.pct(c.rate)); } },
          { key: 'k', label: 'Oran', right: true, cell: function (c) { return h('span.faint', null, F.pct(c.cardRate)); } }
        ], cats),
        h('p.note', null, 'Gerçekleşen oran daha düşük, çünkü iadelerde komisyonun bir kısmı geri döner. Oranlar örnektir; canlıda Amazon’un ücret tahmininden gelir.'))));
    el.appendChild(s5);
  }
  root.PAGES = root.PAGES || {};
  root.PAGES.pnl = { render: render };
})(typeof self !== 'undefined' ? self : this);
