/* Boot: bundle → inputs → model → router. Light theme by default, dark optional (v5). First open (no finished setup) always lands on #/kurulum. */
(function (root) {
  var h = root.DOM.h;
  var view = document.getElementById('view'), nav = document.getElementById('nav');
  var raw = root.SPAPI_MOCK, ctx = null;
  function storage() { try { return root.localStorage; } catch (e) { return null; } }
  function build() {
    var inputs = root.INPUTS.load(storage(), raw.seller_inputs_default, root.PARAMS);
    var model = root.DATA.buildModel(raw, inputs, root.PARAMS);
    ctx = { model: model, P: root.PARAMS, E: root.ENGINE, F: root.FMT, R: root.RULES, inputs: inputs,
      saveInputs: function (next) { root.INPUTS.save(storage(), next); build(); render(); },
      resetInputs: function () { root.INPUTS.reset(storage()); build(); render(); },
      openInputs: function (focusSku) { root.INPUTS_DRAWER.open(ctx, focusSku); },
      go: function (hash) { location.hash = hash; },
      rerender: function () { render(); },
      // pazaryeri: platforms picked in the survey (Q3), manual product map (localStorage), comparison module
      MP: root.MARKETPLACES,
      platforms: function () { return root.PERSONAS.platformsFor(root.PERSONAS.load(root.ONBOARDING.storage())); },
      mpMap: function () { return root.MARKETPLACES.loadMap(storage()); },
      saveMpMap: function (map) { root.MARKETPLACES.saveMap(storage(), map); render(); },
      mp: function () { return root.MARKETPLACES.build(model, ctx.platforms(), ctx.mpMap()); },
      // kurulum state (localStorage spdemo.setup.v1)
      setup: function () { return root.SETUP.load(storage()); },
      saveSetup: function (state) { root.SETUP.save(storage(), state); return state; } };
    root.APP_CTX = ctx;
  }
  var foldObs = new MutationObserver(function (muts) { muts.forEach(function (m) { if (m.target && m.target.closest) { var pg = m.target.closest('.page'); if (pg) root.UI.foldNotes(pg); } }); });
  function render() {
    foldObs.disconnect();
    var r = root.NAV.parseHash(location.hash);
    // the flow owns the first visit: until Kurulum is finished (or skipped to the end) every route goes to #/kurulum
    if (!root.SETUP.isReturning(ctx.setup()) && r.route !== 'kurulum') { location.hash = '#/kurulum'; return; }
    document.body.classList.toggle('setup-mode', r.route === 'kurulum');
    root.NAV.renderNav(nav, r.route);
    var page = root.PAGES[r.route], meta = root.NAV.ROUTES.filter(function (x) { return x.id === r.route; })[0];
    document.title = meta.title + ' · ' + raw.meta.sellerLabel;
    root.DOM.clear(view);
    var container = h('div.page', { 'data-page': r.route });
    view.appendChild(container);
    page.render(container, ctx, r);
    if (r.route !== 'rehber') { root.UI.foldNotes(container); foldObs.observe(container, { childList: true, subtree: true }); }
    if (r.anchor) {
      var el = document.getElementById(r.anchor);
      if (el) { if (el.tagName === 'DETAILS') el.open = true; el.classList.add('target'); el.scrollIntoView({ block: 'start' }); }
    } else root.scrollTo(0, 0);
  }
  if (!raw) { view.appendChild(h('div.empty', null, 'Veri yüklenemedi: data/bundle.js bulunamadı. tools/build_mock.py ile üretin.')); return; }
  build();
  root.ONBOARDING.apply(root.PERSONAS.load(root.ONBOARDING.storage()));
  try { root.localStorage.removeItem('spdemo.theme.v1'); } catch (e) {}   // v4 key; v5 uses spdemo.theme.v2 (light default, dark optional)
  /* theme toggle Açık / Koyu: <head> applies the stored choice before first paint; here we keep the buttons and storage in sync */
  function theme() { return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function syncTheme() { [].forEach.call(document.querySelectorAll('#theme-toggle [data-theme-pick]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-theme-pick') === theme() ? 'true' : 'false'); }); }
  [].forEach.call(document.querySelectorAll('#theme-toggle [data-theme-pick]'), function (b) {
    b.addEventListener('click', function () {
      var t = b.getAttribute('data-theme-pick');
      if (t === 'dark') document.documentElement.setAttribute('data-theme', 'dark'); else document.documentElement.removeAttribute('data-theme');
      try { root.localStorage.setItem('spdemo.theme.v2', t); } catch (e) {}
      syncTheme();
    });
  });
  syncTheme();
  document.getElementById('open-setup').addEventListener('click', function () { if (location.hash === '#/kurulum') render(); else location.hash = '#/kurulum'; });
  document.getElementById('open-modules').addEventListener('click', function () { root.ONBOARDING.panel(ctx, render); });
  document.getElementById('open-inputs').addEventListener('click', function () { ctx.openInputs(); });
  document.getElementById('open-ai').addEventListener('click', function () { root.AI_DRAWER.open(ctx); });
  root.addEventListener('hashchange', render);
  render();
})(typeof self !== 'undefined' ? self : this);
