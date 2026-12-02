/* Kurulum state machine — pure, no DOM (node-testable). Six fixed steps; pazar / eslestir become "gerekmiyor" (na) when only
   Amazon is picked in the anket, so the counter denominator never changes. State lives in localStorage spdemo.setup.v1.
   skipCounts: skipping the step still counts toward progress (eslestir: the automatic match already ran; "Sonra düzelt" leaves a
   grey card for the unmatched rest). */
(function (root) {
  var STEPS = [
    { id: 'welcome', label: 'Hoş geldin' },
    { id: 'amazon', label: 'Amazon bağla' },
    { id: 'anket', label: 'Anket' },
    { id: 'pazar', label: 'Pazaryeri bağla', skippable: true, unlocks: 'Pazaryerini bağla → fiyat, stok ve kâr karşılaştırması açılır', title: 'Pazaryerini bağla' },
    { id: 'eslestir', label: 'Ürün eşleştirme', skippable: true, skipCounts: true, unlocks: 'Ürünleri eşleştir → %N% ürün karşılaştırmaya girer', title: 'Ürünleri eşleştir' },
    { id: 'maliyet', label: 'Maliyetlerim', skippable: true, unlocks: 'Maliyetleri gir → kârlılık açılır', title: 'Maliyetleri gir' }
  ];
  var IDS = STEPS.map(function (s) { return s.id; });
  var KEY = 'spdemo.setup.v1';
  function step(id) { return STEPS.filter(function (s) { return s.id === id; })[0] || null; }
  function fresh() {
    return { v: 1, step: 'welcome', done: { amazon: false, anket: false, pazar: false, eslestir: false, maliyet: false },
      skipped: {}, na: {}, amazon: null, demo: false, finishedAt: null };
  }
  function valid(s) {
    return !!s && typeof s === 'object' && s.v === 1 && (IDS.indexOf(s.step) >= 0 || s.step === 'done') && s.done && typeof s.done === 'object';
  }
  function load(storage) {
    if (!storage) return fresh();
    var s = null;
    try { s = JSON.parse(storage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    if (!valid(s)) return fresh();
    var f = fresh();
    s.skipped = s.skipped || {}; s.na = s.na || {};
    Object.keys(f.done).forEach(function (k) { s.done[k] = !!s.done[k]; });
    if (!('amazon' in s)) s.amazon = null;
    s.demo = !!s.demo; s.finishedAt = s.finishedAt || null;
    return s;
  }
  function save(storage, state) { if (storage) try { storage.setItem(KEY, JSON.stringify(state)); } catch (e) {} return state; }
  function clear(storage) { if (storage) try { storage.removeItem(KEY); } catch (e) {} }
  function applicable(state, id) {
    if ((id === 'pazar' || id === 'eslestir') && state.na && state.na[id]) return false;
    return IDS.indexOf(id) >= 0;
  }
  /* markets: the anket's Q3 picks; no trendyol / hepsiburada → pazar + eslestir are not needed */
  function setNa(state, markets) {
    var has = (markets || []).some(function (m) { return m === 'trendyol' || m === 'hepsiburada'; });
    state.na = state.na || {};
    if (has) { delete state.na.pazar; delete state.na.eslestir; }
    else { state.na.pazar = true; state.na.eslestir = true; }
    return state;
  }
  function after(state, id) {
    var i = IDS.indexOf(id);
    for (var j = i + 1; j < IDS.length; j++) if (applicable(state, IDS[j])) return IDS[j];
    return 'done';
  }
  function before(state, id) {
    var i = id === 'done' ? IDS.length : IDS.indexOf(id);
    for (var j = i - 1; j >= 0; j--) if (applicable(state, IDS[j])) return IDS[j];
    return IDS[0];
  }
  function next(state) { state.step = state.step === 'done' ? 'done' : after(state, state.step); return state; }
  function prev(state) { state.step = before(state, state.step); return state; }
  /* complete / skip mark the step and advance the resume point when the flow is standing on that step (editing a finished step keeps it) */
  function complete(state, id, payload) {
    if (id === 'amazon' && payload) state.amazon = payload;
    if (id in state.done) state.done[id] = true;
    delete state.skipped[id];
    if (state.step === id) next(state);
    return state;
  }
  function skip(state, id) {
    var s = step(id);
    if (!s || !s.skippable) return state;
    state.skipped[id] = true;
    state.done[id] = !!s.skipCounts;
    if (state.step === id) next(state);
    return state;
  }
  function stepDone(state, id) {
    if (id === 'welcome') return state.step !== 'welcome';
    return !!(state.done[id] || (state.na && state.na[id]));
  }
  function progress(state) {
    var done = 0, missing = [];
    IDS.forEach(function (id) { if (stepDone(state, id)) done++; else missing.push(id); });
    return { done: done, total: IDS.length, pct: done / IDS.length, missing: missing };
  }
  /* unmatched: a number, or a MARKETPLACES.build result (unmatched = Σ total − matched over its platforms) */
  function unmatchedCount(x) {
    if (typeof x === 'number') return x;
    if (!x || !x.summary || !x.summary.matched) return 0;
    var n = 0;
    Object.keys(x.summary.matched).forEach(function (p) { var m = x.summary.matched[p]; if (m) n += Math.max(0, m.total - m.matched); });
    return n;
  }
  function skippedCards(state, unmatched) {
    var n = unmatchedCount(unmatched);
    return STEPS.filter(function (s) { return s.skippable && state.skipped[s.id] && applicable(state, s.id); }).map(function (s) {
      return { step: s.id, title: s.title, unlock: s.unlocks.replace('%N%', String(n)), href: '#/kurulum?step=' + s.id };
    });
  }
  function isReturning(state) { return !!(state && state.finishedAt); }
  function finish(state, today) { state.step = 'done'; state.finishedAt = today; return state; }
  function demoFill(state, today, products) {
    Object.keys(state.done).forEach(function (k) { state.done[k] = true; });
    state.skipped = {}; state.na = {};
    state.amazon = { connected: true, at: today, products: products };
    state.demo = true;
    return finish(state, today);
  }
  var X = { STEPS: STEPS, IDS: IDS, KEY: KEY, step: step, fresh: fresh, load: load, save: save, clear: clear, applicable: applicable, setNa: setNa,
    next: next, prev: prev, complete: complete, skip: skip, progress: progress, stepDone: stepDone, skippedCards: skippedCards, isReturning: isReturning,
    finish: finish, demoFill: demoFill };
  if (typeof module === 'object' && module.exports) module.exports = X; else root.SETUP = X;
})(typeof self !== 'undefined' ? self : this);
