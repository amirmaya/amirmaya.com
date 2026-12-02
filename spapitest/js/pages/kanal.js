/* Kanal & Prime — FBA / SF / MFN mix, Prime share, Prime vs MFN conversion, move-to-Prime candidates, MFN deals. */
(function (root) {
  var h = root.DOM.h, qm = root.DOM.qm, U = root.UI;
  var NAMES = { FBA: 'FBA (Amazon gönderir)', SF: 'Seller Flex (sen gönderirsin, Prime)', MFN: 'MFN (sen gönderirsin, Prime yok)' };
  function render(el, ctx) {
    var F = ctx.F, E = ctx.E, P = ctx.P, model = ctx.model, M = P.MONTH, C = E.channelModule(model), pm = C.prime;
    U.pageHead(el, { title: 'Kanal & Prime', what: 'FBA ve Seller Flex teklifleri Prime rozeti taşır: Prime filtresinde görünür, teslimat sözü hızlıdır, kutuda avantajlıdır ve daha çok satar. MFN tekliflerde bunların hiçbiri yok.',
      range: F.monthName(P.MONTH) + ' · son tam ay', ruleId: 'CH-02' });
    el.appendChild(U.kpis([
      { k: 'Prime payı (adet)', v: F.pct(C.primeUnitShare), s: 'ciroda ' + F.pct(C.primeGmsShare) + ' · ürünlerin ' + F.pct(C.primeSkuShare, 0) + '’i', rule: 'CH-02' },
      { k: 'Dönüşüm, Prime', v: F.pct(pm.cvrPrime, 1), s: F.num(pm.sessionsPrime) + ' oturum', rule: 'CH-02' },
      { k: 'Dönüşüm, MFN', v: F.pct(pm.cvrMfn, 1), s: F.num(pm.sessionsMfn) + ' oturum', rule: 'CH-02' },
      { k: 'Prime çarpanı', v: '×' + F.num(pm.multiplier, 2), s: pm.fromData ? 'senin verinden' : 'yedek değer (veri az)', rule: 'CH-03' },
      { k: 'Prime’a taşınacak', v: C.candidates.length + ' ürün', s: '+' + F.num(C.candUnits, 0) + ' adet, ' + F.tlSigned(C.candProfit) + ' kâr / ay', rule: 'CH-04', tone: 'pos' }
    ]));
    var s1 = U.section('Kanal karışımı', F.monthOnly(M) + ' · Sales & Traffic', qm('CH-01'));
    var T = C.total;
    s1.appendChild(h('div.card', { id: 'ch-mix' }, U.table([
      { key: 'c', label: 'Kanal', cell: function (x) { return h('div', null, h('div', { style: 'font-weight:600' }, NAMES[x.channel]), h('div.faint.small', null, x.channel === 'MFN' ? 'Prime rozeti yok' : 'Prime rozeti var')); } },
      { key: 'n', label: 'Ürün', right: true, cell: function (x) { return F.num(x.skus); } },
      { key: 's', label: 'Oturum', right: true, cell: function (x) { return F.num(x.sessions); } },
      { key: 'u', label: 'Adet', right: true, cell: function (x) { return h('span', null, F.num(x.units), h('div.faint.small', null, F.pct(T.units ? x.units / T.units : 0))); } },
      { key: 'g', label: 'Ciro', right: true, cell: function (x) { return h('span', null, F.tl(x.gms), h('div.faint.small', null, F.pct(T.gms ? x.gms / T.gms : 0))); } },
      { key: 'cv', label: 'Dönüşüm', right: true, cell: function (x) { return h('span', { style: 'font-weight:600' }, F.pct(x.cvr, 1)); } }
    ], C.mix), root.CHART.bars(C.mix.map(function (x) { return { label: x.channel + ' dönüşüm', value: x.cvr, text: F.pct(x.cvr, 1) }; }), true),
      h('p.note', null, 'SP-API teklif yanıtında Seller Flex için ayrı alan yok: Prime rozetli ve Amazon’un göndermediği teklif SF sayılır (çıkarım). Amazon’un kendi raporlarında SF, FBA ile aynı Prime grubundadır.')));
    el.appendChild(s1);
    var s2 = U.section('Prime’a taşı (FBA veya Seller Flex)', C.candidates.length + ' MFN ürün satıyor', qm('CH-04'));
    s2.appendChild(h('div.card', null, root.DOM.chain(['MFN', 'Prime rozeti yok', 'Prime filtresinde görünmüyor, teslimat sözü yavaş', 'dönüşüm ' + F.pct(pm.cvrMfn, 1) + ' (Prime ürünlerinde ' + F.pct(pm.cvrPrime, 1) + ')',
      'FBA’ya taşıyınca aynı oturumla ×' + F.num(pm.multiplier, 2) + ' adet']), h('div', { style: 'margin-top:16px' }, C.candidates.length ? U.table([
      { key: 'sku', label: 'Ürün', sort: function (r) { return r.sku; }, cell: function (r) { return U.skuCell(r.s, { channel: false }); } },
      { key: 'u', label: F.monthOnly(M) + ' adet', right: true, sort: function (r) { return r.units; }, cell: function (r) { return F.num(r.units); } },
      { key: 'cv', label: 'Dönüşüm', right: true, sort: function (r) { return r.cvr; }, cell: function (r) { return F.pct(r.cvr, 1); } },
      { key: 'up', label: 'Ek adet / ay', right: true, sort: function (r) { return r.upUnits; }, cell: function (r) { return '+' + F.num(r.upUnits, 0); } },
      { key: 'ut', label: 'Ek ciro / ay', right: true, sort: function (r) { return r.upTL; }, cell: function (r) { return F.tl(r.upTL); } },
      { key: 'mn', label: 'Marj şimdi', right: true, cell: function (r) { return h('span', null, F.tl(r.marginNow), h('div.faint.small', null, 'kendi kargon dahil')); } },
      { key: 'mf', label: 'Marj FBA ile', right: true, cell: function (r) { return h('span', null, F.tl(r.marginFba), h('div.faint.small', null, 'FBA ücreti ' + F.tl(r.fbaFee))); } },
      { key: 'p', label: 'Kâr etkisi / ay', right: true, sort: function (r) { return r.profit; }, cell: function (r) { return h('span', { class: r.profit < 0 ? 'neg-text' : 'pos-text', style: 'font-weight:600' }, F.tlSigned(r.profit)); } }
    ], C.candidates, { sortKey: 'p' }) : U.empty('Satan MFN ürün yok.', '')),
      h('p.note', null, 'FBA ücreti boyut sınıfına göre tahmini (örnek oran). Seller Flex’te kargo sende kalır ama Prime rozeti aynı etkiyi verir.')));
    el.appendChild(s2);
    var s3 = U.section('MFN ürünle deal', 'deal rozeti Prime tekliflerde güçlüdür', qm('CH-05'));
    s3.appendChild(h('div.card', null, C.mfnDeals.length ? h('div.mini-list', null, C.mfnDeals.map(function (d) {
      return h('div', null, h('span', null, U.skuCell(d.s, { channel: false })), h('span', null, U.statusChip('Deal etkisi düşük, Prime’a taşı', 'warn'), h('div.faint.small', { style: 'text-align:right;margin-top:4px' }, d.title)));
    })) : U.empty('MFN ürünlerde deal yok.', ''),
      h('p.note', null, 'Prime Exclusive Discount yalnızca Prime rozetli tekliflerde açılabilir: MFN ürün bu indirime giremez. Simülatörde deal rozeti etkisi Prime’da ×' + F.num(P.DEAL_BADGE_PRIME, 2) + ', MFN’de ×' + F.num(P.DEAL_BADGE_MFN, 2) + ' alınır.')));
    el.appendChild(s3);
  }
  root.PAGES = root.PAGES || {};
  root.PAGES.kanal = { render: render };
})(typeof self !== 'undefined' ? self : this);
