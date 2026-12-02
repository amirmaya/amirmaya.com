/* İade & hesap sağlığı — return rate and reasons, high-return SKUs, return cost; account metrics vs targets and what drives them. */
(function (root) {
  var h = root.DOM.h, qm = root.DOM.qm, U = root.UI;
  var REASON = { TOO_SMALL: 'Küçük geldi', TOO_LARGE: 'Büyük geldi', UNWANTED_ITEM: 'Vazgeçti', DEFECTIVE: 'Kusurlu', NOT_AS_DESCRIBED: 'Açıklamadaki gibi değil', DAMAGED_BY_CARRIER: 'Kargoda hasar', ORDERED_WRONG_ITEM: 'Yanlış ürün sipariş etti' };
  var COND = { LESS_THAN: '<', GREATER_THAN: '>', EQUALS: '=' };
  function render(el, ctx) {
    var F = ctx.F, E = ctx.E, P = ctx.P, model = ctx.model, M = P.MONTH, R = E.returnsModule(model), Hm = E.healthModule(model);
    U.pageHead(el, { title: 'İade & hesap sağlığı', what: 'Çok iade edilen ürün sıralamada ve buy box’ta geriler. Geç gönderim, iptal ve takip numarası eksikliği buy box payını düşürür; uzun sürerse hesap riske girer.',
      range: F.monthName(P.MONTH) + ' · son tam ay', ruleId: 'HL-01' });
    el.appendChild(U.kpis([
      { k: 'Hesap durumu', v: Hm.status === 'NORMAL' ? 'Normal' : Hm.status, s: 'hesap sağlığı puanı: ' + (Hm.ahr === 'GREAT' ? 'çok iyi' : (Hm.ahr || '—')), rule: 'HL-01', tone: Hm.status === 'NORMAL' ? 'pos' : 'neg' },
      { k: 'Eşik dışı metrik', v: String(Hm.bad.length), s: Hm.bad.map(function (b) { return b.name.toLowerCase(); }).join(', ') || 'hepsi hedefte', rule: 'HL-01', tone: Hm.bad.length ? 'neg' : 'pos' },
      { k: 'İade oranı', v: F.pct(R.avg), s: F.num(R.total) + ' iade / ' + F.num(R.units) + ' adet, ' + F.monthOnly(M), rule: 'RT-01' },
      { k: 'Bedenden iade', v: F.pct(R.sizeShare, 0), s: 'küçük veya büyük geldi', rule: 'RT-02' },
      { k: 'İade maliyeti', v: F.tl(R.cost), s: 'gönderim, iade komisyonu, satılamaz ürün', rule: 'RT-04' }
    ]));
    // health
    var s1 = U.section('Hesap sağlığı metrikleri', 'GET_V2_SELLER_PERFORMANCE_REPORT · eşikler rapordan', qm('HL-01'));
    s1.appendChild(h('div.card', { id: 'hl-metrics' }, U.table([
      { key: 'n', label: 'Metrik', cell: function (r) { return h('span', { style: 'font-weight:500' }, r.name); } },
      { key: 'r', label: 'Değer', right: true, cell: function (r) { return r.rate === null ? F.num(r.defects) + ' ihlal' : h('span', { class: r.status === 'BAD' ? 'neg-text' : '', style: 'font-weight:600' }, F.pct(r.rate, 2)); } },
      { key: 't', label: 'Hedef', right: true, cell: function (r) { return (COND[r.condition] || '') + ' ' + (r.rate === null ? F.num(r.target) : F.pct(r.target, r.target < 0.05 ? 1 : 0)); } },
      { key: 'b', label: 'Taban', right: true, cell: function (r) { return r.base !== undefined && r.base !== null ? F.num(r.count) + ' / ' + F.num(r.base) : '—'; } },
      { key: 's', label: 'Durum', cell: function (r) { return U.statusChip(r.status === 'BAD' ? 'eşik dışı' : 'iyi', r.status === 'BAD' ? 'neg' : 'pos'); } }
    ], Hm.rows), h('p.note', null, Hm.accountChanges ? 'Hesap durumu değişikliği bildirimi var.' : 'Son 7 günde ACCOUNT_STATUS_CHANGED bildirimi yok.')));
    el.appendChild(s1);
    var s2 = U.section('Geç gönderimi hangi ürünler sürüklüyor?', 'satıcı gönderimli (MFN + Seller Flex) siparişler', qm('HL-02'));
    s2.appendChild(h('div.grid', { style: 'grid-template-columns:minmax(0,1fr) 340px;align-items:start' },
      h('div.card', { id: 'hl-drivers' }, U.table([
        { key: 's', label: 'Ürün', cell: function (r) { return U.skuCell(r.s); } },
        { key: 'o', label: F.monthOnly(M) + ' sipariş', right: true, cell: function (r) { return F.num(r.orders); } },
        { key: 'p', label: 'Pay', right: true, cell: function (r) { return F.pct(r.share); } }
      ], Hm.drivers)),
      h('div.card', null, h('div.card-title', { style: 'margin-bottom:12px' }, 'Neden SKU düzeyinde?'),
        h('div.kv', null, h('div.k', null, 'Seller Flex siparişi'), h('div.v', null, F.num(Hm.byChannel.SF)), h('div.k', null, 'MFN siparişi'), h('div.v', null, F.num(Hm.byChannel.MFN))),
        h('p.note', null, 'Geç gönderim sadece senin gönderdiğin siparişlerde ölçülür; FBA siparişlerini Amazon gönderir. Hangi siparişin geç kaldığını görmek (ship-by tarihleri) Restricted rol ister; burada en çok sipariş alan ürünler gösterilir. Kargo teslim saatini ve stok senkronunu bu ürünlerden başlayarak kontrol et.'))));
    el.appendChild(s2);
    // returns
    var s3 = U.section('İade nedenleri', F.monthOnly(M) + ' · FBA ve satıcı iadeleri', qm('RT-02'));
    s3.appendChild(h('div.card', null, root.CHART.bars(R.reasons.map(function (r) { return { label: REASON[r.reason] || r.reason, value: r.units, text: F.num(r.units) + ' · ' + F.pct(r.share, 0) }; })),
      h('p.note', null, 'Neden kodları örnek koddur; dokümanda liste yok.')));
    el.appendChild(s3);
    var s4 = U.section('Yüksek iadeli ürünler', 'son ' + P.RT_WINDOW_MONTHS + ' ay · hesap ortalaması ' + F.pct(R.avgWindow), qm('RT-03'));
    s4.appendChild(R.high.length ? h('div.grid-2', { id: 'rt-high' }, R.high.map(function (r) {
      return h('div.card', null, h('div.card-head', null, h('div', null, h('div.card-title', null, E.shortTitle(r.s)), h('div.faint.small', null, r.sku + ' · ' + r.channel)), h('span.spacer'), U.statusChip('iade ' + F.pct(r.rate60), 'neg')),
        h('div.kv', null, h('div.k', null, 'İade / satılan (' + P.RT_WINDOW_MONTHS + ' ay)'), h('div.v', null, F.num(r.returns60) + ' / ' + F.num(r.units60)),
          h('div.k', null, 'Bedenden iade'), h('div.v', null, F.pct(r.sizeShare, 0)),
          h('div.k', null, 'En sık neden'), h('div.v', null, REASON[r.topReason] || r.topReason)),
        h('div', { style: 'margin-top:12px' }, root.DOM.chain(['İade ' + F.pct(r.rate60) + ' (ortalama ' + F.pct(R.avgWindow) + ')', 'çoğu beden kaynaklı', r.fix])));
    })) : h('div.card', null, U.empty('Ortalamanın çok üstünde iadesi olan ürün yok.', '')));
    el.appendChild(s4);
    var s5 = U.section('Ürün bazında iade', R.rows.length + ' ürün', qm('RT-04'));
    s5.appendChild(h('div.card', null, U.limitedTable([
      { key: 's', label: 'Ürün', sort: function (r) { return r.sku; }, cell: function (r) { return U.skuCell(r.s); } },
      { key: 'r', label: F.monthOnly(M) + ' iade', right: true, sort: function (r) { return r.returns; }, cell: function (r) { return F.num(r.returns) + ' / ' + F.num(r.units); } },
      { key: 'rt', label: 'Oran', right: true, sort: function (r) { return r.rate; }, cell: function (r) { return F.pct(r.rate); } },
      { key: 'r6', label: P.RT_WINDOW_MONTHS + ' ay oran', right: true, sort: function (r) { return r.rate60; }, cell: function (r) { return h('span', { class: r.high ? 'neg-text' : '' }, F.pct(r.rate60)); } },
      { key: 'top', label: 'En sık neden', cell: function (r) { return REASON[r.topReason] || r.topReason || '—'; } },
      { key: 'c', label: 'İade maliyeti', right: true, sort: function (r) { return r.cost; }, cell: function (r) { return F.tl(r.cost); } }
    ], R.rows, 20, { sortKey: 'r6' }), h('p.note', null, 'İade maliyeti = iade × (gönderim ücreti + iade komisyonu payı × komisyon) + satılamaz dönen adet × ürün maliyeti.')));
    el.appendChild(s5);
  }
  root.PAGES = root.PAGES || {};
  root.PAGES.saglik = { render: render };
})(typeof self !== 'undefined' ? self : this);
