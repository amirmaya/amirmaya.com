/* Listing & varyasyon — suppressed SKUs by issue, ₺ stuck, broken variation families, stranded cross-link, fix list CSV. */
(function (root) {
  var h = root.DOM.h, qm = root.DOM.qm, U = root.UI;
  var CAT = { MISSING_IMAGE: 'Eksik ana görsel', INVALID_IMAGE: 'Uygunsuz görsel', MISSING_ATTRIBUTE: 'Zorunlu özellik eksik', INVALID_PRICE: 'Fiyat hatası', PRODUCT: 'Ürün politikası', LISTING: 'Listing' };
  function render(el, ctx) {
    var F = ctx.F, E = ctx.E, P = ctx.P, model = ctx.model, L = E.listingModule(model);
    U.pageHead(el, { title: 'Listing & varyasyon', what: 'Eksik görsel veya zorunlu özellik listingi bastırır: ürün aramada görünmez, stok depoda bekler. Bozuk varyasyonda müşteri bedeni seçemez, yorumlar bölünür.',
      range: F.date(P.TODAY) + ' · anlık', ruleId: 'LST-01', right: h('button.btn.primary', { type: 'button', id: 'fix-csv', onclick: function () { U.download('korayspor-listing-duzeltme.csv', E.fixListCsv(L, model)); } }, 'Düzeltme listesini indir (CSV)') });
    el.appendChild(U.kpis([
      { k: 'Bastırılmış listing', v: L.suppressed.length + ' ürün', s: L.byCategory.length + ' farklı sorun', rule: 'LST-01', tone: L.suppressed.length ? 'neg' : null },
      { k: 'Bekleyen stok', v: F.tl(L.stuckTL), s: 'bastırılmış ürünlerin stoğu, bugünkü fiyatla', rule: 'LST-02' },
      { k: 'Bozuk varyasyon', v: L.broken.length + ' aile', s: E.sumBy(L.broken, function (b) { return b.affected.length; }) + ' ürün etkileniyor', rule: 'LST-03', tone: L.broken.length ? 'warn' : null },
      { k: 'Askıda (stranded)', v: L.stranded.length + ' ürün', s: F.tl(E.sumBy(L.stranded, 'stuckTL')) + ' FBA stoğu satılamıyor', rule: 'STK-14' }
    ]));
    var s1 = U.section('Bastırılmış listingler', 'Listings Items issues · enforcement', h('span', null, qm('LST-01'), ' ', qm('LST-02')));
    s1.appendChild(h('div.card', null, h('div.card-head', null, h('div.card-title', null, 'Soruna göre')),
      root.CHART.bars(L.byCategory.map(function (c) { return { label: (CAT[c.category] || c.category) + ' (' + c.count + ')', value: c.stuckTL, text: F.tl(c.stuckTL) }; })),
      h('div.divider'),
      L.suppressed.length ? U.table([
        { key: 's', label: 'Ürün', sort: function (r) { return r.sku; }, cell: function (r) { return U.skuCell(r.s); } },
        { key: 'c', label: 'Sorun', sort: function (r) { return r.category; }, cell: function (r) { return h('div', null, h('div', null, CAT[r.category] || r.category), h('div.faint.small', null, 'kod ' + r.code + ' · ' + r.enforcement)); } },
        { key: 'm', label: 'Amazon’un mesajı', cell: function (r) { return h('div', { style: 'min-width:200px;max-width:320px;color:var(--text-2)' }, r.message, r.attribute ? h('div.faint.small', null, 'özellik: ' + r.attribute) : null); } },
        { key: 'd', label: 'Kaç gündür', right: true, sort: function (r) { return r.days; }, cell: function (r) { return r.days + ' gün'; } },
        { key: 't', label: 'Bekleyen stok', right: true, sort: function (r) { return r.stuckTL; }, cell: function (r) { return h('span', null, h('span', { style: 'font-weight:600' }, F.tl(r.stuckTL)), h('div.faint.small', null, F.num(r.stock) + ' adet · Ekim’de ' + F.num(r.prevUnits) + ' sattı')); } },
        { key: 'a', label: 'Reklam', cell: function (r) { return r.adsOn ? U.statusChip('açık: boşa gidiyor', 'neg') : h('span.faint', null, '—'); } }
      ], L.suppressed, { sortKey: 't' }) : U.empty('Bastırılmış listing yok.', '')));
    el.appendChild(s1);
    var s2 = U.section('Bozuk varyasyon aileleri', 'relationships · VARIATION parentSkus', qm('LST-03'));
    s2.appendChild(L.broken.length ? h('div.grid-2', null, L.broken.map(function (b) {
      return h('div.card', { 'data-family': b.name }, h('div.card-head', null, h('div.card-title', null, b.name), h('span.spacer'), U.statusChip(b.type === 'split' ? 'iki ayrı ana ürün' : 'ana ürünsüz beden', 'warn')),
        h('p.muted', null, b.text),
        h('div.kv', { style: 'margin-top:12px' }, Object.keys(b.parents).map(function (p) { return [h('div.k', null, p === '(yok)' ? 'ana ürün yok' : 'ana ürün ' + p), h('div.v', null, b.parents[p] + ' beden')]; })),
        h('p.note', null, 'Düzeltilecek: ' + b.affected.join(', ') + '. Bunları ' + (b.type === 'split' ? 'diğer bedenlerin ana ürününe' : 'ailenin ana ürününe') + ' bağla (parent_sku). Bu aile ' + F.monthOnly(P.MONTH) + '’da ' + F.num(b.units) + ' adet sattı.'));
    })) : h('div.card', null, U.empty('Bozuk varyasyon ailesi yok.', '')));
    el.appendChild(s2);
    var s3 = U.section('Askıdaki FBA stoğu', 'stranded: depoda ama aktif teklif yok', qm('STK-14'));
    s3.appendChild(h('div.card', null, U.table([
      { key: 's', label: 'Ürün', cell: function (r) { return r.s ? U.skuCell(r.s) : r.sku; } },
      { key: 'r', label: 'Neden', cell: function (r) { return h('div', null, r.reason, h('div.faint.small', null, r.message)); } },
      { key: 'q', label: 'Adet', right: true, cell: function (r) { return F.num(r.qty); } },
      { key: 't', label: 'Satılamayan ₺', right: true, cell: function (r) { return F.tl(r.stuckTL); } },
      { key: 'a', label: 'Önerilen', cell: function () { return 'Teklifi yeniden aç'; } }
    ], L.stranded), h('p.note', null, h('a', { href: '#/stok?tab=stranded' }, 'Stok (FBA) › Askıda'), ' sekmesinde otomatik removal tarihleriyle.')));
    el.appendChild(s3);
    var s4 = U.section('Listing bildirimleri', 'LISTINGS_ITEM_ISSUES_CHANGE');
    s4.appendChild(h('div.card', null, L.notifications.length ? U.table([
      { key: 'd', label: 'Tarih', cell: function (r) { return F.date(r.date); } },
      { key: 's', label: 'SKU', cell: function (r) { return r.sku; } },
      { key: 'v', label: 'Önem', cell: function (r) { return r.severity; } },
      { key: 'a', label: 'Amazon aksiyonu', cell: function (r) { return r.actions; } }
    ], L.notifications) : U.empty('Bildirim yok.', ''),
      h('p.note', null, 'Satılabilir listing: ' + L.status.buyable + ', satılamaz: ' + L.status.none + '. Bildirim abonesi olursan listing bastırıldığı an haber alırsın.')));
    el.appendChild(s4);
    el.appendChild(h('p.note', null, 'Kategori, özellik ve çift listing hataları → ', h('a', { href: '#/hatalar' }, 'Listeleme hataları'), '; aile ağacı, kopuk ve uyumsuz bedenler → ', h('a', { href: '#/varyasyon' }, 'Varyasyon sağlığı'), '.'));
  }
  root.PAGES = root.PAGES || {};
  root.PAGES.listing = { render: render };
})(typeof self !== 'undefined' ? self : this);
