/* Listeleme hataları — per-product issues (ürün tipi, özellik, görsel, başlık, çift listing) with severity, one-line fix and where it costs money;
   duplicate pairs; KPIs hatalı ürün / komisyon kaybı / görünürlük kaybı; CSV. HAT-01…06. */
(function (root) {
  var h = root.DOM.h, qm = root.DOM.qm, U = root.UI;
  var SEV = { ERROR: ['hata', 'neg'], WARNING: ['uyarı', 'warn'], INFO: ['bilgi', ''] };
  var KIND = { category: 'Ürün tipi', attribute: 'Özellik', image: 'Görsel', title: 'Başlık', duplicate: 'Çift listing' };
  var KIND_RULE = { category: 'HAT-02', attribute: 'HAT-03', image: 'HAT-04', title: 'HAT-04', duplicate: 'HAT-05' };
  function render(el, ctx) {
    var F = ctx.F, E = ctx.E, P = ctx.P, model = ctx.model, L = E.listingErrorsModule(model);
    U.pageHead(el, { title: 'Listeleme hataları', what: 'Yanlış ürün tipi her satışta fazla komisyon öder; eksik zorunlu özellik ürünü filtrelerden düşürür; görsel ve başlık kuralı listingi bastırır; aynı barkodla iki listing yorumları böler.',
      range: F.date(P.TODAY) + ' · anlık listing · ₺ ' + F.monthOnly(P.MONTH) + ' satışıyla', ruleId: 'HAT-01',
      right: h('button.btn.primary', { type: 'button', id: 'hat-csv', onclick: function () { U.download('korayspor-listeleme-hatalari.csv', E.listingErrorsCsv(L)); } }, 'Hata listesini indir (CSV)') });
    el.appendChild(U.kpis([
      { k: 'Hatalı ürün', v: L.errorCount + ' ürün', s: Object.keys(L.byKind).map(function (k) { return KIND[k] + ' ' + L.byKind[k]; }).join(' · ') || 'sorun yok', rule: 'HAT-01', tone: L.errorCount ? 'neg' : 'pos', id: 'hat-count' },
      { k: 'Komisyon kaybı', v: F.tl(L.commissionLossTL) + '/ay', s: 'yanlış ürün tipinde fazla ödenen komisyon', rule: 'HAT-02', tone: L.commissionLossTL > 0 ? 'neg' : 'pos' },
      { k: 'Görünürlük kaybı', v: F.tl(L.visibilityLossTL) + '/ay', s: 'filtre özelliği eksik ürünlerin cirosunun ' + F.pct(P.VISIBILITY_LOSS_SHARE, 0) + '’u (varsayım)', rule: 'HAT-06', tone: L.visibilityLossTL > 0 ? 'warn' : 'pos' }
    ]));
    var s1 = U.section('Ürün ürün sorunlar', 'getListingsItem attributes, issues · Product Type Definitions', h('span', null, qm('HAT-02'), ' ', qm('HAT-03'), ' ', qm('HAT-04')));
    s1.appendChild(h('div.card', { id: 'hat-rows' }, L.rows.length ? U.table([
      { key: 's', label: 'Ürün', sort: function (r) { return r.sku; }, cell: function (r) { return U.skuCell(r.s); } },
      { key: 'i', label: 'Sorun', cell: function (r) { return h('div.issue-list', null, r.issues.map(function (i) {
        var sv = SEV[i.severity] || SEV.INFO;
        return h('div.issue', { 'data-kind': i.kind }, h('span', { class: 'chip small ' + sv[1] }, sv[0]), h('span.chip.small.plat', null, KIND[i.kind]), h('span', null, i.text), qm(KIND_RULE[i.kind]));
      })); } },
      { key: 'f', label: 'Düzeltme', cell: function (r) { return h('div.issue-list', null, r.issues.map(function (i) { return h('div.fix-line', { title: i.fix }, U.shortFix(i.fix)); })); } },
      { key: 'm', label: 'Nerede para kaybettiriyor', cell: function (r) { return h('div.issue-list', null, r.issues.map(function (i) { return i.money ? h('div.small', { class: i.moneyTL > 0 ? 'neg-text' : 'faint' }, i.money) : h('div.faint.small', null, '—'); })); } },
      { key: 't', label: '₺ / ay', right: true, sort: function (r) { return r.moneyTL; }, cell: function (r) { return r.moneyTL ? h('span', { style: 'font-weight:600' }, F.tl(r.moneyTL)) : h('span.faint', null, '—'); } }
    ], L.rows, { sortKey: 't' }) : U.empty('Hatalı ürün yok.', 'Ürün tipi, zorunlu özellikler, görsel ve başlık kurallara uygun.')));
    el.appendChild(s1);
    var s2 = U.section('Çift listingler', 'aynı barkod, iki SKU', qm('HAT-05'));
    s2.appendChild(L.duplicates.length ? h('div.grid-2', null, L.duplicates.map(function (d) {
      return h('div.card', { 'data-ean': d.ean }, h('div.card-head', null, h('div.card-title', null, 'Barkod ' + d.ean), h('span.spacer'), U.statusChip(d.skus.length + ' listing', 'neg')),
        h('div.fam-rows', null, d.skus.map(function (sku) { var s = model.skus[sku]; return h('div.fam-row', null, h('span.chip.neg', null, 'çift'), h('div', null, h('div', null, E.shortTitle(s)), h('div.faint.small', null, sku + ' · ' + s.asin)), h('div'), h('div.r.small', null, F.num(s.months[P.MONTH].units) + ' adet')); })),
        h('p.fix-line', null, h('strong', null, 'Düzeltme: '), 'Aynı ürünse satışı az olanı kapat ve stoğunu diğerine taşı; farklı ürünse doğru barkodu gir.'));
    })) : h('div.card', null, U.empty('Çift listing yok.', 'Her barkod tek SKU’da.')));
    el.appendChild(s2);
    el.appendChild(h('p.note', null, 'Bastırılmış listingler ve askıdaki stok ', h('a', { href: '#/listing' }, 'Listing & varyasyon'), ' sayfasında; kırık aileler ', h('a', { href: '#/varyasyon' }, 'Varyasyon sağlığı'), ' sayfasında.'));
  }
  root.PAGES = root.PAGES || {};
  root.PAGES.hatalar = { render: render };
})(typeof self !== 'undefined' ? self : this);
