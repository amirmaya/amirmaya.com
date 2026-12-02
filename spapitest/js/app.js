/* Boot: bundle → inputs → model → router. */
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
      // pazaryeri: platforms picked in the survey (Q3), manual product map (localStorage), comparison module
      MP: root.MARKETPLACES,
      platforms: function () { return root.PERSONAS.platformsFor(root.PERSONAS.load(root.ONBOARDING.storage())); },
      mpMap: function () { return root.MARKETPLACES.loadMap(storage()); },
      saveMpMap: function (map) { root.MARKETPLACES.saveMap(storage(), map); render(); },
      mp: function () { return root.MARKETPLACES.build(model, ctx.platforms(), ctx.mpMap()); } };
    root.APP_CTX = ctx;
  }
  function render() {
    var r = root.NAV.parseHash(location.hash);
    root.NAV.renderNav(nav, r.route);
    var page = root.PAGES[r.route], meta = root.NAV.ROUTES.filter(function (x) { return x.id === r.route; })[0];
    document.title = meta.title + ' · ' + raw.meta.sellerLabel;
    root.DOM.clear(view);
    var container = h('div.page', { 'data-page': r.route });
    view.appendChild(container);
    page.render(container, ctx, r);
    if (r.anchor) {
      var el = document.getElementById(r.anchor);
      if (el) { el.classList.add('target'); el.scrollIntoView({ block: 'start' }); }
    } else root.scrollTo(0, 0);
  }
  if (!raw) { view.appendChild(h('div.empty', null, 'Veri yüklenemedi: data/bundle.js bulunamadı. tools/build_mock.py ile üretin.')); return; }
  build();
  var persona = root.PERSONAS.load(root.ONBOARDING.storage());
  root.ONBOARDING.apply(persona);
  document.getElementById('open-modules').addEventListener('click', function () { root.ONBOARDING.panel(ctx, render); });
  document.getElementById('open-inputs').addEventListener('click', function () { ctx.openInputs(); });
  document.getElementById('open-ai').addEventListener('click', function () { root.AI_DRAWER.open(ctx); });
  root.addEventListener('hashchange', render);
  render();
  if (!persona) root.ONBOARDING.survey(function (s) {
    root.ONBOARDING.apply(s);
    // first survey with Trendyol / Hepsiburada picked → start at the (mock) connection screen
    if (s && !s.skipped && s.answers && s.answers.markets && s.answers.markets.length > 1) location.hash = '#/pazarbaglanti';
    render();
  });
})(typeof self !== 'undefined' ? self : this);
