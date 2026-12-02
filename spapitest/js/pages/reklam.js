/* Reklam — Ads API joined with buy box, stock, Prime and listing data: waste rules, efficient bucket, budget shift, per-ASIN chain. */
(function (root) {
  var h = root.DOM.h, qm = root.DOM.qm, U = root.UI;
  function render(el, ctx) {
    var F = ctx.F, E = ctx.E, P = ctx.P, model = ctx.model, M = P.MONTH, A = E.adsModule(model);
    U.pageHead(el, { title: 'Reklam', what: 'Reklam gösterim satın alır; tıklamayı satışa buy box, stok, Prime rozeti ve sayfa çevirir. Kutu rakipteyse, stok bitiyorsa veya listing bastırılmışsa harcanan para boşa gider.',
      range: F.monthName(P.MONTH) + ' · son tam ay', ruleId: 'PNL-07', right: h('span.chip.ads', null, 'Ads API · ayrı yetki') });
    el.appendChild(U.kpis([
      { k: 'Sponsored Products', v: F.tl(A.spend), s: A.advertised + ' ürün · ' + F.monthOnly(M), rule: 'PNL-07' },
      { k: 'Reklam satışı', v: F.tl(A.sales), s: '7 günlük atıf', rule: 'ADS-08' },
      { k: 'ROAS', v: F.num(A.roas, 2).replace('.', ','), s: 'satış / harcama', rule: 'ADS-08' },
      { k: 'Reklam / ciro', v: F.pct(A.adsShare), s: 'toplam ciro ' + F.tlShort(A.gms), rule: 'ADS-08' },
      { k: 'Boşa giden', v: F.tl(A.wasted), s: F.pct(A.spend ? A.wasted / A.spend : 0) + ' harcama', rule: 'ADS-01', tone: A.wasted > 0 ? 'neg' : null, id: 'ads-wasted' },
      { k: 'Kaydırma fırsatı', v: F.tl(A.shiftSales), s: 'ek reklam satışı, ≈ ' + F.num(A.shiftUnits, 0) + ' adet', rule: 'ADS-07', tone: 'pos' }
    ]));
    // budget shift
    var s0 = U.section('Bütçeyi nereye kaydırmalısın?', 'boşa giden bütçe verimli ürünlere', qm('ADS-07'));
    s0.appendChild(h('div.card', null, root.DOM.chain(['Boşa giden ' + F.tl(A.wasted) + ' (kutu rakipte, stok bitiyor, Prime yok, listing bastırılmış, sayfa satmıyor)',
      'verimli kovada ' + A.effCount + ' ürün: kutu sende, Prime, stok ' + P.COVER_AMBER_LOW + '+ gün, dönüşüm medyanın üstünde',
      'bu kovanın ROAS’ı ' + F.num(A.effRoas, 1),
      'aynı bütçe tahmini ' + F.tl(A.shiftSales) + ' satış, ≈ ' + F.num(A.shiftUnits, 0) + ' adet']),
      h('p.note', null, 'Tahmin, verimli kovanın ' + F.monthOnly(M) + ' ROAS’ının ek bütçede aynı kaldığını varsayar. Ek bütçeyi tek tek ürünlerde denemek için ', h('a', { href: '#/simulator' }, 'simülatördeki ek reklam bütçesi'), ' kontrolünü kullan.')));
    el.appendChild(s0);
    // Sponsored Brands — brand owners only (Brand Registry)
    var SB = E.sbModule(model), ps = root.PERSONAS ? root.PERSONAS.load(root.ONBOARDING.storage()) : null;
    var brandOwner = !ps || ps.skipped || !ps.answers || ps.answers.brand !== 'reseller';
    if (SB && brandOwner) {
      var sSb = U.section('Sponsored Brands', SB.brand + ' markası · kampanya düzeyinde', h('span', null, h('span.chip.ads', null, 'Ads API · ayrı yetki'), ' ', qm('ADS-09')));
      sSb.appendChild(h('div', { id: 'ads-sb' }, U.kpis([
        { k: 'SB harcaması', v: F.tl(SB.cost), s: SB.rows.length + ' kampanya', rule: 'ADS-09' },
        { k: 'SB satışı', v: F.tl(SB.sales), s: 'ROAS ' + F.num(SB.roas, 1), rule: 'ADS-09' },
        { k: 'Markaya yeni müşteri', v: F.tl(SB.ntbSales), s: 'satışın ' + F.pct(SB.sales ? SB.ntbSales / SB.sales : 0, 0) + '’i ilk kez ' + SB.brand + ' aldı', rule: 'ADS-09' }
      ]), h('div.card', { style: 'margin-top:16px' }, U.table([
        { key: 'n', label: 'Kampanya', cell: function (r) { return h('div', null, h('div', { style: 'font-weight:500' }, r.name), h('div.faint.small', null, 'arama başı görünürlük ' + F.pct(r.tos, 0))); } },
        { key: 'i', label: 'Gösterim', right: true, cell: function (r) { return F.num(r.impressions); } },
        { key: 'c', label: 'Tıklama', right: true, cell: function (r) { return h('span', null, F.num(r.clicks), h('div.faint.small', null, 'CTR ' + F.pct(r.ctr, 2))); } },
        { key: 'cost', label: 'Harcama', right: true, cell: function (r) { return F.tl(r.cost); } },
        { key: 's', label: 'Satış', right: true, cell: function (r) { return h('span', null, F.tl(r.sales), h('div.faint.small', null, F.num(r.purchases) + ' sipariş')); } },
        { key: 'r', label: 'ROAS', right: true, cell: function (r) { return h('span', { class: r.low ? 'neg-text' : '', style: 'font-weight:600' }, F.num(r.roas, 1)); } },
        { key: 'nb', label: 'Markaya yeni', right: true, cell: function (r) { return F.pct(r.ntb, 0); } },
        { key: 'b', label: 'Marka araması', right: true, cell: function (r) { return F.num(r.brandedSearches); } }
      ], SB.rows), h('p.note', null, 'Sponsored Brands yalnızca Brand Registry’deki marka sahibine açık: arama sonucunun üstünde logo ve ürünlerle çıkar, ilk kez alan müşteri getirir. Rapor kampanya düzeyindedir, ürün kırılımı yoktur; bu yüzden boşa giden hesabına girmez. Karşılaştırma: verimli SP ürünlerinde ROAS ' + F.num(SB.spEffRoas, 1) + '.'))));
      el.appendChild(sSb);
    }
    // rule summary
    var s1 = U.section('Boşa giden reklam, kurala göre', 'bir ürün öncelik sırasıyla tek kurala atanır', qm('ADS-07'));
    var groups = A.groups;
    s1.appendChild(h('div.card', null, U.table([
      { key: 'r', label: 'Durum', cell: function (g) { return h('div', null, h('div', { style: 'font-weight:600' }, g.text.name), h('a.faint.small', { href: '#/kurallar#' + g.rule }, g.rule)); } },
      { key: 'w', label: 'Neden', cell: function (g) { return h('span.muted', null, g.text.why); } },
      { key: 'a', label: 'Aksiyon', cell: function (g) { return g.text.act; } },
      { key: 'n', label: 'Ürün', right: true, cell: function (g) { return F.num(g.rows.length); } },
      { key: 's', label: 'Harcama', right: true, cell: function (g) { return F.tl(g.spend); } },
      { key: 'x', label: 'Boşa', right: true, cell: function (g) {
        if (g.rule === 'ADS-07') return h('span.pos-text', null, 'verimli');
        if (g.rule === 'ADS-05') return h('span', null, F.tl(0), h('div.faint.small', null, F.num(g.missedClicks, 0) + ' kaçan tıklama'));
        return h('span', { style: 'font-weight:600' }, F.tl(g.wasted)); } }
    ], groups), h('p.note', null, 'Çok gösterim az tıklama (ADS-05) para yakmaz, çünkü tıklama başına ödenir; kaybı kaçan tıklamadır.')));
    el.appendChild(s1);
    // waste rows
    var waste = A.chain.filter(function (r) { return r.rule && r.rule !== 'ADS-07'; });
    var s2 = U.section('Düzeltilecek ürünler', waste.length + ' ürün');
    var cols = [
      { key: 'sku', label: 'Ürün', sort: function (r) { return r.sku; }, cell: function (r) { return U.skuCell(r.s, { sim: r.rule === 'ADS-01' }); } },
      { key: 'rule', label: 'Kural', sort: function (r) { return P.ADS_PRIORITY.indexOf(r.rule); }, cell: function (r) { return h('div', null, h('div', null, E.ADS_TEXT[r.rule].name), h('a.faint.small', { href: '#/kurallar#' + r.rule }, r.rule)); } },
      { key: 'act', label: 'Aksiyon', cell: function (r) { return h('span.muted', null, E.ADS_TEXT[r.rule].act); } },
      { key: 'bb', label: 'Kutu', right: true, sort: function (r) { return r.bb; }, cell: function (r) { return h('span', { class: r.bb < P.BB_LOST_THRESHOLD ? 'neg-text' : '' }, F.pct(r.bb, 0)); } },
      { key: 'c', label: 'Stok günü', right: true, sort: function (r) { return r.cover === null ? 1e9 : r.cover; }, cell: function (r) { return U.bandChip(E.coverBand(r.cover, P), r.cover, F); } },
      { key: 'ctr', label: 'CTR', right: true, sort: function (r) { return r.ctr; }, cell: function (r) { return F.pct(r.ctr, 2); } },
      { key: 'acvr', label: 'Reklam dönüşümü', right: true, sort: function (r) { return r.adsCvr; }, cell: function (r) { return F.pct(r.adsCvr, 1); } },
      { key: 'cost', label: 'Harcama', right: true, sort: function (r) { return r.cost; }, cell: function (r) { return F.tl(r.cost); } },
      { key: 'w', label: 'Boşa', right: true, sort: function (r) { return r.wasted; }, cell: function (r) { return h('span', { style: 'font-weight:600' }, F.tl(r.wasted)); } },
      { key: 'sh', label: 'Kaydırırsan', right: true, sort: function (r) { return r.rule === 'ADS-05' ? -1 : r.shiftSales; }, cell: function (r) {
        if (r.rule === 'ADS-05' || !(r.wasted > 0)) return h('span.faint', null, '—');
        return h('span', { class: 'pos-text', title: 'Boşa giden bütçe verimli ürünlere kaydırılırsa (ROAS ' + F.num(A.effRoas, 1) + ')' }, '+' + F.tl(r.shiftSales),
          h('div.faint.small', null, '≈ ' + F.num(r.shiftUnits, 0) + ' adet')); } }
    ];
    s2.appendChild(h('div.card', { id: 'ads-waste' }, waste.length ? U.table(cols, waste, { sortKey: 'w' }) : U.empty('Boşa giden reklam bulunmadı.', '')));
    el.appendChild(s2);
    // chain
    var s3 = U.section('Reklam zinciri, ürün bazında', 'gösterim → tıklama → oturum → adet → ROAS', qm('ADS-08'));
    var cols3 = [
      { key: 'sku', label: 'Ürün', sort: function (r) { return r.sku; }, cell: function (r) { return U.skuCell(r.s); } },
      { key: 'i', label: 'Gösterim', right: true, sort: function (r) { return r.impressions; }, cell: function (r) { return F.num(r.impressions); } },
      { key: 'c', label: 'Tıklama', right: true, sort: function (r) { return r.clicks; }, cell: function (r) { return h('span', null, F.num(r.clicks), h('div.faint.small', null, 'CTR ' + F.pct(r.ctr, 2))); } },
      { key: 's', label: 'Oturum (tümü)', right: true, sort: function (r) { return r.sessions; }, cell: function (r) { return F.num(r.sessions); } },
      { key: 'u', label: 'Adet (tümü)', right: true, sort: function (r) { return r.units; }, cell: function (r) { return h('span', null, F.num(r.units), h('div.faint.small', null, 'sayfa ' + F.pct(r.cvr, 1))); } },
      { key: 'au', label: 'Reklamdan adet', right: true, sort: function (r) { return r.adsUnits; }, cell: function (r) { return h('span', null, F.num(r.adsUnits), h('div.faint.small', null, F.pct(r.adsCvr, 1))); } },
      { key: 'cost', label: 'Harcama', right: true, sort: function (r) { return r.cost; }, cell: function (r) { return F.tl(r.cost); } },
      { key: 'roas', label: 'ROAS', right: true, sort: function (r) { return r.roas; }, cell: function (r) { return F.num(r.roas, 1); } },
      { key: 'rule', label: 'Durum', sort: function (r) { return r.rule || 'z'; }, cell: function (r) { return r.rule === 'ADS-07' ? U.statusChip('verimli', 'pos') : (r.rule ? U.statusChip(r.rule, r.rule === 'ADS-05' ? 'warn' : 'neg') : h('span.faint', null, '—')); } }
    ];
    s3.appendChild(h('div.card', null, U.limitedTable(cols3, A.chain, 25, { sortKey: 'cost' }),
      h('p.note', null, 'Gösterim, tıklama ve reklamdan adet Ads API’den; oturum ve toplam adet SP-API Sales & Traffic’ten gelir, ASIN üzerinden birleştirilir. Hesap medyanı: CTR ' + F.pct(A.medianCtr, 2) + ', reklam dönüşümü ' + F.pct(A.medianCvr, 1) + '.')));
    el.appendChild(s3);
  }
  root.PAGES = root.PAGES || {};
  root.PAGES.reklam = { render: render };
})(typeof self !== 'undefined' ? self : this);
