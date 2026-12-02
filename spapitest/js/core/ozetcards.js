/* Özet module-card builder — pure, no DOM (node-testable). One card per enabled non-core module, in PERSONAS group order then nav
   order; grey "skipped setup step" cards first. Every card: { id, kind: 'module'|'skipped', label, value, unit, tone, action, href, ruleId, group }.
   value is always a non-empty string; pazar* cards appear only when mp has platforms. */
(function (root) {
  var isNode = typeof module === 'object' && module.exports;
  var E = isNode ? require('./engine.js') : root.ENGINE;
  var F = isNode ? require('./format.js') : root.FMT;
  var PS = isNode ? require('./personas.js') : root.PERSONAS;
  var MT = isNode ? require('./metrics.js') : root.METRICS;
  var LABEL = { trendyol: 'Trendyol', hepsiburada: 'Hepsiburada' };
  /* texts for skipped setup steps (SETUP.skippedCards owns them once js/core/setup.js exists; this is the fallback) */
  var SKIP_TEXT = {
    maliyet: { title: 'Maliyetleri gir', unlock: 'kârlılık açılır', href: '#/kurulum?step=maliyet' },
    pazar: { title: 'Pazaryerini bağla', unlock: 'fiyat, stok ve kâr karşılaştırması açılır', href: '#/kurulum?step=pazar' },
    eslestir: { title: 'Ürünleri eşleştir', unlock: 'ürünler karşılaştırmaya girer', href: '#/kurulum?step=eslestir' }
  };
  function bbTone(x, P) { return x >= P.BB_LOST_THRESHOLD ? 'pos' : (x >= 0.6 ? 'warn' : 'neg'); }
  function count(n, unit) { return { value: String(n), unit: unit }; }
  /* per-module card spec: fn(model, mp, P) → { value, unit, tone, action } */
  var SPEC = {
    metrik: { label: 'Metrik etkisi', ruleId: 'MET-03', fn: function (m) {
      var a = MT.analyze(m, 30), b = a && a.bridge.gms;
      if (!a || !b || b.delta === null) return { value: '—', unit: 'önceki dönem yok', tone: null, action: 'Zaman çizelgesini gör' };
      var pct = b.prev ? b.delta / b.prev : null;
      return { value: (pct === null ? F.tlSigned(b.delta) : F.pctSigned(pct)), unit: 'GMS, son 30 gün', tone: b.delta >= 0 ? 'pos' : 'neg',
        action: 'adet ' + F.tlSigned(b.rounded.unitsEffect) + ' · fiyat ' + F.tlSigned(b.rounded.aspEffect) }; } },
    marj: { label: 'Ürün marjı', ruleId: 'MRJ-02', fn: function (m) {
      var n = E.marginRows(m).filter(function (r) { return r.neg; }).length;
      return Object.assign(count(n, 'ürün zararda'), { tone: n ? 'neg' : 'pos', action: n ? 'Zarardaki ürünleri gör' : 'Marjları ürün ürün gör' }); } },
    stok: { label: 'Stok (FBA)', ruleId: 'STK-08', fn: function (m, mp, P) {
      var n = E.stockSummary(m).bands.red;
      return Object.assign(count(n, 'ürün ' + P.COVER_RED + ' günde bitiyor'), { tone: n ? 'neg' : 'pos', action: 'Gönderilecek adedi gör' }); } },
    reklam: { label: 'Reklam', ruleId: 'ADS-01', fn: function (m) {
      var w = E.adsModule(m).wasted;
      return { value: F.tl(w), unit: 'boşa giden / ay', tone: w > 0 ? 'warn' : 'pos', action: 'Kutusuz ve stoksuz ürüne giden bütçeyi gör' }; } },
    buybox: { label: 'Buy box & rakipler', ruleId: 'BB-01', fn: function (m, mp, P) {
      var b = E.buyBoxModule(m);
      return { value: F.pct(b.weighted), unit: 'kutu payı', tone: bbTone(b.weighted, P), action: b.lostCount ? b.lostCount + ' üründe kutu rakipte' : 'Kutu her üründe sende' }; } },
    kanal: { label: 'Kanal & Prime', ruleId: 'CH-01', fn: function (m) {
      var c = E.channelModule(m);
      return { value: F.pct(c.primeUnitShare), unit: 'Prime payı', tone: null, action: c.candidates && c.candidates.length ? c.candidates.length + ' ürün Prime’a taşınabilir' : 'Kanal karışımını gör' }; } },
    deal: { label: 'Deal & kupon', ruleId: 'DL-02', fn: function (m) {
      var n = E.dealModule(m).counts.suppressed;
      return Object.assign(count(n, 'deal bastırılmış'), { tone: n ? 'neg' : 'pos', action: n ? 'Gereken fiyatı gör' : 'Deal ve kuponları gör' }); } },
    listing: { label: 'Listing & varyasyon', ruleId: 'LST-02', fn: function (m) {
      var n = E.listingModule(m).suppressed.length;
      return Object.assign(count(n, 'listing bastırılmış'), { tone: n ? 'neg' : 'pos', action: n ? 'Düzeltme listesini gör' : 'Listing kalitesini gör' }); } },
    saglik: { label: 'İade & hesap sağlığı', ruleId: 'RT-01', fn: function (m) {
      var r = E.returnsModule(m);
      return { value: F.pct(r.avg), unit: 'iade oranı', tone: null, action: r.high.length ? r.high.length + ' ürün iadeyi sürüklüyor' : 'İade nedenlerini gör' }; } },
    aksiyonlar: { label: 'Aksiyon geçmişi', ruleId: 'AKS-01', fn: function (m) {
      var n = E.actionLog(m).length;
      return Object.assign(count(n, 'uygulandı'), { tone: null, action: 'Önce / sonra karşılaştırmasını gör' }); } },
    varyasyon: { label: 'Varyasyon sağlığı', ruleId: 'VAR-01', fn: function (m) {
      var v = E.variationModule(m);
      return { value: v.brokenCount + ' / ' + v.total, unit: 'aile kırık', tone: v.brokenCount ? 'warn' : 'pos', action: v.brokenCount ? F.tl(v.impactTL) + ' Kasım satışı etkileniyor' : 'Aileler sağlam' }; } },
    fbaiz: { label: 'FBA stok izi', ruleId: 'FBZ-04', fn: function (m) {
      var t = E.fbaTraceModule(m);
      return { value: F.tl(t.pendingTL), unit: 'tazmin bekleyen', tone: t.pendingTL > 0 ? 'neg' : 'pos', action: t.claims.length ? t.claims.length + ' üründe tazminat talebi aç' : (t.lostUnits ? t.lostUnits + ' adet kayıp, tazminat eşleşti' : 'Kayıp yok') }; } },
    hatalar: { label: 'Listeleme hataları', ruleId: 'HAT-01', fn: function (m) {
      var le = E.listingErrorsModule(m);
      return { value: String(le.errorCount), unit: 'hatalı ürün · ' + F.tl(le.commissionLossTL) + '/ay komisyon', tone: le.errorCount ? (le.commissionLossTL > 0 ? 'neg' : 'warn') : 'pos', action: le.errorCount ? 'Düzeltme listesini gör' : 'Listingler kurallara uygun' }; } },
    pazarbaglanti: { label: 'Pazaryeri bağlantısı', ruleId: 'PZR-01', pazar: true, fn: function (m, mp) {
      var matched = 0, total = 0, parts = [];
      mp.platforms.forEach(function (p) { var x = mp.summary.matched[p]; if (x) { matched += x.matched; total = Math.max(total, x.total); parts.push(LABEL[p] + ' ' + x.matched); } });
      var un = mp.platforms.reduce(function (t, p) { var x = mp.summary.matched[p]; return t + (x ? x.total - x.matched : 0); }, 0);
      return { value: String(matched), unit: 'eşleşme (' + parts.join(', ') + ')', tone: un ? 'warn' : 'pos', action: un ? un + ' ürün eşleşmedi, elle eşle' : 'Bağlantıları gör' }; } },
    pazarstok: { label: 'Pazaryeri stok', ruleId: 'PZR-05', pazar: true, fn: function (m, mp) {
      var n = mp.stockCards.filter(function (c) { return c.card.kind === 'amazon-oos'; }).length;
      return Object.assign(count(n, 'ürün Amazon’da 0, başka kanalda var'), { tone: n ? 'warn' : 'pos', action: 'Stok dağılımını gör' }); } },
    pazarkar: { label: 'Pazaryeri kârlılık', ruleId: 'PZR-06', pazar: true, fn: function (m, mp) {
      var n = mp.rows.filter(function (r) { return r.best !== 'amazon'; }).length;
      return Object.assign(count(n, 'üründe başka kanal daha kârlı'), { tone: n ? 'warn' : 'pos', action: 'Kanal başına adet kârını gör' }); } },
    pazarfiyat: { label: 'Pazaryeri fiyat', ruleId: 'PZR-02', pazar: true, fn: function (m, mp) {
      var n = mp.flagged.length;
      return Object.assign(count(n, 'üründe Amazon pahalı'), { tone: n ? 'neg' : 'pos', action: 'Fiyat farklarını gör' }); } }
  };
  function skippedCards(state, mp) {
    var SETUP = root.SETUP;
    if (SETUP && typeof SETUP.skippedCards === 'function') {
      return SETUP.skippedCards(state, mp).map(function (c) {
        return { id: 'skip-' + c.step, kind: 'skipped', step: c.step, label: c.title, value: 'Atlandı', unit: '', tone: null, action: c.unlock, href: c.href, ruleId: null, group: 'kurulum' };
      });
    }
    var sk = (state && state.skipped) || {};
    return Object.keys(SKIP_TEXT).filter(function (k) { return sk[k]; }).map(function (k) {
      var t = SKIP_TEXT[k];
      return { id: 'skip-' + k, kind: 'skipped', step: k, label: t.title, value: 'Atlandı', unit: '', tone: null, action: t.title + ' → ' + t.unlock, href: t.href, ruleId: null, group: 'kurulum' };
    });
  }
  /* enabledIds: module ids in nav order (strings or {id, label}); mp: MARKETPLACES.build(...) or null; setupState: SETUP state or null */
  function build(model, mp, enabledIds, setupState, P) {
    P = P || model.params;
    var hasMp = !!(mp && mp.platforms && mp.platforms.length);
    var groups = PS.CONFIG.groups.map(function (g) { return g.id; });
    var out = setupState ? skippedCards(setupState, mp) : [];
    var mods = (enabledIds || []).map(function (x, i) { return { id: typeof x === 'string' ? x : x.id, label: typeof x === 'string' ? null : x.label, i: i }; })
      .filter(function (x) { var cfg = PS.CONFIG.modules[x.id]; return !(cfg && cfg.core); })
      .filter(function (x) { var sp = SPEC[x.id]; return !(sp && sp.pazar && !hasMp); });
    mods.sort(function (a, b) {
      var ga = groups.indexOf((PS.CONFIG.modules[a.id] || {}).group), gb = groups.indexOf((PS.CONFIG.modules[b.id] || {}).group);
      if (ga < 0) ga = groups.length; if (gb < 0) gb = groups.length;
      return ga - gb || a.i - b.i;
    });
    mods.forEach(function (x) {
      var sp = SPEC[x.id], r = sp ? sp.fn(model, mp, P) : { value: '—', unit: '', tone: null, action: 'Modülü aç' };
      out.push({ id: x.id, kind: 'module', label: x.label || (sp ? sp.label : x.id), value: String(r.value || '—'), unit: r.unit || '', tone: r.tone || null,
        action: r.action || '', href: '#/' + x.id, ruleId: sp ? sp.ruleId : null, group: (PS.CONFIG.modules[x.id] || {}).group || null });
    });
    return out;
  }
  var X = { build: build, SPEC: SPEC, SKIP_TEXT: SKIP_TEXT };
  if (isNode) module.exports = X; else root.OZET_CARDS = X;
})(typeof self !== 'undefined' ? self : this);
