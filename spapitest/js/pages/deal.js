/* Deal & kupon — live / upcoming / suppressed / ending deals, exact price needed, deal margin, coupon cost and return. */
(function (root) {
  var h = root.DOM.h, qm = root.DOM.qm, U = root.UI;
  var GROUP = { live: ['Canlı', 'pos'], upcoming: ['Yaklaşan', 'accent'], suppressed: ['Bastırılmış', 'neg'], other: ['Diğer', ''] };
  function render(el, ctx) {
    var F = ctx.F, E = ctx.E, P = ctx.P, model = ctx.model, D = E.dealModule(model);
    U.pageHead(el, { title: 'Deal & kupon', what: 'Deal fiyatı referans fiyatın yeterince altında ve son 30 günün en düşük fiyatından düşük değilse deal bastırılır, rozet görünmez. Deal ve kupon trafiği ve dönüşümü artırır ama marjdan yer.',
      range: F.monthName(P.MONTH) + ' · son tam ay', ruleId: 'DL-01' });
    el.appendChild(U.kpis([
      { k: 'Canlı deal', v: String(D.counts.live), s: D.counts.ending + ' tanesi ' + P.DEAL_ENDING_DAYS + ' gün içinde bitiyor', rule: 'DL-01', tone: D.counts.ending ? 'warn' : null },
      { k: 'Yaklaşan deal', v: String(D.counts.upcoming), s: 'hatasız planlanmış', rule: 'DL-01' },
      { k: 'Bastırılmış deal', v: String(D.counts.suppressed), s: 'fiyat izin verilenin üstünde', rule: 'DL-02', tone: D.counts.suppressed ? 'neg' : null },
      { k: 'Kupon maliyeti', v: F.tl(D.couponCost), s: 'indirim + kullanım ücreti, ' + F.monthOnly(P.MONTH), rule: 'DL-04' },
      { k: 'Deal ücretleri', v: F.tl(D.dealFees), s: 'SellerDealPaymentEvent', rule: 'DL-06' }
    ]));
    var s1 = U.section('Deal’ler', D.deals.length + ' deal · Promotions API', qm('DL-01'));
    s1.appendChild(h('div.card', { id: 'deal-list' }, U.table([
      { key: 't', label: 'Deal', cell: function (d) { return h('div', null, h('div', { style: 'font-weight:600' }, d.title), h('div.faint.small', null, d.id + ' · ' + d.items.length + ' ürün')); } },
      { key: 'g', label: 'Durum', cell: function (d) { return h('div.flag-list', null, U.statusChip(GROUP[d.group][0], GROUP[d.group][1]), d.ending ? U.statusChip(d.daysLeft === 0 ? 'bugün bitiyor' : d.daysLeft + ' gün kaldı', 'warn') : null); } },
      { key: 'd', label: 'Tarih', cell: function (d) { return F.dateShort(d.start) + ' – ' + F.dateShort(d.end); } },
      { key: 'p', label: 'İndirim', right: true, cell: function (d) { return '−' + F.pct(E.sumBy(d.items, 'pct') / d.items.length, 0); } },
      { key: 'm', label: 'En düşük deal marjı', right: true, cell: function (d) { var mn = Math.min.apply(null, d.items.map(function (i) { return i.dealMargin; })); return h('span', { class: mn < 0 ? 'neg-text' : '' }, F.tl(mn)); } },
      { key: 'pf', label: 'Performans', right: true, cell: function (d) { return d.perf ? h('span', null, F.num(d.perf.units) + ' adet · ' + F.tl(d.perf.revenue), h('div.faint.small', null, F.num(d.perf.glanceViews) + ' görüntülenme · ' + F.pct(d.perf.conv, 1))) : h('span.faint', null, d.group === 'live' ? '—' : 'başlamadı'); } },
      { key: 'f', label: 'Ücret', right: true, cell: function (d) { return d.fee ? F.tl(d.fee) : (d.upfront ? h('span.faint', null, F.tl(d.upfront) + ' (başlayınca)') : '—'); } },
      { key: 'w', label: 'Uyarı', cell: function (d) {
        var f = [];
        if (d.group === 'suppressed') f.push(U.statusChip('fiyat düzeltilmeli', 'neg'));
        if (d.negItems) f.push(U.statusChip(d.negItems + ' üründe zarar', 'neg'));
        if (d.mfn) f.push(U.statusChip('MFN: etkisi düşük', 'warn'));
        if (d.badgeLost) f.push(U.statusChip('fiyat artışı rozeti siler', 'warn'));
        return f.length ? h('div.flag-list', null, f) : h('span.faint', null, '—'); } }
    ], D.deals), h('p.note', null, 'Performans GET_PROMOTION_PERFORMANCE_REPORT’tan (yalnızca Best Deal ve Lightning Deal). Ücret Finances SellerDealPaymentEvent’ten.')));
    el.appendChild(s1);
    // suppressed detail + items
    var items = [];
    D.deals.forEach(function (d) { d.items.forEach(function (i) { items.push(Object.assign({ deal: d }, i)); }); });
    var sup = items.filter(function (i) { return i.errors.length; });
    var s2 = U.section('Bastırılan deal’ler: gereken fiyat', sup.length + ' ürün', qm('DL-02'));
    s2.appendChild(h('div.card', { id: 'deal-suppressed' }, sup.length ? U.table([
      { key: 'd', label: 'Deal', cell: function (i) { return h('div', null, i.deal.title, h('div.faint.small', null, GROUP[i.deal.status === 'RUNNING' ? 'live' : 'upcoming'][0] + ' olmalıydı')); } },
      { key: 's', label: 'Ürün', cell: function (i) { return U.skuCell(i.s, { sim: true }); } },
      { key: 'l', label: 'Liste fiyatı', right: true, cell: function (i) { return F.price(i.listPrice); } },
      { key: 'dp', label: 'Deal fiyatın', right: true, cell: function (i) { return h('span.neg-text', null, F.price(i.dealPrice)); } },
      { key: 'n', label: 'Olması gereken (en fazla)', right: true, cell: function (i) { return h('span', { style: 'color:var(--accent);font-weight:600' }, F.price(i.needed)); } },
      { key: 'x', label: 'Fark', right: true, cell: function (i) { return F.price(i.dealPrice - i.needed) + ' indir'; } },
      { key: 'm', label: 'Gereken fiyatta marj', right: true, cell: function (i) { var u = E.unitMargin(i.s, { dealPct: 1 - i.needed / i.listPrice }, P); return h('span', { class: u.margin < 0 ? 'neg-text' : '' }, F.tl(u.margin)); } },
      { key: 'r', label: 'Neden', cell: function (i) { return h('span.muted.small', null, i.badgeLost ? 'Liste fiyatı referansın (' + F.price(i.wasPrice) + ') üstüne çıktı; ' : '', i.errors[0].message); } }
    ], sup) : U.empty('Bastırılan deal yok.', ''),
      h('p.note', null, 'En fazla deal fiyatı = min(referans fiyat × ' + F.num(1 - P.DEAL_MIN_DISCOUNT_VS_WAS, 2) + ', son 30 günün en düşük satış fiyatı). Bu TR için dokümanda yazılı bir kural değil, varsayımdır. ', qm('SIM-04'))));
    el.appendChild(s2);
    var s3 = U.section('Deal fiyatında marj', items.length + ' deal ürünü · komisyon deal fiyatından', h('span', null, qm('DL-03'), ' ', qm('MRJ-03')));
    s3.appendChild(h('div.card', null, U.limitedTable([
      { key: 's', label: 'Ürün', sort: function (i) { return i.sku; }, cell: function (i) { return U.skuCell(i.s, { sim: true }); } },
      { key: 'd', label: 'Deal', sort: function (i) { return i.deal.id; }, cell: function (i) { return h('span.muted', null, i.deal.title); } },
      { key: 'l', label: 'Liste', right: true, cell: function (i) { return F.price(i.listPrice); } },
      { key: 'dp', label: 'Deal fiyatı', right: true, sort: function (i) { return i.pct; }, cell: function (i) { return h('span', null, F.price(i.dealPrice), h('div.faint.small', null, '−' + F.pct(i.pct, 0))); } },
      { key: 'lm', label: 'Liste fiyatında marj', right: true, sort: function (i) { return i.listMargin; }, cell: function (i) { return F.tl(i.listMargin); } },
      { key: 'dm', label: 'Deal fiyatında marj', right: true, sort: function (i) { return i.dealMargin; }, cell: function (i) { return h('span', { class: i.dealMargin < 0 ? 'neg-text' : '', style: 'font-weight:600' }, F.tl(i.dealMargin), h('div.faint.small', { style: 'font-weight:400' }, F.pct(i.dealMarginPct))); } },
      { key: 'f', label: '', cell: function (i) { return i.dealMargin < 0 ? U.statusChip('zarar: indirimi azalt', 'neg') : (i.mfn ? U.statusChip('MFN', 'warn') : null); } }
    ], items, 20, { sortKey: 'dm', sortDir: 1 })));
    el.appendChild(s3);
    var s4 = U.section('Kuponlar', D.coupons.length + ' kupon · GET_COUPON_PERFORMANCE_REPORT', qm('DL-04'));
    s4.appendChild(h('div.card', { id: 'deal-coupons' }, U.table([
      { key: 'n', label: 'Kupon', cell: function (c) { return h('div', null, h('div', { style: 'font-weight:600' }, c.name), h('div.faint.small', null, c.id + ' · ' + c.skus.length + ' ürün')); } },
      { key: 'v', label: 'İndirim', right: true, cell: function (c) { return c.type === 'AMOUNT_OFF' ? F.tl(c.value) : '%' + c.value; } },
      { key: 'c', label: 'Kesilen / kullanılan', right: true, cell: function (c) { return h('span', null, F.num(c.clips) + ' / ' + F.num(c.redemptions), h('div.faint.small', null, F.pct(c.redeemRate, 0) + ' kullanım')); } },
      { key: 'b', label: 'Bütçe', right: true, cell: function (c) { return h('span', null, F.pct(c.budgetUsed, 0), h('div.faint.small', null, F.tl(c.budget))); } },
      { key: 'ct', label: 'Maliyet', right: true, cell: function (c) { return h('span', null, F.tl(c.cost), h('div.faint.small', null, F.tl(c.discount) + ' indirim + ' + F.tl(c.fees) + ' ücret')); } },
      { key: 's', label: 'Satış / maliyet', right: true, cell: function (c) { return h('span', null, F.tl(c.sales), h('div.faint.small', null, '×' + F.num(c.salesPerCost, 1))); } },
      { key: 'p', label: 'Kupon başı maliyet / marj', right: true, cell: function (c) { return h('span', { class: c.level === 'neg' ? 'neg-text' : '' }, F.tl(c.costPer) + ' / ' + F.tl(c.preMargin), h('div.faint.small', null, c.share === null ? '' : 'marjın ' + F.pct(c.share, 0) + '’i')); } },
      { key: 'l', label: '', cell: function (c) { return c.level === 'neg' ? U.statusChip('marjdan fazla: kuponu küçült', 'neg') : (c.level === 'warn' ? U.statusChip('marjın yarısından fazlası', 'warn') : U.statusChip('makul', 'pos')); } }
    ], D.coupons), h('p.note', null, 'Kupon başı maliyet ürünün kuponsuz birim marjıyla karşılaştırılır. Marj kupondan küçükse kupon her kullanımda zarar yazar; satış / maliyet oranı yüksek olsa bile.')));
    el.appendChild(s4);
  }
  root.PAGES = root.PAGES || {};
  root.PAGES.deal = { render: render };
})(typeof self !== 'undefined' ? self : this);
