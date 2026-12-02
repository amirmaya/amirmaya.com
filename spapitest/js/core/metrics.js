/* Metrik Etkisi — pure functions over raw.metric_series (90-day daily series, account + SKU). No DOM; node-testable.
   Window = last N days (7/14/30/90) vs the N days before it (equal length, MET-02). Flows are summed, rates are re-derived
   from their numerator / denominator over the window (never averaged). GMS bridge (MET-03) and units bridge (MET-04) are
   symmetric two-period decompositions: ΔGMS = Δunits × (ASP0 + ASP1) / 2 + ΔASP × (U0 + U1) / 2 — the legs sum EXACTLY to Δ.
   Correlation (MET-07): Pearson r on DAILY CHANGES, pairwise-complete days, ≥ PARAMS.CORR_MIN_N observations, else null ("yeterli veri yok").
   Every TL figure here (totals, bridge, summary) is NET GMS (iptal düşülmüş); orderedProductSales is kept only as the 'sales' metric. */
(function (root) {
  var P = (typeof module === 'object' && module.exports) ? require('./params.js') : root.PARAMS;
  /* id → { label, kind: 'sum' | 'rate', num/den for rates, fmt: 'tl' | 'int' | 'pct' | 'x' | 'price', src } */
  var METRICS = [
    { id: 'gms', label: 'Net sipariş (GMS)', kind: 'sum', fmt: 'tl', src: 'ST', desc: 'iptal düşülmüş sipariş tutarı' },
    { id: 'sales', label: 'Ciro (orderedProductSales)', kind: 'sum', fmt: 'tl', src: 'ST', desc: 'brüt sipariş tutarı' },
    { id: 'units', label: 'Adet', kind: 'sum', fmt: 'int', src: 'ST' },
    { id: 'gv', label: 'Oturum (GV)', kind: 'sum', fmt: 'int', src: 'ST' },
    { id: 'cvr', label: 'Dönüşüm', kind: 'rate', num: 'units', den: 'gv', fmt: 'pct', src: 'ST', desc: 'adet / oturum' },
    { id: 'asp', label: 'Ortalama fiyat (ASP)', kind: 'rate', num: 'gms', den: 'units', fmt: 'price', src: 'ST', desc: 'GMS / adet' },
    { id: 'bb_pct', label: 'Buy box %', kind: 'wavg', weight: 'gv', fmt: 'pct100', src: 'ST', desc: 'oturum ağırlıklı' },
    { id: 'active_asins', label: 'Aktif ASIN (seçki)', kind: 'mean', fmt: 'int', src: 'LST', desc: 'satılabilir listing sayısı, gün ortalaması' },
    { id: 'instock_rate', label: 'Stokta oranı', kind: 'mean', fmt: 'pct100', src: 'LST' },
    { id: 'deal_gms', label: 'Deal cirosu', kind: 'sum', fmt: 'tl', src: 'PPERF' },
    { id: 'deal_units', label: 'Deal adedi', kind: 'sum', fmt: 'int', src: 'PPERF' },
    { id: 'ad_spend', label: 'Reklam harcaması', kind: 'sum', fmt: 'tl', src: 'ADS', ads: true },
    { id: 'ad_ops', label: 'Reklama bağlı satış', kind: 'sum', fmt: 'tl', src: 'ADS', ads: true },
    { id: 'roas', label: 'ROAS', kind: 'rate', num: 'ad_ops', den: 'ad_spend', fmt: 'x', src: 'ADS', ads: true },
    { id: 'price', label: 'Liste fiyatı (ort.)', kind: 'mean', fmt: 'price', src: 'LST', desc: 'aktif listinglerin ortalama fiyatı' }
  ];
  var BY = {}; METRICS.forEach(function (m) { BY[m.id] = m; });
  var EVENT_LABEL = { deal_start: 'Deal başladı', deal_end: 'Deal bitti', price_change: 'Fiyat değişti', stockout: 'Stok bitti', bb_loss: 'Buy box kaybı', suppressed: 'Listing bastırıldı', stranded: 'Askıda stok', inbound: 'Sevkiyat teslim alındı' };
  var WINDOWS = [7, 14, 30, 90];
  function sum(a) { var t = 0; for (var i = 0; i < a.length; i++) t += a[i] || 0; return t; }
  function fin(x) { return typeof x === 'number' && isFinite(x); }
  function series(model) {
    var raw = model.raw && model.raw.metric_series;
    if (!raw) return null;
    model._c = model._c || {};
    if (model._c.metricSeries) return model._c.metricSeries;
    var acc = {}, n = raw.account.length;
    METRICS.forEach(function (m) { acc[m.id] = raw.account.map(function (r) { return r[m.id]; }); });
    var out = { days: raw.days, n: n, account: acc, skus: raw.skus, events: raw.events, meta: raw._meta, sources: raw.metrics };
    model._c.metricSeries = out;
    return out;
  }
  /* window ranges for N days ending at the last day; prev = the N days before (clamped: 90 → prev has whatever is left, flagged) */
  function ranges(S, n) {
    n = WINDOWS.indexOf(n) >= 0 ? n : 30;
    var end = S.n, cur = [Math.max(0, end - n), end], prev = [Math.max(0, cur[0] - n), cur[0]];
    return { n: n, cur: cur, prev: prev, prevFull: prev[1] - prev[0] === n, prevDays: prev[1] - prev[0] };
  }
  function slice(arr, r) { return arr.slice(r[0], r[1]); }
  /* aggregate one metric over a range (exact re-derivation for rates) */
  function agg(S, id, r) {
    var m = BY[id], a = S.account;
    if (r[1] <= r[0]) return null;   // empty range (90-day window has no previous period in a 90-day series)
    if (m.kind === 'sum') return sum(slice(a[id], r));
    if (m.kind === 'mean') { var v = slice(a[id], r).filter(fin); return v.length ? sum(v) / v.length : null; }
    if (m.kind === 'wavg') { var w = slice(a[m.weight], r), x = slice(a[id], r), tw = sum(w), t = 0; for (var i = 0; i < x.length; i++) t += (x[i] || 0) * (w[i] || 0); return tw ? t / tw : null; }
    var num = sum(slice(a[m.num], r)), den = sum(slice(a[m.den], r));
    if (!den) return null;
    return m.fmt === 'pct' ? 100 * num / den : num / den;
  }
  /* totals for every metric in both windows */
  function totals(S, rg) {
    var out = {};
    METRICS.forEach(function (m) {
      var cur = agg(S, m.id, rg.cur), prev = agg(S, m.id, rg.prev);
      var delta = fin(cur) && fin(prev) ? cur - prev : null, pct = delta !== null && prev ? delta / prev : null;
      out[m.id] = { id: m.id, cur: cur, prev: prev, delta: delta, pct: pct };
    });
    return out;
  }
  /* exact two-period decomposition of total = a × b: Δtotal = Δa × (b0 + b1) / 2 + Δb × (a0 + a1) / 2 */
  function decompose(a0, b0, a1, b1) {
    var t0 = a0 * b0, t1 = a1 * b1, dA = (a1 - a0) * (b0 + b1) / 2, dB = (b1 - b0) * (a0 + a1) / 2;
    return { prev: t0, cur: t1, delta: t1 - t0, legA: dA, legB: dB, check: Math.abs(dA + dB - (t1 - t0)) };
  }
  /* round legs to `dec` decimals so the ROUNDED legs still sum exactly to the rounded Δ: the rounding residual goes to the largest |leg| */
  function roundLegs(legs, delta, dec) {
    var f = Math.pow(10, dec || 0), r = legs.map(function (x) { return Math.round(x * f) / f; }), d = Math.round(delta * f) / f;
    var res = Math.round((d - r.reduce(function (t, x) { return t + x; }, 0)) * f) / f;
    if (res !== 0 && r.length) { var k = 0; r.forEach(function (x, i) { if (Math.abs(x) > Math.abs(r[k])) k = i; }); r[k] = Math.round((r[k] + res) * f) / f; }
    return r;
  }
  /* GMS bridge (net GMS = units × ASP, ASP = GMS / units — the same series as totals.gms, the hero and the summary) and units bridge
     (units = GV × CVR), both exact; rounded legs for display sum exactly too */
  function bridge(S, rg) {
    var a = S.account, u0 = sum(slice(a.units, rg.prev)), u1 = sum(slice(a.units, rg.cur)), s0 = sum(slice(a.gms, rg.prev)), s1 = sum(slice(a.gms, rg.cur));
    var g0 = sum(slice(a.gv, rg.prev)), g1 = sum(slice(a.gv, rg.cur));
    if (!rg.prevDays) return { gms: { prev: null, cur: s1, delta: null, unitsEffect: null, aspEffect: null, rounded: null, asp0: null, asp1: u1 ? s1 / u1 : 0, check: 0, ruleIds: ['MET-03'], noPrev: true },
      units: { prev: null, cur: u1, delta: null, gvEffect: null, cvrEffect: null, rounded: null, cvr0: null, cvr1: g1 ? u1 / g1 : 0, check: 0, ruleIds: ['MET-04'], noPrev: true } };
    var asp0 = u0 ? s0 / u0 : 0, asp1 = u1 ? s1 / u1 : 0, c0 = g0 ? u0 / g0 : 0, c1 = g1 ? u1 / g1 : 0;
    var g = decompose(u0, asp0, u1, asp1), u = decompose(g0, c0, g1, c1);
    var gl = roundLegs([g.legA, g.legB], g.delta, 0), ul = roundLegs([u.legA, u.legB], u.delta, 0);
    return {
      gms: { prev: s0, cur: s1, delta: g.delta, unitsEffect: g.legA, aspEffect: g.legB, rounded: { unitsEffect: gl[0], aspEffect: gl[1], delta: Math.round(g.delta) }, asp0: asp0, asp1: asp1, check: g.check, ruleIds: ['MET-03'] },
      units: { prev: u0, cur: u1, delta: u.delta, gvEffect: u.legA, cvrEffect: u.legB, rounded: { gvEffect: ul[0], cvrEffect: ul[1], delta: Math.round(u.delta) }, cvr0: c0, cvr1: c1, check: u.check, ruleIds: ['MET-04'] }
    };
  }
  function diffs(arr) { var d = []; for (var i = 1; i < arr.length; i++) d.push(fin(arr[i]) && fin(arr[i - 1]) ? arr[i] - arr[i - 1] : null); return d; }
  /* Pearson r on two change series, pairwise-complete, ≥ minN observations → { r, n } or { r: null, n } */
  function pearson(x, y, minN) {
    minN = minN || P.CORR_MIN_N;
    var xs = [], ys = [];
    for (var i = 0; i < Math.min(x.length, y.length); i++) if (fin(x[i]) && fin(y[i])) { xs.push(x[i]); ys.push(y[i]); }
    var n = xs.length;
    if (n < minN) return { r: null, n: n };
    var mx = sum(xs) / n, my = sum(ys) / n, sxy = 0, sxx = 0, syy = 0;
    for (var j = 0; j < n; j++) { var dx = xs[j] - mx, dy = ys[j] - my; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; }
    if (!sxx || !syy) return { r: null, n: n, constant: true };
    return { r: sxy / Math.sqrt(sxx * syy), n: n };
  }
  var CORR_IDS = ['gms', 'sales', 'units', 'gv', 'cvr', 'asp', 'bb_pct', 'active_asins', 'instock_rate', 'deal_gms', 'ad_spend', 'ad_ops', 'roas', 'price'];
  /* daily series of a metric inside a range (rates are the stored daily values) */
  function daily(S, id, r) { return slice(S.account[id], r); }
  /* correlation matrix on daily changes inside the current window (MET-07). cells[i][j] = { r, n } */
  function correlation(S, rg, ids) {
    ids = ids || CORR_IDS;
    var ch = {}; ids.forEach(function (id) { ch[id] = diffs(daily(S, id, rg.cur)); });
    var cells = ids.map(function (a) { return ids.map(function (b) { return a === b ? { r: 1, n: ch[a].length } : pearson(ch[a], ch[b]); }); });
    return { ids: ids, cells: cells, changes: ch, minN: P.CORR_MIN_N, ruleIds: ['MET-07'], note: 'birlikte hareket, nedensellik değil' };
  }
  /* scatter points of two metrics' daily changes (pairwise complete) */
  function scatter(S, rg, a, b) {
    var x = diffs(daily(S, a, rg.cur)), y = diffs(daily(S, b, rg.cur)), days = slice(S.days, rg.cur).slice(1), pts = [];
    for (var i = 0; i < x.length; i++) if (fin(x[i]) && fin(y[i])) pts.push({ x: x[i], y: y[i], day: days[i] });
    return { a: a, b: b, points: pts, r: pearson(x, y) };
  }
  /* a SKU "stopped": no sessions in the last 7 days of the current window while the previous window had sessions */
  function stopped(S, sku, rg) {
    var tail = [Math.max(rg.cur[0], rg.cur[1] - 7), rg.cur[1]];
    return skuAgg(S, sku, 'gv', tail) === 0 && (skuAgg(S, sku, 'gv', rg.prev) || 0) > 0;
  }
  /* SKU-level aggregation over a range for the SKU arrays we have (units, gv, gms, deal_gms, ad_spend, ad_ops, bb, price) */
  function skuAgg(S, sku, key, r) {
    var arr = S.skus[sku] && S.skus[sku][key];
    if (!arr) return null;
    if (key === 'bb' || key === 'price') { var v = slice(arr, r).filter(fin); return v.length ? sum(v) / v.length : null; }
    return sum(slice(arr, r));
  }
  /* top 3 SKUs behind a metric's move (MET-06). Each: { sku, delta, cur, prev } — delta in the metric's own unit where possible */
  function topSkus(S, rg, id, model) {
    var skus = Object.keys(S.skus), rows = [];
    function push(sku, cur, prev, extra) { if (cur === null || prev === null) return; var d = cur - prev; if (d) rows.push(Object.assign({ sku: sku, s: model && model.skus ? model.skus[sku] || null : null, cur: cur, prev: prev, delta: d }, extra || {})); }
    skus.forEach(function (sku) {
      var rec = S.skus[sku];
      if (id === 'units' || id === 'gv' || id === 'gms' || id === 'sales') { var k = id === 'sales' ? 'gms' : id; push(sku, skuAgg(S, sku, k, rg.cur), skuAgg(S, sku, k, rg.prev)); }
      else if (id === 'deal_gms' || id === 'deal_units') { if (rec.deal_gms) push(sku, skuAgg(S, sku, 'deal_gms', rg.cur), skuAgg(S, sku, 'deal_gms', rg.prev)); }
      else if (id === 'ad_spend' || id === 'ad_ops' || id === 'roas') { var k2 = id === 'roas' ? 'ad_ops' : id; if (rec[k2]) push(sku, skuAgg(S, sku, k2, rg.cur), skuAgg(S, sku, k2, rg.prev)); }
      else if (id === 'cvr') { var u1 = skuAgg(S, sku, 'units', rg.cur), u0 = skuAgg(S, sku, 'units', rg.prev), g1 = skuAgg(S, sku, 'gv', rg.cur), g0 = skuAgg(S, sku, 'gv', rg.prev);
        if (g1 && g0) push(sku, 100 * u1 / g1, 100 * u0 / g0, { weight: g1 }); }
      else if (id === 'asp') { var s1 = skuAgg(S, sku, 'gms', rg.cur), s0 = skuAgg(S, sku, 'gms', rg.prev), n1 = skuAgg(S, sku, 'units', rg.cur), n0 = skuAgg(S, sku, 'units', rg.prev);
        if (n1 && n0) push(sku, s1 / n1, s0 / n0, { weight: n1 }); }
      else if (id === 'bb_pct') { if (rec.bb) push(sku, 100 * skuAgg(S, sku, 'bb', rg.cur), 100 * skuAgg(S, sku, 'bb', rg.prev), { weight: skuAgg(S, sku, 'gv', rg.cur) }); }
      else if (id === 'price') { if (rec.price) push(sku, skuAgg(S, sku, 'price', rg.cur), skuAgg(S, sku, 'price', rg.prev)); }
      else if (id === 'active_asins' || id === 'instock_rate') {   // SKUs that stopped selling inside the window (no sessions in its last 7 days)
        if (stopped(S, sku, rg)) push(sku, 0, 1, { weight: skuAgg(S, sku, 'gv', rg.prev) });
      }
    });
    rows.sort(function (a, b) { return Math.abs(b.delta * (b.weight || 1)) - Math.abs(a.delta * (a.weight || 1)); });
    return rows.slice(0, 3);
  }
  /* driver table rows (MET-06): one row per metric, sorted by |impact| (|Δ| normalised by prev), with r vs GMS over the window */
  function drivers(S, rg, model) {
    var T = totals(S, rg), gch = diffs(daily(S, 'gms', rg.cur));
    var rows = METRICS.filter(function (m) { return m.id !== 'gms'; }).map(function (m) {
      var t = T[m.id], c = pearson(gch, diffs(daily(S, m.id, rg.cur)));
      return { id: m.id, label: m.label, kind: m.kind, fmt: m.fmt, src: m.src, ads: !!m.ads, cur: t.cur, prev: t.prev, delta: t.delta, pct: t.pct, r: c.r, n: c.n, topSkus: topSkus(S, rg, m.id, model), ruleIds: ['MET-06', 'MET-07'] };
    });
    rows.sort(function (a, b) { return Math.abs(b.pct === null ? 0 : b.pct) - Math.abs(a.pct === null ? 0 : a.pct); });
    return rows;
  }
  /* "eşlik eden sürücüler" next to the bridge (MET-05): not waterfall legs (they overlap) — delta + affected SKU count */
  function companions(S, rg, model) {
    var T = totals(S, rg);
    function one(id, skuKey) {
      var t = T[id], n = 0;
      Object.keys(S.skus).forEach(function (sku) {
        var rec = S.skus[sku];
        if (skuKey === 'downtime') { if (stopped(S, sku, rg)) n++; return; }
        if (!rec[skuKey]) return;
        var c = skuAgg(S, sku, skuKey, rg.cur), p = skuAgg(S, sku, skuKey, rg.prev);
        if (c === null || p === null) return;
        if (skuKey === 'bb' ? Math.abs(c - p) >= 0.01 : c !== p) n++;
      });
      return { id: id, label: BY[id].label, cur: t.cur, prev: t.prev, delta: t.delta, pct: t.pct, skus: n, fmt: BY[id].fmt, ads: !!BY[id].ads };
    }
    return [one('bb_pct', 'bb'), one('active_asins', 'downtime'), one('deal_gms', 'deal_gms'), one('ad_spend', 'ad_spend')];
  }
  /* events inside the current window, with index positions for the chart (MET-08) */
  function eventsIn(S, rg) {
    return S.events.map(function (e) { var i = S.days.indexOf(e.date); return i >= rg.cur[0] && i < rg.cur[1] ? Object.assign({ i: i - rg.cur[0], kindLabel: EVENT_LABEL[e.kind] || e.kind }, e) : null; }).filter(Boolean);
  }
  /* weekly buckets over a range (sum for flows, re-derived rates) → { days: [week start], values } for one metric */
  function weekly(S, id, r) {
    var out = { days: [], values: [] }, m = BY[id];
    for (var s = r[0]; s < r[1]; s += 7) { var rr = [s, Math.min(r[1], s + 7)]; out.days.push(S.days[s]); out.values.push(agg(S, id, rr)); }
    return out;
  }
  function pctTxt(x) { if (x === null || !isFinite(x)) return '—'; var v = Math.round(Math.abs(x) * 1000) / 10; return (x < 0 ? '−' : '+') + '%' + String(v).replace('.', ','); }
  function pTxt(x) { return x === null ? '—' : '%' + String(Math.round(x)); }
  /* one-sentence rule-based summary (MET-09) from the same totals the charts use */
  function summary(S, rg) {
    var T = totals(S, rg), g = T.gms, gv = T.gv, c = T.cvr;
    if (!rg.prevDays) return 'Son ' + rg.n + ' gün: karşılaştırma için önceki dönem yok (seri ' + S.n + ' gün); seçkiyi daraltınca dönem karşılaştırması açılır.';
    var parts = ['GMS ' + pctTxt(g.pct) + ': GV ' + pctTxt(gv.pct) + ' ve dönüşüm ' + pctTxt(c.pct)];
    var tail = [];
    if (T.bb_pct.cur !== null && T.bb_pct.prev !== null && Math.abs(T.bb_pct.delta) >= 1) tail.push('buy box ' + pTxt(T.bb_pct.prev) + '→' + pTxt(T.bb_pct.cur));
    var total = Object.keys(S.skus).length;
    if (T.active_asins.prev !== null && T.active_asins.cur !== null) {
      var oos0 = Math.round(total - T.active_asins.prev), oos1 = Math.round(total - T.active_asins.cur);
      if (oos0 !== oos1) tail.push('stokta olmayan ASIN ' + oos0 + '→' + oos1);
    }
    if (T.deal_gms.delta) tail.push(T.deal_gms.pct === null ? (T.deal_gms.prev ? 'deal cirosu sıfırlandı' : 'deal cirosu önceki dönemde yoktu') : (Math.abs(T.deal_gms.pct) >= 0.1 ? 'deal cirosu ' + pctTxt(T.deal_gms.pct) : null));
    tail = tail.filter(Boolean);
    if (T.ad_spend.delta && Math.abs(T.ad_spend.pct || 0) >= 0.1) tail.push('reklam harcaması ' + pctTxt(T.ad_spend.pct));
    return parts.join('') + (tail.length ? '; ' + tail.join(', ') : '') + '.';
  }
  /* everything the page needs for one window (cached per model + n) */
  function analyze(model, n) {
    var S = series(model);
    if (!S) return null;
    model._c = model._c || {};
    var key = 'metrics:' + n;
    if (model._c[key]) return model._c[key];
    var rg = ranges(S, n);
    var out = { n: rg.n, ranges: rg, days: slice(S.days, rg.cur), prevDays: slice(S.days, rg.prev), totals: totals(S, rg), bridge: bridge(S, rg), companions: companions(S, rg, model),
      drivers: drivers(S, rg, model), correlation: correlation(S, rg), events: eventsIn(S, rg), summary: summary(S, rg), ruleIds: ['MET-01', 'MET-02', 'MET-03', 'MET-04', 'MET-05', 'MET-06', 'MET-07', 'MET-08', 'MET-09'] };
    model._c[key] = out;
    return out;
  }
  var X = { METRICS: METRICS, BY: BY, WINDOWS: WINDOWS, EVENT_LABEL: EVENT_LABEL, CORR_IDS: CORR_IDS, series: series, ranges: ranges, agg: agg, totals: totals, decompose: decompose, roundLegs: roundLegs,
    bridge: bridge, diffs: diffs, pearson: pearson, correlation: correlation, scatter: scatter, topSkus: topSkus, drivers: drivers, companions: companions, eventsIn: eventsIn, weekly: weekly, daily: daily, summary: summary, analyze: analyze };
  if (typeof module === 'object' && module.exports) module.exports = X; else root.METRICS = X;
})(typeof self !== 'undefined' ? self : this);
