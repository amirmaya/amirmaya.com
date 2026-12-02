/* Ayarlar — #/ayarlar?tab=baglantilar|maliyet|moduller. Bağlantılar: per-platform status table (#conn-table), the connection cards
   (root.PAZAR.connCard) and the unmatched / manual-map section; the other tabs open the existing drawers / panel / theme toggle. */
(function (root) {
  var h = root.DOM.h, U = root.UI;
  var TABS = [{ id: 'baglantilar', label: 'Bağlantılar' }, { id: 'maliyet', label: 'Maliyetlerim' }, { id: 'moduller', label: 'Modüller' }];
  function render(el, ctx, r) {
    var tab = (r && r.query && r.query.tab) || 'baglantilar';
    if (!TABS.some(function (t) { return t.id === tab; })) tab = 'baglantilar';
    var F = ctx.F, P = ctx.P;
    U.pageHead(el, { title: 'Ayarlar', what: 'Bağlantılar, maliyet girişi ve açık modüller. Demo: hiçbir anahtar saklanmaz, hiçbir yere istek gitmez.',
      range: F.date(P.TODAY) + ' · anlık', ruleId: 'PZR-01', right: h('span.chip.warn', null, 'Demo · örnek veriler') });
    el.appendChild(U.tabs(TABS.map(function (t) { return { id: t.id, label: t.label, href: '#/ayarlar?tab=' + t.id }; }), tab));
    var body = h('div.tab-body', { style: 'margin-top:24px' });
    el.appendChild(body);
    PANE[tab](ctx, body);
  }
  var PANE = {};
  PANE.baglantilar = function (ctx, body) {
    var PZ = root.PAZAR, plats = ctx.platforms();
    var rows = ['amazon'].concat(plats).map(function (p) { return PZ.statusRow(ctx, p); });
    body.appendChild(h('div.card', { id: 'conn-table' }, h('div.card-title', null, 'Bağlantı durumu'),
      h('table.tbl.conn-tbl', null, h('thead', null, h('tr', null, h('th', null, 'Platform'), h('th', null, 'Durum'), h('th', null, 'Son senkron'), h('th', null, 'Eşleşme'))),
        h('tbody', null, rows.map(function (x) {
          return h('tr', { 'data-plat': x.p }, h('td', null, h('b', null, x.label)), h('td', null, h('span', { class: 'chip ' + (x.on ? 'pos' : '') }, x.on ? 'Bağlı' : 'Bağlı değil')),
            h('td.tnum', null, x.at), h('td', null, x.text));
        })))));
    if (!root.MODULES.isEnabled('pazarstok')) body.appendChild(h('div.info', { style: 'margin-top:16px' }, h('span.dot'), h('span', null, 'Pazaryeri karşılaştırma modülleri kapalı (ankette yalnızca Amazon seçildi). Bağlantı burada kurulabilir; modülleri Modüller sekmesinden açarsın.')));
    var sec = U.section('Mağaza bağlantıları', plats.map(function (p) { return root.MARKETPLACES.LABEL[p]; }).join(' · '), null);
    sec.appendChild(PZ.connWarning());
    sec.appendChild(h('div.grid.conn-grid', null, plats.map(function (p) { return PZ.connCard(ctx, p, function () { ctx.rerender(); }); })));
    body.appendChild(sec);
    body.appendChild(PZ.unmatchedSection(ctx));
  };
  PANE.maliyet = function (ctx, body) {
    var F = ctx.F, n = ctx.model.list.filter(function (s) { return s.cogsSource === 'varsayılan'; }).length;
    body.appendChild(h('div.card', null, h('div.card-title', null, 'Maliyetlerim'),
      h('p.muted', { style: 'margin-top:6px' }, 'Ürün maliyeti, kendi kargon, sabit giderler ve hedef net kâr. Amazon bu bilgiyi bilmez; girdiğin değerler yalnızca bu tarayıcıda saklanır (spdemo.inputs.v1).'),
      h('p', { style: 'margin-top:12px' }, 'Varsayılan maliyetle duran ürün: ', h('b', null, String(n)), ' / ' + ctx.model.list.length + ' · hedef net kâr ', h('b', null, F.pct(ctx.inputs.targetMargin, 0))),
      h('div.row', { style: 'margin-top:16px' }, h('button.btn.primary', { type: 'button', id: 'ayar-open-inputs', onclick: function () { ctx.openInputs(); } }, 'Maliyetlerim panelini aç'),
        h('a.btn', { href: '#/kurulum?step=maliyet' }, 'Kurulum adımını aç'))));
  };
  PANE.moduller = function (ctx, body) {
    var on = root.MODULES.enabled().filter(function (r) { return !r.hidden && !r.foot && !r.core; });
    body.appendChild(h('div.card', null, h('div.card-title', null, 'Modüller'),
      h('p.muted', { style: 'margin-top:6px' }, 'Senin seçimin: ' + root.ONBOARDING.summary(root.PERSONAS.load(root.ONBOARDING.storage()))),
      h('p', { style: 'margin-top:12px' }, 'Açık modüller: ', h('b', null, on.map(function (r) { return r.label; }).join(', ') || 'yok')),
      h('div.row', { style: 'margin-top:16px' }, h('button.btn.primary', { type: 'button', id: 'ayar-open-modules', onclick: function () { root.ONBOARDING.panel(ctx, ctx.rerender); } }, 'Modüller panelini aç'),
        h('a.btn', { href: '#/kurulum?step=anket' }, 'Anketi kurulumda tekrar yap'))));
  };
  root.PAGES = root.PAGES || {};
  root.PAGES.ayarlar = { render: render };
})(typeof self !== 'undefined' ? self : this);
