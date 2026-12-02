/* Module registry + left nav. Every page is one entry: id (= route and PAGES key), label (nav), title (document title), core.
   core entries are always on; the others are self-contained modules that can be switched off with MODULES.setEnabled(id, false)
   (a later persona survey / toggle step sets these flags; until then every module is on). A disabled module disappears from the
   nav and its route falls back to Özet. */
(function (root) {
  var h = root.DOM.h;
  var ROUTES = [
    { id: 'ozet', label: 'Özet', title: 'Özet', core: true },
    { id: 'pnl', label: 'Aylık P&L', title: 'Aylık P&L' },
    { id: 'marj', label: 'Ürün marjı', title: 'Ürün marjı' },
    { id: 'simulator', label: 'Fiyat simülatörü', title: 'Fiyat simülatörü' },
    { id: 'stok', label: 'Stok (FBA)', title: 'Stok (FBA)' },
    { id: 'reklam', label: 'Reklam', title: 'Reklam' },
    { id: 'buybox', label: 'Buy box & rakipler', title: 'Buy box & rakipler' },
    { id: 'kanal', label: 'Kanal & Prime', title: 'Kanal & Prime' },
    { id: 'deal', label: 'Deal & kupon', title: 'Deal & kupon' },
    { id: 'listing', label: 'Listing & varyasyon', title: 'Listing & varyasyon' },
    { id: 'saglik', label: 'İade & hesap sağlığı', title: 'İade & hesap sağlığı' },
    { id: 'aksiyonlar', label: 'Aksiyon geçmişi', title: 'Aksiyon geçmişi' },
    { id: 'pazarbaglanti', label: 'Pazaryeri bağlantısı', title: 'Pazaryeri bağlantısı' },
    { id: 'pazarstok', label: 'Pazaryeri stok', title: 'Pazaryeri stok karşılaştırma' },
    { id: 'pazarkar', label: 'Pazaryeri kârlılık', title: 'Pazaryeri kârlılık karşılaştırma' },
    { id: 'pazarfiyat', label: 'Pazaryeri fiyat', title: 'Pazaryeri fiyat karşılaştırma' },
    { id: 'kurallar', label: 'Kurallar', title: 'Kurallar', core: true }
  ];
  var disabled = {};
  var MODULES = {
    list: function () { return ROUTES.slice(); },
    get: function (id) { return ROUTES.filter(function (r) { return r.id === id; })[0] || null; },
    isEnabled: function (id) { var r = MODULES.get(id); return !!r && (r.core || !disabled[id]); },
    setEnabled: function (id, on) { var r = MODULES.get(id); if (r && !r.core) { if (on) delete disabled[id]; else disabled[id] = true; } },
    enabled: function () { return ROUTES.filter(function (r) { return MODULES.isEnabled(r.id); }); },
    /* href to a module page, or null when the module is switched off (callers then hide the link) */
    href: function (hash) { var id = (hash || '').replace(/^#\/?/, '').split(/[?#]/)[0]; return MODULES.isEnabled(id) ? hash : null; }
  };
  function parseHash(hash) {
    var s = (hash || '').replace(/^#\/?/, '');
    var anchor = null, i = s.indexOf('#');
    if (i >= 0) { anchor = s.slice(i + 1); s = s.slice(0, i); }
    var q = {}, j = s.indexOf('?');
    if (j >= 0) {
      s.slice(j + 1).split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); });
      s = s.slice(0, j);
    }
    var route = MODULES.isEnabled(s) ? s : 'ozet';
    return { route: route, query: q, anchor: anchor, known: route === s };
  }
  function renderNav(el, active) {
    root.DOM.clear(el);
    MODULES.enabled().forEach(function (r) {
      el.appendChild(h('a', { class: 'nav-item' + (r.id === active ? ' active' : ''), href: '#/' + r.id, 'data-route': r.id }, r.label));
    });
    el.appendChild(h('div.nav-foot', null, 'Örnek veri. Rakamları kural motoru üretir; her “?” kuralına gider.'));
  }
  root.MODULES = MODULES;
  root.NAV = { ROUTES: ROUTES, MODULES: MODULES, parseHash: parseHash, renderNav: renderNav };
})(typeof self !== 'undefined' ? self : this);
