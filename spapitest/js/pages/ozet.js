/* Özet — three questions in order: Bu ay ne kazandım? Nerede para kaybediyorum? Bugün ne yapmalıyım? */
(function (root) {
  var h = root.DOM.h, qm = root.DOM.qm, delta = root.DOM.delta;
  function render(el, ctx) {
    var F = ctx.F, E = ctx.E, P = ctx.P, model = ctx.model;
    var cur = E.pnl(model, P.MONTH), prev = E.pnl(model, P.PREV_MONTH), T = cur.totals, T0 = prev.totals;
    var mName = F.monthOnly(P.MONTH), pName = F.monthOnly(P.PREV_MONTH);

    el.appendChild(h('div.page-head', null, h('div.faint.small', null, F.monthName(P.MONTH) + ' · son tam ay · ' + pName + ' ile karşılaştırma')));
    var leaks = E.leaks(model), total = leaks.reduce(function (t, b) { return t + b.tl; }, 0), maxL = leaks.length ? leaks[0].tl : 1;
    var acts = E.topActions(model), alerts = E.healthAlerts(model);
    function jump(q) { return function () { var t = el.querySelector('[data-q="' + q + '"]'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; }
    function sum(q, label, value, sub) {
      return h('button.summary-item', { type: 'button', onclick: jump(q), 'data-summary': q },
        h('div.k', null, q + ' · ' + label), h('div.v', null, value), h('div.s', null, sub));
    }
    el.appendChild(h('div.summary', null,
      sum('1', 'Bu ay ne kazandım?', F.tl(T.net), 'net kâr · marj ' + F.pct(T.netMargin) + ' · ' + pName + '’e göre ' + F.tlSigned(T.net - T0.net)),
      sum('2', 'Nerede para kaybediyorum?', F.tl(total) + ' / ay', leaks.length ? 'en büyüğü: ' + leaks[0].label.toLowerCase() + ' (' + F.tl(leaks[0].tl) + ')' : 'kayıp bulunmadı'),
      sum('3', 'Bugün ne yapmalıyım?', acts.length ? F.tlSigned(acts[0].profitTL) + ' / ay' : '—', acts.length ? 'ilk iş: ' + acts[0].title : 'aksiyon yok')));

    // ---------- 1. Bu ay ne kazandım?
    var s1 = h('section.section', { 'data-q': '1' });
    s1.appendChild(h('div.section-head', null, h('h2', null, 'Bu ay ne kazandım?'), h('span.meta', null, mName + ' kâr-zarar')));
    var defaults = model.list.filter(function (s) { return s.cogsSource === 'varsayılan'; }).length;
    if (defaults > 0) {
      s1.appendChild(h('div.info', null, h('span.dot'),
        h('span', null, 'Ürün maliyeti ' + defaults + ' SKU’da varsayılan: KDV hariç fiyatın ' + F.pct(ctx.inputs.defaultCogsPct, 0) + '’i. Kendi maliyetini girersen kâr kesinleşir.'),
        h('span.spacer'), h('button.btn.link', { type: 'button', id: 'cogs-hint', onclick: function () { ctx.openInputs(); } }, 'Maliyetlerimi gir')));
    }
    var dNet = T.net - T0.net;
    var hero = h('div', null,
      h('div.hero-label', null, 'Net kâr', qm('PNL-13')),
      h('div.hero-num', { id: 'net-profit' }, F.tl(T.net)),
      h('div.hero-meta', null, h('span', null, 'Net marj ' + F.pct(T.netMargin)), delta(dNet, F.tlSigned(dNet) + ' ' + pName + '’e göre')));
    function kv(label, rule, value, sub) {
      return h('div.kpi-row', null, h('div.k', null, label, qm(rule)), h('div.v', null, value, sub || null));
    }
    var dSales = T0.sales ? T.sales / T0.sales - 1 : 0;
    var kpis = h('div.kpi-list', null,
      kv('Ürün satışı', 'PNL-01', F.tl(T.sales), delta(dSales, F.pctSigned(dSales))),
      kv('Efektif komisyon', 'PNL-03', F.pct(T.effCommissionRate), h('span.faint.small', { style: 'margin-left:6px;font-weight:400' }, F.tl(-T.commission))),
      kv('Reklam', 'PNL-07', F.tl(-T.ads), h('span.faint.small', { style: 'margin-left:6px;font-weight:400' }, 'satışın ' + F.pct(T.adsShare))),
      kv('Kargo + FBA / adet', 'PNL-04', F.tl(T.fulfilPerUnit), h('span.faint.small', { style: 'margin-left:6px;font-weight:400' }, F.num(T.units) + ' adet')));
    var top = h('div.grid', { style: 'grid-template-columns:minmax(0,1fr) 340px;gap:48px;align-items:start' }, hero, kpis);
    var L = T, wfRows = [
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
    var pnlCard = h('div.card', null, top, h('div.divider'),
      h('div.row', { style: 'margin-bottom:12px' }, h('div.card-title', null, 'Satıştan net kâra'), h('span.faint.small', null, 'yüzdeler ürün satışına göre')),
      root.CHART.waterfall(wfRows, L.sales, function (v) { return F.tl(v); }, function (x) { return F.pct(Math.abs(x)); }));

    // settlement
    var setRows = model.settlement.slice().sort(function (a, b) { return a.deposit < b.deposit ? 1 : -1; });
    var novDep = setRows.filter(function (r) { return r.deposit.slice(0, 7) === P.MONTH; });
    var setCard = h('div.card', null,
      h('div.card-title', null, 'Hesabına yatan', qm('PNL-14')),
      h('div.card-sub', null, 'Amazon’un iki haftada bir yaptığı ödemeler'),
      h('div.kpi', { style: 'margin-top:20px' }, h('div.k', null, mName + '’da yatan'), h('div.v', null, F.tl(novDep.reduce(function (t, r) { return t + r.total; }, 0)))),
      h('table.tbl', { style: 'margin-top:16px' }, h('tbody', null, setRows.map(function (r) {
        return h('tr', null, h('td', null, h('div', null, F.dateShort(r.start) + ' – ' + F.dateShort(r.end)), h('div.faint.small', null, 'yatış ' + F.date(r.deposit))), h('td.r', null, F.tl(r.total)));
      }))),
      h('p.faint.small', { style: 'margin-top:12px' }, F.dateShort('2026-11-26') + ' – 30 Kas dönemi henüz yatmadı. Reklam faturası ödemeden düşülür; yatan tutar kâr değildir (ürün maliyeti ve kargo içinde değil).'),
      h('div', { style: 'margin-top:8px' }, h('span.chip', null, 'Settlement raporu V2')));
    s1.appendChild(h('div.grid', { style: 'grid-template-columns:minmax(0,1fr) 300px;align-items:start' }, pnlCard, setCard));

    // funnel strip
    var fu = E.funnel(model);
    var steps = fu.steps.map(function (st, i) {
      var v = st.key === 'conversion' ? F.pct(st.value, 2) : (st.key === 'gms' ? F.tlShort(st.value) : F.num(st.value));
      var d = st.pp ? delta(st.delta, F.ppSigned(st.delta)) : delta(st.delta, F.pctSigned(st.delta));
      return h('div.funnel-step', null, i ? h('span.arrow', { 'aria-hidden': 'true' }, '›') : null,
        h('div.k', null, st.label, st.adsApi ? h('span.chip.ads', null, 'Ads API · ayrı yetki') : null),
        h('div.v', null, v), h('div', null, d, h('span.faint.small', { style: 'margin-left:6px' }, pName + '’e göre')));
    });
    var conv = fu.steps[2], sess = fu.steps[1];
    var note = conv.delta < 0
      ? 'Oturum ' + F.pct(Math.abs(sess.delta)) + (sess.delta >= 0 ? ' arttı' : ' azaldı') + ', dönüşüm ' + F.num(Math.abs(conv.delta) * 100, 1) + ' puan düştü: trafik geliyor, sayfa daha az satıyor. Kutu kaybı ve stok bitişi dönüşümü aşağı çekiyor (aşağıda).'
      : 'Oturum ve dönüşüm birlikte arttı.';
    s1.appendChild(h('div.card', { style: 'margin-top:16px' },
      h('div.row', { style: 'margin-bottom:16px' }, h('div.card-title', null, 'Ciro zinciri', qm('FUN-01')), h('span.faint.small', null, 'ciro = trafik × dönüşüm × fiyat; sen yalnızca girdileri değiştirebilirsin')),
      h('div.funnel', null, steps), h('div.funnel-note', null, note)));
    el.appendChild(s1);

    // ---------- 2. Nerede para kaybediyorum?
    var s2 = h('section.section', { 'data-q': '2' });
    s2.appendChild(h('div.section-head', null, h('h2', null, 'Nerede para kaybediyorum?'), h('span.meta', null, 'tahmini ' + F.tl(total) + ' / ay'), h('span.right', null, qm('LEAK-01'))));
    s2.appendChild(h('div.card', null, h('div.leaks', null, leaks.map(function (b, i) {
      return h('div.leak', { 'data-leak': b.id }, h('div.rank', null, String(i + 1)),
        h('div', null, h('div.t', null, b.label, b.adsApi ? h('span.chip.ads', null, 'Ads API') : null), h('div.d', null, b.detail)),
        root.CHART.meter(b.tl / maxL),
        h('div.v', null, F.tl(b.tl), h('small', null, '/ ay · ', root.MODULES.href(b.page) ? [h('a', { href: b.page, 'data-leak-link': b.id }, 'detay'), ' · '] : null, h('a', { href: '#/kurallar#' + b.ruleIds[b.ruleIds.length - 1] }, 'nasıl hesaplandı'))));
    }))));
    el.appendChild(s2);

    // ---------- 3. Bugün ne yapmalıyım?
    var s3 = h('section.section', { 'data-q': '3' });
    s3.appendChild(h('div.section-head', null, h('h2', null, 'Bugün ne yapmalıyım?'), h('span.meta', null, 'tahmini aylık kâr etkisine göre sıralı'), h('span.right', null, qm('AKS-00'))));
    var list = h('div.actions');
    function appliedControl(a) {
      var S = root.ACTION_STORE, box = h('span', { class: 'applied-ctl', 'data-applied': a.id });
      function draw() {
        root.DOM.clear(box);
        if (S.has(a.id)) box.append(h('span.applied', null, 'Uygulandı · ', h('a', { href: '#/aksiyonlar' }, 'geçmişte gör')));
        else box.append(h('button.btn.link', { type: 'button', onclick: function () { S.mark(ctx, a); draw(); } }, 'Uygulandı olarak işaretle'));
      }
      draw();
      return box;
    }
    acts.forEach(function (a) {
      list.appendChild(h('div.action', { 'data-rule': a.rule },
        h('div', null, h('span.chip.lever', null, a.lever)),
        h('div', null, h('div.t', null, a.title), root.DOM.chain(a.chain),
          h('div.links', null, a.simulator && root.MODULES.isEnabled('simulator') ? h('a', { href: a.link }, 'Simülatörde dene') : null,
            root.MODULES.href(a.page) ? h('a', { href: a.page, 'data-action-link': a.id }, 'Detayı gör') : null,
            h('a', { href: '#/kurallar#' + a.rule, class: 'faint' }, 'Kural ' + a.rule), a.adsApi ? h('span.chip.ads', null, 'Ads API · ayrı yetki') : null,
            appliedControl(a))),
        h('div.impact', null, h('div.big', null, F.tlSigned(a.profitTL)), h('div.lbl', null, 'kâr etkisi / ay'),
          h('div.nat', null, a.naturalLabel + ': ' + (a.naturalIsPrice ? F.tl(a.naturalTL) : F.tl(Math.abs(a.naturalTL)))))));
    });
    alerts.forEach(function (a) {
      list.appendChild(h('div.action', { 'data-rule': a.rule },
        h('div', null, h('span.chip.lever', null, a.lever)),
        h('div', null, h('div.t', null, h('span.dot.warn', { style: 'margin-right:8px' }), a.title), root.DOM.chain(a.chain),
          h('div.links', null, root.MODULES.href(a.page) ? h('a', { href: a.page }, 'Detayı gör') : null, h('a', { href: a.link, class: 'faint' }, 'Kural ' + a.rule))),
        h('div.impact', null, h('div.lbl', null, 'risk uyarısı'), h('div.nat', null, '₺ etkisi hesaplanmadı'))));
    });
    s3.appendChild(h('div.card', null, list,
      h('p.faint.small', { style: 'margin-top:16px' }, 'Toplam ' + E.actions(model).length + ' aksiyon bulundu; burada en yüksek kâr etkili ' + acts.length + ' tanesi var. Her aksiyon bir kuraldan gelir, AI kullanılmaz.')));
    el.appendChild(s3);
  }
  root.PAGES = root.PAGES || {};
  root.PAGES.ozet = { render: render };
})(typeof self !== 'undefined' ? self : this);
