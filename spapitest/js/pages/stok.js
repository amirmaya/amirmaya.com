/* Stok (FBA) — özet, gelen sevkiyatlar, giden/hareketler, yaşlanan, satış hızı, replenish, stranded; plus SF/MFN stock. */
(function (root) {
  var h = root.DOM.h, qm = root.DOM.qm, U = root.UI;
  var TABS = [['ozet', 'Stok özeti'], ['gelen', 'Gelen sevkiyatlar'], ['giden', 'Giden / hareketler'], ['yaslanan', 'Depoda yaşlanan'], ['hiz', 'Satış hızı'], ['replenish', 'Gönderilmesi gereken'], ['stranded', 'Askıda (stranded)']];
  var STATUS_TR = { WORKING: 'Hazırlanıyor', READY_TO_SHIP: 'Gönderime hazır', SHIPPED: 'Gönderildi', IN_TRANSIT: 'Yolda', DELIVERED: 'Teslim edildi', CHECKED_IN: 'Depoda kabul',
    RECEIVING: 'Teslim alınıyor', CLOSED: 'Kapandı', CANCELLED: 'İptal' };
  function render(el, ctx, route) {
    var F = ctx.F, E = ctx.E, P = ctx.P, model = ctx.model, M = P.MONTH;
    var tab = TABS.some(function (t) { return t[0] === route.query.tab; }) ? route.query.tab : 'ozet';
    var S = E.stockSummary(model), rows = E.stockRows(model), repl = E.replenishRows(model), inb = E.inboundRows(model), aging = E.agingRows(model), strd = E.strandedRows(model);
    U.pageHead(el, { title: 'Stok (FBA)', next: repl.length ? { text: repl.length + ' ürün gönderilmeli.', label: 'Gönderim listesi', href: '#/stok?tab=replenish' } : null, what: 'FBA stoğun ayrı takip edilir: depoya giden sevkiyatlar, depoda yaşlanan ürünler, satış hızı ve ne zaman ne kadar göndermen gerektiği. Seller Flex ve MFN stoğu Stok özeti’nin altında.',
      range: F.date(P.TODAY) + ' · anlık', ruleId: 'STK-15' });
    var redCnt = S.bands.red;
    el.appendChild(U.kpis([
      { k: 'Satılabilir FBA stok', v: F.num(S.fulfillable) + ' adet', s: F.tl(S.fulfillableTL) + ' (bugünkü fiyatla)', rule: 'STK-15' },
      { k: 'Stok günü (genel)', v: S.cover !== null ? F.num(S.cover, 0) + ' gün' : '—', s: 'hedef ' + P.COVER_AMBER_LOW + '–' + P.COVER_GREEN_HIGH + ' gün', rule: 'STK-08', tone: S.band === 'red' ? 'neg' : (S.band === 'green' ? 'pos' : 'warn') },
      { k: '14 günden az stoklu', v: String(redCnt) + ' ürün', s: 'stok bitmek üzere', rule: 'STK-03', tone: redCnt ? 'neg' : null },
      { k: 'Yoldaki adet', v: F.num(S.inbound), s: inb.filter(function (r) { return r.overdue; }).length + ' sevkiyat gecikmiş', rule: 'STK-06' },
      { k: 'Askıdaki stok', v: F.tl(E.sumBy(strd, 'stuckTL')), s: strd.length + ' ürün, aktif teklif yok', rule: 'STK-14', tone: strd.length ? 'warn' : null }
    ]));
    var counts = { gelen: inb.length, yaslanan: aging.length, replenish: repl.length, stranded: strd.length };
    el.appendChild(U.tabs(TABS.map(function (t) { return { id: t[0], label: t[1], href: '#/stok?tab=' + t[0], count: counts[t[0]] }; }), tab));
    var body = h('div', { 'data-tab-body': tab });
    el.appendChild(body);
    ({ ozet: ozet, gelen: gelen, giden: giden, yaslanan: yaslanan, hiz: hiz, replenish: replenish, stranded: stranded })[tab]();
    // ---------------------------------------------------------------- tabs
    function ozet() {
      var bandRows = [['red', '14 günden az', 'neg'], ['amber', '14–30 gün', 'warn'], ['green', '30–60 gün (hedef)', 'pos'], ['amber-high', '60 günden fazla', 'warn'], ['none', 'satış yok']];
      var bands = h('div.card', null, h('div.card-head', null, h('div.card-title', null, 'Stok günü bandı', qm('STK-08'))),
        h('div.mini-list', null, bandRows.map(function (b) {
          return h('div', null, h('span', null, b[2] ? h('span', { class: 'dot ' + b[2], style: 'margin-right:8px' }) : h('span.dot', { style: 'margin-right:8px' }), b[1]), h('span.v', null, S.bands[b[0]] + ' ürün'));
        })), h('p.note', null, 'Az stok satışı ve sıralamayı keser; 60 günden fazla stok depolama ücreti yakar.'));
      var res = h('div.card', null, h('div.card-head', null, h('div.card-title', null, 'Ayrılmış ve satılamaz', qm('STK-15'))),
        h('div.kv', null,
          h('div.k', { style: 'font-weight:600;color:var(--text)' }, 'Ayrılmış'), h('div.v', null, F.num(S.reserved)),
          Object.keys(S.reservedBy).map(function (k) { return [h('div.k', null, k), h('div.v', null, F.num(S.reservedBy[k]))]; }),
          h('div.k', { style: 'font-weight:600;color:var(--text);padding-top:8px' }, 'Satılamaz'), h('div.v', { style: 'padding-top:8px' }, F.num(S.unfulfillable)),
          Object.keys(S.unfBy).filter(function (k) { return S.unfBy[k] > 0; }).map(function (k) { return [h('div.k', null, k), h('div.v', null, F.num(S.unfBy[k]))]; }),
          h('div.k', { style: 'padding-top:8px' }, 'Araştırılıyor (kayıp şüphesi)'), h('div.v', { style: 'padding-top:8px' }, F.num(S.researching))));
      var inbCard = h('div.card', null, h('div.card-head', null, h('div.card-title', null, 'Yolda', qm('STK-02'))),
        h('div.kv', null, h('div.k', null, 'Hazırlanıyor (working)'), h('div.v', null, F.num(E.sumBy(model.list.filter(function (s) { return s.inv; }), function (s) { return s.inv.inboundWorking; }))),
          h('div.k', null, 'Gönderildi (shipped)'), h('div.v', null, F.num(E.sumBy(model.list.filter(function (s) { return s.inv; }), function (s) { return s.inv.inboundShipped; }))),
          h('div.k', null, 'Teslim alınıyor (receiving)'), h('div.v', null, F.num(E.sumBy(model.list.filter(function (s) { return s.inv; }), function (s) { return s.inv.inboundReceiving; }))),
          h('div.k.total', null, 'Toplam'), h('div.v.total', null, F.num(S.inbound))),
        h('p.note', null, h('a', { href: '#/stok?tab=gelen' }, 'Sevkiyatları gör')));
      body.appendChild(h('div.grid-3', { style: 'margin-top:24px' }, bands, res, inbCard));
      var sec = U.section('FBA ürünleri', S.skus + ' ürün · stok günü = satılabilir / 30 günlük hız', qm('STK-01'));
      var cols = [
        { key: 'sku', label: 'Ürün', sort: function (r) { return r.sku; }, cell: function (r) { return U.skuCell(r.s, { channel: false }); } },
        { key: 'f', label: 'Satılabilir', right: true, sort: function (r) { return r.fulfillable; }, cell: function (r) { return F.num(r.fulfillable); } },
        { key: 'res', label: 'Ayrılmış', right: true, cell: function (r) { return F.num(r.s.inv.reserved.totalReservedQuantity); } },
        { key: 'unf', label: 'Satılamaz', right: true, cell: function (r) { return F.num(r.s.inv.unfulfillable.totalUnfulfillableQuantity); } },
        { key: 'in', label: 'Yolda', right: true, sort: function (r) { return r.inbound; }, cell: function (r) { return r.inbound ? F.num(r.inbound) : h('span.faint', null, '0'); } },
        { key: 'v', label: 'Hız / gün', right: true, sort: function (r) { return r.v30; }, cell: function (r) { return F.num(r.v30, 1); } },
        { key: 'c', label: 'Stok günü', right: true, sort: function (r) { return r.cover === null ? 1e9 : r.cover; }, cell: function (r) { return U.bandChip(r.band, r.cover, F); } },
        { key: 'd', label: 'Bitiş', right: true, sort: function (r) { return r.stockout ? r.stockout.stockoutDate : 'z'; }, cell: function (r) { return r.stockout ? F.dateShort(r.stockout.stockoutDate) : '—'; } }
      ];
      sec.appendChild(h('div.card', null, U.limitedTable(cols, rows, 25, { sortKey: 'c', sortDir: 1 })));
      body.appendChild(sec);
      var nf = E.nonFbaStock(model);
      var sec2 = U.section('Seller Flex ve MFN stoğu', nf.length + ' ürün · stoğu sen tutarsın, Listings fulfillmentAvailability’den', qm('STK-08'));
      var cols2 = [
        { key: 'sku', label: 'Ürün', sort: function (r) { return r.sku; }, cell: function (r) { return U.skuCell(r.s); } },
        { key: 'ch', label: 'Kanal', sort: function (r) { return r.channel; }, cell: function (r) { return r.channel === 'SF' ? 'Seller Flex · Prime' : 'MFN'; } },
        { key: 'st', label: 'Stok', right: true, sort: function (r) { return r.stock; }, cell: function (r) { return F.num(r.stock); } },
        { key: 'u', label: F.monthOnly(M) + ' adet', right: true, sort: function (r) { return r.units; }, cell: function (r) { return F.num(r.units); } },
        { key: 'c', label: 'Stok günü', right: true, sort: function (r) { return r.cover === null ? 1e9 : r.cover; }, cell: function (r) { return U.bandChip(r.band, r.cover, F); } }
      ];
      sec2.appendChild(h('div.card', null, U.limitedTable(cols2, nf, 15, { sortKey: 'c', sortDir: 1 })));
      body.appendChild(sec2);
    }
    function gelen() {
      var sec = U.section('Gelen sevkiyatlar', 'Fulfillment Inbound v2024-03-20 + v0 teslim alınan adet', h('span', null, qm('STK-06'), ' ', qm('STK-07')));
      var cols = [
        { key: 'id', label: 'Sevkiyat', sort: function (r) { return r.id; }, cell: function (r) { return h('div', null, h('div', null, r.id), h('div.faint.small', null, r.items.length + ' ürün · ' + r.fc)); } },
        { key: 'st', label: 'Durum', sort: function (r) { return r.status; }, cell: function (r) { return U.statusChip(STATUS_TR[r.status] || r.status, r.overdue ? 'neg' : (r.status === 'CLOSED' ? '' : 'accent')); } },
        { key: 'cr', label: 'Gönderim', sort: function (r) { return r.created; }, cell: function (r) { return F.date(r.created); } },
        { key: 'sh', label: 'Gönderilen', right: true, sort: function (r) { return r.shipped; }, cell: function (r) { return F.num(r.shipped); } },
        { key: 'rc', label: 'Teslim alınan', right: true, cell: function (r) { return r.received === null ? h('span.faint', null, '—') : F.num(r.received); } },
        { key: 'ms', label: 'Eksik', right: true, sort: function (r) { return r.missing; }, cell: function (r) { return r.missing ? h('span', { class: r.status === 'CLOSED' ? 'neg-text' : '' }, F.num(r.missing) + ' adet', h('div.faint.small', null, F.tl(r.missingCogs) + ' maliyet')) : h('span.faint', null, '0'); } },
        { key: 'eta', label: 'Beklenen varış', right: true, sort: function (r) { return r.eta; }, cell: function (r) { return r.status === 'CLOSED' ? h('span.faint', null, 'kapandı') : h('span', null, F.date(r.eta), r.daysInTransit !== null ? h('div.faint.small', null, r.daysInTransit + ' gündür yolda') : null); } },
        { key: 'fl', label: 'Uyarı', cell: function (r) { return r.flags.length ? h('div.flag-list', null, r.flags.map(function (f) { return h('span', { class: 'chip ' + f.kind }, f.text); })) : h('span.faint', null, '—'); } }
      ];
      sec.appendChild(h('div.card', { id: 'stok-inbound' }, U.table(cols, inb, { sortKey: 'cr' }),
        h('p.note', null, 'Gönderim günü v2024-03-20’de alan olarak yok; readyToShipWindow.start kullanılır. Teslim alınan adet v0 getShipmentItemsByShipmentId’den gelir. Kapanmış sevkiyatta eksik adet varsa Seller Central’dan tazminat talebi açabilirsin.')));
      body.appendChild(sec);
      var sec2 = U.section('Sevkiyat içerikleri', 'SKU başına gönderilen ve teslim alınan');
      var items = [];
      inb.forEach(function (r) { r.items.forEach(function (x) { items.push({ id: r.id, status: r.status, s: model.skus[x.sku], sku: x.sku, shipped: x.shipped, received: r.received === null ? null : x.received }); }); });
      sec2.appendChild(h('div.card', null, U.limitedTable([
        { key: 'id', label: 'Sevkiyat', sort: function (r) { return r.id; }, cell: function (r) { return h('div', null, r.id, h('div.faint.small', null, STATUS_TR[r.status])); } },
        { key: 'sku', label: 'Ürün', sort: function (r) { return r.sku; }, cell: function (r) { return U.skuCell(r.s, { channel: false }); } },
        { key: 'sh', label: 'Gönderilen', right: true, cell: function (r) { return F.num(r.shipped); } },
        { key: 'rc', label: 'Teslim alınan', right: true, cell: function (r) { return r.received === null ? h('span.faint', null, '—') : F.num(r.received); } },
        { key: 'd', label: 'Fark', right: true, cell: function (r) { return r.received === null || r.received >= r.shipped ? h('span.faint', null, '—') : h('span.neg-text', null, '−' + F.num(r.shipped - r.received)); } }
      ], items, 20)));
      body.appendChild(sec2);
    }
    function giden() {
      var mv = E.movements(model), L = mv.ledger;
      var ledger = h('div.card', null, h('div.card-head', null, h('div.card-title', null, F.monthName(M) + ' stok hareketi', qm('STK-16')), h('span.faint.small', null, 'Inventory Ledger, satılabilir')),
        h('div.kv', { id: 'stok-ledger' },
          h('div.k', null, 'Ay başı depo bakiyesi'), h('div.v', null, F.num(L['Starting Warehouse Balance'])),
          h('div.k', null, '+ Teslim alınan (receipts)'), h('div.v', null, '+' + F.num(L.Receipts)),
          h('div.k', null, '− Müşteriye gönderilen'), h('div.v', null, F.num(L['Customer Shipments'])),
          h('div.k', null, '+ Müşteri iadesi (satılabilir)'), h('div.v', null, '+' + F.num(L['Customer Returns'])),
          h('div.k', null, 'Kayıp / bulunan / hasar / imha / diğer'), h('div.v', null, F.num(L.Lost + L.Found + L.Damaged + L.Disposed + L['Other Events'])),
          h('div.k.total', null, 'Ay sonu depo bakiyesi'), h('div.v.total', null, F.num(L['Ending Warehouse Balance']))));
      var dispNames = { SELLABLE: 'Satılabilir, stoğa döndü', CUSTOMER_DAMAGED: 'Müşteri hasarı', DEFECTIVE: 'Kusurlu', CARRIER_DAMAGED: 'Kargo hasarı', DAMAGED: 'Hasarlı' };
      var ret = h('div.card', null, h('div.card-head', null, h('div.card-title', null, 'FBA müşteri iadeleri', qm('STK-16')), h('span.faint.small', null, F.monthOnly(M))),
        h('div.kpi', null, h('div.k', null, 'FBA iade oranı'), h('div.v.md', null, F.pct(mv.fbaReturnRate)), h('div.s', null, F.num(mv.fbaReturns) + ' iade / ' + F.num(mv.fbaUnits) + ' adet')),
        h('div', { style: 'margin-top:16px' }, root.CHART.bars(Object.keys(mv.dispositions).map(function (k) { return { label: dispNames[k] || k, value: mv.dispositions[k], text: F.num(mv.dispositions[k]) + ' adet' }; }))),
        h('p.note', null, F.num(mv.unsellable) + ' adet satılamaz döndü. Ayrıntı: ', h('a', { href: '#/saglik' }, 'İade & hesap sağlığı')));
      body.appendChild(h('div.grid-2', { style: 'margin-top:24px' }, ledger, ret));
      var sec = U.section('Removal (geri çekme ve imha) siparişleri', mv.removals.length + ' sipariş', qm('STK-16'));
      sec.appendChild(h('div.card', null, mv.removals.length ? U.table([
        { key: 'd', label: 'Talep', cell: function (r) { return F.date(r.date); } },
        { key: 'id', label: 'Sipariş', cell: function (r) { return r.id; } },
        { key: 't', label: 'Tür', cell: function (r) { return r.type === 'Disposal' ? 'İmha' : 'Geri gönderim'; } },
        { key: 'st', label: 'Durum', cell: function (r) { return U.statusChip(r.status === 'Completed' ? 'Tamamlandı' : 'Bekliyor', r.status === 'Completed' ? '' : 'accent'); } },
        { key: 'sku', label: 'Ürün', cell: function (r) { return model.skus[r.sku] ? U.skuCell(model.skus[r.sku], { channel: false }) : r.sku; } },
        { key: 'q', label: 'Adet', right: true, cell: function (r) { return F.num(r.requested) + (r.inProcess ? ' (' + r.inProcess + ' işlemde)' : ''); } },
        { key: 'f', label: 'Removal ücreti', right: true, cell: function (r) { return F.tl(r.fee); } }
      ], mv.removals) : U.empty('Removal siparişi yok.', 'Ölü stok için Depoda yaşlanan sekmesine bak.')));
      body.appendChild(sec);
      var sec2 = U.section('FBA tazminatları', 'kayıp ve hasarlı stok için Amazon ödemesi', qm('PNL-11'));
      sec2.appendChild(h('div.card', null, U.table([
        { key: 'd', label: 'Onay', cell: function (r) { return F.date(r.date); } },
        { key: 'r', label: 'Neden', cell: function (r) { return ({ Lost_Warehouse: 'Depoda kayıp', Damaged_Warehouse: 'Depoda hasar', Lost_Inbound: 'Sevkiyatta kayıp' })[r.reason] || r.reason; } },
        { key: 'sku', label: 'Ürün', cell: function (r) { return model.skus[r.sku] ? U.skuCell(model.skus[r.sku], { channel: false }) : r.sku; } },
        { key: 'q', label: 'Adet', right: true, cell: function (r) { return F.num(r.qty); } },
        { key: 'tl', label: 'Tutar', right: true, cell: function (r) { return F.tl(r.tl); } }
      ], mv.reimbursements, { sortKey: null })));
      body.appendChild(sec2);
    }
    function yaslanan() {
      var aged = E.sumBy(aging, 'aged'), agedCogs = E.sumBy(aging, 'agedCogs');
      var fbaSkus = model.list.filter(function (s) { return s.inv; });
      body.appendChild(h('div', { style: 'margin-top:24px' }, U.kpis([
        { k: '181+ gün depoda', v: F.num(aged) + ' adet', s: F.tl(agedCogs) + ' maliyet · ' + F.tl(E.sumBy(aging, 'agedPrice')) + ' satış değeri', rule: 'STK-13', tone: aged ? 'warn' : null },
        { k: 'Gelecek ay depolama', v: F.tl(E.sumBy(fbaSkus, function (s) { return s.inv.storageNextMonth; })), s: 'tüm FBA stoğu, planlama raporu tahmini', rule: 'STK-05' },
        { k: 'Uzun süreli depolama (AIS)', v: F.tl(E.sumBy(fbaSkus, function (s) { return s.inv.aisNextMonth; })), s: 'gelecek ay, 181+ gün yaşlı adetler', rule: 'STK-05' },
        { k: '90 günden fazla stok', v: F.num(E.sumBy(aging, 'excess')) + ' adet', s: aging.filter(function (r) { return r.dead; }).length + ' üründe hiç satış yok (ölü stok)', rule: 'STK-04' }
      ])));
      var sec = U.section('Yaşlanan ve fazla stok', aging.length + ' ürün · kurtarılan = aksiyonla bir ayda önlenen ücret', h('span', null, qm('STK-12'), ' ', qm('STK-13')));
      var cols = [
        { key: 'sku', label: 'Ürün', sort: function (r) { return r.sku; }, cell: function (r) { return h('div', null, U.skuCell(r.s, { channel: false }), h('div.faint.small', null, F.num(r.v30, 1) + ' adet/gün'), r.dead ? U.statusChip('Ölü stok', 'neg') : null); } },
        { key: 'b1', label: '0–180 gün', right: true, cell: function (r) { return F.num(r.buckets['0-90'] + r.buckets['91-180']); } },
        { key: 'b3', label: '181–270', right: true, cell: function (r) { return F.num(r.buckets['181-270']); } },
        { key: 'b4', label: '271–365', right: true, cell: function (r) { return F.num(r.buckets['271-365']); } },
        { key: 'b5', label: '365+', right: true, cell: function (r) { return F.num(r.buckets['365+']); } },
        { key: 'ex', label: 'Fazla (kural / rapor)', right: true, sort: function (r) { return r.excess; }, cell: function (r) { return F.num(r.excess, 0) + ' / ' + F.num(r.excessReport); } },
        { key: 'ais', label: 'Ücret, gelecek ay', right: true, sort: function (r) { return r.ais + r.storageNext; }, cell: function (r) { return h('span', null, F.tl(r.storageNext + r.ais), h('div.faint.small', null, 'uzun süreli ' + F.tl(r.ais))); } },
        { key: 'sv', label: 'Aksiyon · kurtarılan / ay', right: true, sort: function (r) { return r.saved; }, cell: function (r) { return h('span', null, h('span', { style: 'font-weight:600' }, F.tl(r.saved)), h('div.faint.small', null, r.action || '—')); } }
      ];
      sec.appendChild(h('div.card', { id: 'stok-aging' }, aging.length ? U.table(cols, aging, { sortKey: 'sv' }) : U.empty('Yaşlanan veya fazla stok yok.', ''),
        h('p.note', null, 'Satan üründe indirimle erit ve yeniden gönderme; hiç satmayan üründe removal oluştur. Fazla = satılabilir − 90 × günlük hız; Amazon’un planlama raporundaki fazla adet yanında.')));
      body.appendChild(sec);
    }
    function hiz() {
      var vr = E.velocityRows(model);
      var movers = vr.filter(function (r) { return r.trend !== 'flat'; });
      var up = movers.filter(function (r) { return r.trend === 'up'; }).sort(function (a, b) { return b.change - a.change; }).slice(0, 5);
      var down = movers.filter(function (r) { return r.trend === 'down'; }).sort(function (a, b) { return a.change - b.change; }).slice(0, 5);
      function moverCard(title, list, sign) {
        return h('div.card', null, h('div.card-head', null, h('div.card-title', null, title, qm('STK-11'))),
          list.length ? h('div.mini-list', null, list.map(function (r) {
            return h('div', null, U.skuCell(r.s, { channel: false }), h('span.v', { class: sign > 0 ? 'pos-text' : 'neg-text' }, F.num(r.v7, 1) + ' / gün', h('div.faint.small', { style: 'font-weight:400' }, '30 gün ' + F.num(r.v30, 1) + ' · ' + F.pctSigned(r.change, 0))));
          })) : U.empty('Belirgin değişim yok.', ''));
      }
      body.appendChild(h('div.grid-2', { style: 'margin-top:24px' }, moverCard('Hızlananlar (son 7 gün)', up, 1), moverCard('Yavaşlayanlar (son 7 gün)', down, -1)));
      var sec = U.section('Satış hızı', 'units-shipped-t7/t30/t60/t90 · sell-through = 30 gün satış / (satış + stok)', qm('STK-11'));
      function arrow(t) { return t === 'up' ? h('span.pos-text', null, '↑') : (t === 'down' ? h('span.neg-text', null, '↓') : h('span.faint', null, '→')); }
      var cols = [
        { key: 'sku', label: 'Ürün', sort: function (r) { return r.sku; }, cell: function (r) { return U.skuCell(r.s, { channel: false }); } },
        { key: 'v7', label: '7 gün', right: true, sort: function (r) { return r.v7; }, cell: function (r) { return F.num(r.v7, 1); } },
        { key: 'v30', label: '30 gün', right: true, sort: function (r) { return r.v30; }, cell: function (r) { return F.num(r.v30, 1); } },
        { key: 'v60', label: '60 gün', right: true, sort: function (r) { return r.v60; }, cell: function (r) { return F.num(r.v60, 1); } },
        { key: 'v90', label: '90 gün', right: true, sort: function (r) { return r.v90; }, cell: function (r) { return F.num(r.v90, 1); } },
        { key: 't', label: 'Trend', right: true, sort: function (r) { return r.change === null ? -9 : r.change; }, cell: function (r) { return h('span', null, arrow(r.trend), ' ', r.change === null ? '' : F.pctSigned(r.change, 0)); } },
        { key: 'st', label: 'Sell-through (kural / rapor)', right: true, sort: function (r) { return r.sellThrough || 0; }, cell: function (r) { return F.pct(r.sellThrough, 0) + ' / ' + (r.sellThroughReport === null ? '—' : F.pct(r.sellThroughReport, 0)); } },
        { key: 'f', label: 'Satılabilir', right: true, sort: function (r) { return r.fulfillable; }, cell: function (r) { return F.num(r.fulfillable); } }
      ];
      sec.appendChild(h('div.card', null, U.limitedTable(cols, vr, 25, { sortKey: 'v30' }), h('p.note', null, 'Hız adet / gündür. Trend son 7 günü 30 günle karşılaştırır.')));
      body.appendChild(sec);
    }
    function replenish() {
      var sec = U.section('Gönderilmesi gereken', 'hedef ' + P.TARGET_COVER + ' gün stok · kaçacak ciroya göre sıralı',
        h('button.btn.primary', { type: 'button', id: 'repl-csv', onclick: function () { U.download('korayspor-fba-gonderim-listesi.csv', E.replenishCsv(repl)); } }, 'Gönderim listesini indir (CSV)'));
      var cols = [
        { key: 'sku', label: 'Ürün', sort: function (r) { return r.sku; }, cell: function (r) { return U.skuCell(r.s, { channel: false }); } },
        { key: 'v', label: 'Hız / gün', right: true, sort: function (r) { return r.v30; }, cell: function (r) { return F.num(r.v30, 1); } },
        { key: 'f', label: 'Stok / yolda', right: true, cell: function (r) { return F.num(r.fulfillable) + ' / ' + F.num(r.inbound); } },
        { key: 'c', label: 'Stok günü', right: true, sort: function (r) { return r.cover === null ? 1e9 : r.cover; }, cell: function (r) { return U.bandChip(r.band, r.cover, F); } },
        { key: 'q', label: 'Gönder', right: true, sort: function (r) { return r.qty; }, cell: function (r) { return h('span', { title: 'Amazon’un önerisi: ' + (r.amazonAction || '—') }, r.qty > 0 ? h('span', { style: 'font-weight:600' }, F.num(r.qty) + ' adet') : h('span.faint', null, 'yoldaki yeter')); } },
        { key: 'sent', label: 'Ne zaman biter', cell: function (r) { return h('div', { style: 'min-width:160px;max-width:240px;color:var(--text-2)', title: r.stockout ? r.stockout.sentence : null }, r.stockout ? r.stockout.sentence.split(';')[0] : '—', r.stockout ? h('div.faint.small', null, 'bitiş ' + F.date(r.stockout.stockoutDate)) : null); } },
        { key: 'lost', label: 'Kaçacak ciro', right: true, sort: function (r) { return r.lostTL + r.recoveryTL; }, cell: function (r) {
          if (r.lostTL + r.recoveryTL > 0) return h('span', null, F.tl(r.lostTL), h('div.faint.small', null, '+ toparlanma ' + F.tl(r.recoveryTL)));
          return h('span.faint', null, E.zeroLossReason(r, P)); } },
        { key: 'ads', label: 'Reklam', cell: function (r) { return r.adsOn ? U.statusChip('açık · ' + F.tl(r.adsCost), r.cover !== null && r.cover < P.ADS_THROTTLE_COVER ? 'neg' : 'warn') : h('span.faint', null, '—'); } }
      ];
      sec.appendChild(h('div.card', { id: 'stok-replenish' }, repl.length ? U.table(cols, repl, { sortKey: 'lost' }) : U.empty('Gönderilmesi gereken ürün yok.', 'Bütün FBA ürünlerinde stok hedefin üstünde.'),
        h('p.note', null, 'Gönder = 45 × günlük hız − satılabilir − yoldaki. Stok bitince satış durur, sıralama düşer ve stok gelince yaklaşık ' + P.RANK_RECOVERY_DAYS + ' günde toparlanır; bu yüzden kaçacak ciroya toparlanma kaybı eklenir. Amazon’un kendi önerisi planlama raporundan, karşılaştırma için.'),
        h('p.note', null, 'CSV dosyası (sku, qty) Seller Central’da gönderim planı oluştururken kullanılabilir. ', qm('STK-02'), ' ', qm('STK-09'), ' ', qm('STK-10'))));
      body.appendChild(sec);
    }
    function stranded() {
      var sec = U.section('Askıdaki stok (stranded)', 'FBA depoda ama aktif teklifi yok: satılamıyor, ücret yazıyor', qm('STK-14'));
      sec.appendChild(h('div.card', { id: 'stok-stranded' }, strd.length ? U.table([
        { key: 'sku', label: 'Ürün', cell: function (r) { return r.s ? U.skuCell(r.s, { channel: false }) : r.sku; } },
        { key: 'r', label: 'Neden', cell: function (r) { return h('div', null, r.reason, h('div.faint.small', null, r.message)); } },
        { key: 'd', label: 'Askıda', right: true, sort: function (r) { return r.days; }, cell: function (r) { return r.days + ' gün'; } },
        { key: 'q', label: 'Adet', right: true, cell: function (r) { return F.num(r.qty); } },
        { key: 'tl', label: 'Satılamayan ₺', right: true, sort: function (r) { return r.stuckTL; }, cell: function (r) { return h('span', { style: 'font-weight:600' }, F.tl(r.stuckTL)); } },
        { key: 'a', label: 'Önerilen', cell: function (r) { return r.action === 'Relist' ? 'Teklifi yeniden aç' : r.action; } },
        { key: 'ar', label: 'Otomatik removal', right: true, cell: function (r) { return F.date(r.autoRemoval); } },
        { key: 'l', label: '', cell: function () { return h('a', { href: '#/listing' }, 'Listing’e git'); } }
      ], strd, { sortKey: 'tl' }) : U.empty('Askıda stok yok.', ''),
        h('p.note', null, 'Otomatik removal tarihine kadar teklif açılmazsa Amazon stoğu geri gönderir veya imha eder.')));
      body.appendChild(sec);
    }
  }
  root.PAGES = root.PAGES || {};
  root.PAGES.stok = { render: render };
})(typeof self !== 'undefined' ? self : this);
