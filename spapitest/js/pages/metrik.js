/* Metrik etkisi (#/metrik) — 7/14/30/90-day timeline with event markers (MET-08), one-sentence summary (MET-09), exact GMS and
   units bridges with companion drivers (MET-03/04/05), driver table (MET-06), correlation matrix on daily changes + scatter (MET-07).
   State (period, grain, chosen metrics, table view, scatter pair) lives in the page and redraws in place. */
(function (root) {
  var h = root.DOM.h, qm = root.DOM.qm, delta = root.DOM.delta, U = root.UI, MT = root.METRICS, TL = root.TIMELINE, C = root.CHART;
  var state = { n: 30, grain: 'day', metrics: ['gms', 'gv', 'cvr'], table: false, pair: ['gms', 'gv'] };
  function fmtFor(F, fmt) {
    if (fmt === 'tl') return function (v) { return F.tlShort(v); };
    if (fmt === 'int') return function (v) { return F.num(v, 0); };
    if (fmt === 'pct') return function (v) { return '%' + F.num(v, 1); };
    if (fmt === 'pct100') return function (v) { return '%' + F.num(v, 0); };
    if (fmt === 'x') return function (v) { return F.num(v, 1) + 'x'; };
    return function (v) { return F.price(v); };
  }
  function dFmt(F, m, d) {   // signed delta in the metric's unit
    if (d === null) return '—';
    if (m.fmt === 'tl') return F.tlSigned(d);
    if (m.fmt === 'pct' || m.fmt === 'pct100') return (d >= 0 ? '+' : '−') + F.num(Math.abs(d), 1) + ' puan';
    if (m.fmt === 'x') return (d >= 0 ? '+' : '−') + F.num(Math.abs(d), 1) + 'x';
    if (m.fmt === 'price') return (d >= 0 ? '+' : '−') + F.price(Math.abs(d));
    return (d >= 0 ? '+' : '−') + F.num(Math.abs(d), 0);
  }
  function pills(items, active, onPick, attr) {
    return h('div.pills.tight', null, items.map(function (it) {
      var a = { type: 'button', class: 'pill' + (active.indexOf(it.id) >= 0 ? ' active' : ''), onclick: function () { onPick(it.id); } }; a[attr] = it.id;
      return h('button', a, it.label);
    }));
  }
  function render(el, ctx) {
    var F = ctx.F, model = ctx.model, P = ctx.P;
    function draw() {
      root.DOM.clear(el);
      var A = MT.analyze(model, state.n), S = MT.series(model);
      if (!A) { el.appendChild(U.empty('Günlük seri yok (metric_series).', '')); return; }
      var rg = A.ranges, T = A.totals;
      U.pageHead(el, { title: 'Metrik etkisi', what: 'Metriklerin son 90 gündeki hareketi, olayların zaman çizelgesi, GMS farkının tam ayrışımı ve metriklerin birlikte hareketi. Her sayı aynı günlük seriden gelir; AI yok.',
        range: 'son ' + rg.n + ' gün · ' + (rg.prevDays ? 'önceki ' + rg.prevDays + ' güne göre' : 'karşılaştırma yok'), ruleId: 'MET-01',
        right: h('div.row', { id: 'met-controls' }, pills(MT.WINDOWS.map(function (n) { return { id: String(n), label: n + ' gün' }; }), [String(state.n)], function (id) { state.n = +id; draw(); }, 'data-n'),
          pills([{ id: 'day', label: 'Günlük' }, { id: 'week', label: 'Haftalık' }], [state.grain], function (id) { state.grain = id; draw(); }, 'data-grain')) });
      // ---------- summary strip: big GMS numeral + sentence
      var g = T.gms, strip = h('div.card.met-summary', { id: 'met-summary' },
        h('div.met-big', null, h('div.card-cap', null, 'Net sipariş (GMS) · son ' + rg.n + ' gün', qm('MET-02')), C.numeral(F.tlShort(g.cur), '', 44),
          h('div.hero-meta', null, g.delta === null ? h('span.faint', null, 'önceki dönem yok') : delta(g.delta, F.tlSigned(g.delta) + (g.pct !== null ? ' · ' + F.pctSigned(g.pct) : '') + ' önceki ' + rg.n + ' güne göre'))),
        h('div.met-sentence', null, h('div.card-cap', null, 'Tek cümle', qm('MET-09')), h('p', { id: 'met-sentence' }, A.summary),
          h('div.met-mini', null, ['units', 'gv', 'cvr', 'asp', 'bb_pct', 'active_asins'].map(function (id) {
            var m = MT.BY[id], t = T[id], f = fmtFor(F, m.fmt);
            return h('div.met-mini-item', { 'data-metric': id }, h('div.k', null, m.label), h('div.v', null, t.cur === null ? '—' : f(t.cur)), h('div.d', { class: 'd ' + (t.delta === null ? '' : (t.delta >= 0 ? 'pos' : 'neg')) }, t.pct === null ? dFmt(F, m, t.delta) : F.pctSigned(t.pct)));
          }))));
      el.appendChild(strip);
      // ---------- timeline
      var sec = U.section('Zaman çizelgesi', 'çizgi = mevcut dönem, kesikli = önceki dönem aynı gün; eksendeki baklavalar olaylar', h('span', null, qm('MET-08'), ' ', h('button.btn', { type: 'button', id: 'met-table-toggle', 'aria-pressed': state.table ? 'true' : 'false', onclick: function () { state.table = !state.table; draw(); } }, state.table ? 'Grafiğe dön' : 'Tablo görünümü')));
      sec.appendChild(pills(MT.METRICS.map(function (m) { return { id: m.id, label: m.label + (m.ads ? ' · Ads API' : '') }; }), state.metrics, function (id) {
        var i = state.metrics.indexOf(id); if (i >= 0) { if (state.metrics.length > 1) state.metrics.splice(i, 1); } else { state.metrics.push(id); if (state.metrics.length > 3) state.metrics.shift(); } draw();
      }, 'data-metric'));
      var weekly = state.grain === 'week', days, prevDays, ser, events;
      if (weekly) {
        var wk = MT.weekly(S, 'gms', rg.cur); days = wk.days; prevDays = rg.prevDays ? MT.weekly(S, 'gms', rg.prev).days : null;
        ser = state.metrics.map(function (id) { var m = MT.BY[id]; return { id: id, label: m.label, values: MT.weekly(S, id, rg.cur).values, prev: rg.prevDays ? MT.weekly(S, id, rg.prev).values : null, fmt: fmtFor(F, m.fmt), kind: /deal|ad_spend|ad_ops/.test(id) ? 'bar' : 'line' }; });
        events = A.events.map(function (e) { return Object.assign({}, e, { i: Math.floor(e.i / 7) }); });
      } else {
        days = A.days; prevDays = rg.prevDays ? A.prevDays : null;
        ser = state.metrics.map(function (id) { var m = MT.BY[id]; return { id: id, label: m.label, values: MT.daily(S, id, rg.cur), prev: rg.prevDays ? MT.daily(S, id, rg.prev) : null, fmt: fmtFor(F, m.fmt), kind: /deal|ad_spend|ad_ops/.test(id) ? 'bar' : 'line' }; });
        events = A.events;
      }
      var card = h('div.card.met-chart-card', { id: 'met-chart' });
      card.appendChild(state.table ? TL.table(days, ser, prevDays) : TL.chart({ days: days, prevDays: prevDays, series: ser, events: events, width: 1040 }));
      card.appendChild(h('div.met-events', null, h('div.card-cap', null, 'Olaylar · ' + A.events.length), A.events.length ? h('div.met-event-list', null, A.events.map(function (e) {
        return h('div.met-event', { 'data-kind': e.kind }, h('span.tl-event-dot', { class: 'tl-event-dot ' + e.kind }), h('span.faint.small', null, F.dateShort(e.date)), h('span.chip.small', null, e.kindLabel), h('span', null, e.label), h('span.faint.small', null, e.skus.length + ' SKU'));
      })) : U.empty('Bu pencerede olay yok.', 'Pencereyi genişlet.')));
      sec.appendChild(card);
      el.appendChild(sec);
      // ---------- bridges + companions
      var B = A.bridge, bsec = U.section('GMS köprüsü', 'GMS = adet × ortalama fiyat; adet = oturum × dönüşüm; bacaklar farkı tam toplar; yukarıdaki GMS rakamıyla aynı seri', h('span', null, qm('MET-03'), ' ', qm('MET-04')));
      var grid = h('div.grid.grid-7-5', { id: 'met-bridge' });
      if (B.gms.noPrev) grid.appendChild(h('div.card', null, U.empty('90 günlük pencerede önceki dönem yok.', '7, 14 veya 30 gün seç.')));
      else {
        var gb = B.gms, ub = B.units, scale = Math.max(gb.prev, gb.cur, 1);
        grid.appendChild(h('div.card', null,
          h('div.card-cap', null, 'GMS köprüsü (net sipariş)', qm('MET-03'), h('span.right', null, 'kalan 0')),
          C.waterfall([
            { label: 'Önceki ' + rg.n + ' gün', value: gb.prev, kind: 'base' },
            { label: 'Adet etkisi (' + F.num(ub.prev, 0) + ' → ' + F.num(ub.cur, 0) + ')', value: gb.rounded.unitsEffect, kind: gb.rounded.unitsEffect < 0 ? 'minus' : 'add' },
            { label: 'Fiyat / karışım etkisi (' + F.price(gb.asp0) + ' → ' + F.price(gb.asp1) + ')', value: gb.rounded.aspEffect, kind: gb.rounded.aspEffect < 0 ? 'minus' : 'add' },
            { label: 'Son ' + rg.n + ' gün', value: gb.cur, kind: 'total' }
          ], scale, function (v) { return F.tlShort(v); }, function (p) { return F.pctSigned(p); }),
          h('div.divider'),
          h('div.card-cap', null, 'Adet köprüsü', qm('MET-04')),
          C.waterfall([
            { label: 'Önceki adet', value: ub.prev, kind: 'base' },
            { label: 'Trafik etkisi (GV ' + F.num(T.gv.prev, 0) + ' → ' + F.num(T.gv.cur, 0) + ')', value: ub.rounded.gvEffect, kind: ub.rounded.gvEffect < 0 ? 'minus' : 'add' },
            { label: 'Dönüşüm etkisi (%' + F.num(ub.cvr0 * 100, 2) + ' → %' + F.num(ub.cvr1 * 100, 2) + ')', value: ub.rounded.cvrEffect, kind: ub.rounded.cvrEffect < 0 ? 'minus' : 'add' },
            { label: 'Son adet', value: ub.cur, kind: 'total' }
          ], Math.max(ub.prev, ub.cur, 1), function (v) { return F.num(v, 0); }, function (p) { return F.pctSigned(p); }),
          h('p.note', null, 'İki dönem simetrik ayrışım: Δ = Δa × (b₀ + b₁)/2 + Δb × (a₀ + a₁)/2. Yuvarlama kalanı büyük bacağa yazılır, bacaklar her zaman farkı tam verir.')));
        grid.appendChild(h('div.card', { id: 'met-companions' }, h('div.card-cap', null, 'Eşlik eden sürücüler', qm('MET-05'), h('span.right', null, 'köprüye eklenmez, örtüşür')),
          h('div.met-comp', null, A.companions.map(function (c) {
            var m = MT.BY[c.id], f = fmtFor(F, m.fmt);
            return h('div.met-comp-row', { 'data-metric': c.id }, h('div', null, h('div.t', null, c.label, c.ads ? h('span.chip.ads', null, 'Ads API') : null), h('div.faint.small', null, (c.prev === null ? '—' : f(c.prev)) + ' → ' + (c.cur === null ? '—' : f(c.cur)) + ' · ' + c.skus + ' SKU etkilendi')),
              h('div.v', { class: 'v ' + (c.delta === null ? '' : (c.delta >= 0 ? 'pos' : 'neg')) }, dFmt(F, m, c.delta)));
          })),
          h('p.note', null, 'Buy box, seçki, deal ve reklam GMS’yi trafik ve dönüşüm üzerinden etkiler; köprüye ayrı bacak olarak eklenirse çift sayılır.')));
      }
      bsec.appendChild(grid); el.appendChild(bsec);
      // ---------- driver table
      var dsec = U.section('Sürücü tablosu', 'metrik başına dönem değeri, fark, GMS ile korelasyon ve arkasındaki 3 ürün', qm('MET-06'));
      dsec.appendChild(h('div.card', { id: 'met-drivers' }, U.table([
        { key: 'm', label: 'Metrik', sort: function (r) { return r.label; }, cell: function (r) { return h('div', null, h('div', null, r.label, r.ads ? h('span.chip.ads', { style: 'margin-left:6px' }, 'Ads API') : null), h('div.faint.small', null, MT.BY[r.id].desc || '')); } },
        { key: 'c', label: 'Son ' + rg.n + ' gün', right: true, sort: function (r) { return r.cur || 0; }, cell: function (r) { return r.cur === null ? '—' : fmtFor(F, r.fmt)(r.cur); } },
        { key: 'p', label: 'Önceki', right: true, sort: function (r) { return r.prev || 0; }, cell: function (r) { return h('span.faint', null, r.prev === null ? '—' : fmtFor(F, r.fmt)(r.prev)); } },
        { key: 'd', label: 'Fark', right: true, sort: function (r) { return r.delta || 0; }, cell: function (r) { return h('span', { class: r.delta === null ? 'faint' : (r.delta < 0 ? 'neg-text' : '') }, dFmt(F, MT.BY[r.id], r.delta)); } },
        { key: 'pc', label: '% fark', right: true, sort: function (r) { return Math.abs(r.pct || 0); }, cell: function (r) { return r.pct === null ? h('span.faint', null, '—') : delta(r.pct, F.pctSigned(r.pct)); } },
        { key: 'r', label: 'r (GMS ile)', right: true, sort: function (r) { return r.r === null ? -2 : r.r; }, cell: function (r) { return r.r === null ? h('span.faint', { title: 'yeterli veri yok (n = ' + r.n + ' < ' + P.CORR_MIN_N + ')' }, 'yeterli veri yok') : h('span', { class: Math.abs(r.r) >= 0.5 ? '' : 'faint' }, (r.r >= 0 ? '+' : '−') + F.num(Math.abs(r.r), 2)); } },
        { key: 's', label: 'Arkasındaki ürünler', cell: function (r) { return r.topSkus.length ? h('div.met-skus', null, r.topSkus.map(function (t) { return h('span.chip.small', { title: t.s ? t.s.title : t.sku }, t.sku, ' ', h('span.faint', null, dFmt(F, MT.BY[r.id], t.delta))); })) : h('span.faint', null, '—'); } }
      ], A.drivers, { sortKey: 'pc' }), h('p.note', null, 'r = günlük DEĞİŞİMLER üzerinden Pearson; birlikte hareket, nedensellik değil. Ürün farkı metriğin kendi birimindedir.')));
      el.appendChild(dsec);
      // ---------- correlation matrix + scatter
      var CR = A.correlation, csec = U.section('Korelasyon matrisi', 'birlikte hareket, nedensellik değil · günlük değişimler · en az ' + P.CORR_MIN_N + ' gözlem', qm('MET-07'));
      var ids = CR.ids, tbl = h('table.corr', { id: 'met-corr', role: 'grid', 'aria-label': 'Korelasyon matrisi; hücreye tıkla, saçılım açılır' });
      tbl.appendChild(h('thead', null, h('tr', null, h('th'), ids.map(function (id) { return h('th', { scope: 'col', title: MT.BY[id].label }, MT.BY[id].label.replace(/ \(.*\)/, '')); }))));
      tbl.appendChild(h('tbody', null, ids.map(function (a, i) {
        return h('tr', null, h('th', { scope: 'row' }, MT.BY[a].label.replace(/ \(.*\)/, '')), ids.map(function (b, j) {
          var c = CR.cells[i][j], sel = (state.pair[0] === a && state.pair[1] === b);
          if (i === j) return h('td.corr-self', null, '—');
          if (c.r === null) return h('td.corr-na', { title: 'yeterli veri yok (n = ' + c.n + ')' }, h('span.faint', null, 'n<' + P.CORR_MIN_N));
          var tone = c.r >= 0 ? 'pos' : 'neg', alpha = Math.min(1, Math.abs(c.r)).toFixed(2);
          return h('td', null, h('button.corr-cell', { type: 'button', class: 'corr-cell ' + tone + (sel ? ' sel' : ''), style: '--a:' + alpha, 'data-a': a, 'data-b': b, 'aria-label': MT.BY[a].label + ' ile ' + MT.BY[b].label + ': r ' + (c.r >= 0 ? '+' : '−') + F.num(Math.abs(c.r), 2) + ', ' + c.n + ' gözlem', 'aria-pressed': sel ? 'true' : 'false',
            onclick: function () { state.pair = [a, b]; draw(); } }, (c.r >= 0 ? '+' : '−') + F.num(Math.abs(c.r), 2)));
        }));
      })));
      var pa = MT.BY[state.pair[0]], pb = MT.BY[state.pair[1]], sc = MT.scatter(S, rg, state.pair[0], state.pair[1]);
      csec.appendChild(h('div.grid.grid-8-4', null, h('div.card.corr-card', null, h('div.tbl-wrap', null, tbl), h('p.note', null, 'Pearson r, günlük değişimler üzerinden; iki metriğin de tanımlı olduğu günler. 7 ve 14 günlük pencerede gözlem ' + P.CORR_MIN_N + '’ün altında kalır: hücreler “n<' + P.CORR_MIN_N + '”. Birlikte hareket, nedensellik değil.')),
        h('div.card', { id: 'met-scatter' }, h('div.card-cap', null, 'Saçılım · ' + pa.label + ' × ' + pb.label, h('span.right', null, sc.r.r === null ? 'yeterli veri yok' : 'r ' + (sc.r.r >= 0 ? '+' : '−') + F.num(Math.abs(sc.r.r), 2) + ' · ' + sc.r.n + ' gün')),
          sc.points.length >= 2 ? TL.scatter(sc.points, { xLabel: pa.label.replace(/ \(.*\)/, ''), yLabel: pb.label.replace(/ \(.*\)/, ''), fmtX: function (v) { return dFmt(F, pa, v); }, fmtY: function (v) { return dFmt(F, pb, v); } }) : U.empty('Bu pencerede saçılım için yeterli gün yok.', '30 gün seç.'),
          h('p.note', null, 'Her nokta bir gün: yatay eksen ' + pa.label + ' günlük değişimi, düşey eksen ' + pb.label + ' günlük değişimi. Noktaya gelince tarih ve değerler görünür.'))));
      el.appendChild(csec);
      // v5: Özet v4 “Ciro zinciri” (PAGES.ozet.funnelCard)
      var fsec = U.section('Ciro zinciri', null); fsec.appendChild(root.PAGES.ozet.funnelCard(ctx)); el.appendChild(fsec);
    }
    draw();
  }
  root.PAGES = root.PAGES || {};
  root.PAGES.metrik = { render: render };
})(typeof self !== 'undefined' ? self : this);
