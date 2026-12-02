/* Aksiyon geçmişi — actions the seller marked "Uygulandı" (localStorage, before-snapshot) and the past action log with before/after. */
(function (root) {
  var h = root.DOM.h, qm = root.DOM.qm, U = root.UI, KEY = 'spdemo.actions.v1';
  function st() { try { return root.localStorage; } catch (e) { return null; } }
  var STORE = {
    load: function () { var s = st(); if (!s) return []; try { return JSON.parse(s.getItem(KEY) || '[]'); } catch (e) { return []; } },
    save: function (list) { var s = st(); if (s) s.setItem(KEY, JSON.stringify(list)); },
    has: function (id) { return STORE.load().some(function (x) { return x.id === id; }); },
    mark: function (ctx, a) {
      var list = STORE.load().filter(function (x) { return x.id !== a.id; });
      list.push({ id: a.id, rule: a.rule, sku: a.sku || null, title: a.title, lever: a.lever, date: ctx.P.TODAY, profitTL: Math.round(a.profitTL),
        before: ctx.E.actionMetric(ctx.model, a) });
      STORE.save(list);
    },
    unmark: function (id) { STORE.save(STORE.load().filter(function (x) { return x.id !== id; })); }
  };
  function render(el, ctx) {
    var F = ctx.F, E = ctx.E, P = ctx.P, model = ctx.model;
    U.pageHead(el, { title: 'Aksiyon geçmişi', what: 'Uyguladığın aksiyonları işaretle: o anki metrik “önce” olarak kaydedilir, sonraki veri yenilemesinde “sonra” ile karşılaştırılır. Bu kayıt uygulama içidir, SP-API’den gelmez.',
      range: F.date(P.TODAY) + ' · anlık', ruleId: 'AKS-01' });
    var mine = STORE.load();
    var s1 = U.section('İşaretlediklerin', mine.length + ' aksiyon · bu tarayıcıda saklanır', qm('AKS-01'));
    var holder = h('div.card', { id: 'aks-mine' });
    function draw() {
      root.DOM.clear(holder); mine = STORE.load();
      if (!mine.length) { holder.appendChild(U.empty('Henüz uygulandı olarak işaretlediğin aksiyon yok.', 'Özet sayfasındaki “Bugün ne yapmalıyım?” listesinde her aksiyonun altında “Uygulandı olarak işaretle” var.')); return; }
      holder.appendChild(U.table([
        { key: 'd', label: 'Tarih', cell: function (x) { return F.date(x.date); } },
        { key: 't', label: 'Aksiyon', cell: function (x) { return h('div', null, h('div', { style: 'font-weight:500' }, x.title), h('div.faint.small', null, x.lever)); } },
        { key: 'r', label: 'Kural', cell: function (x) { return h('a', { href: '#/kurallar#' + x.rule }, x.rule); } },
        { key: 'b', label: 'Önce', right: true, cell: function (x) { return h('span', null, x.before.value === null ? '—' : F.num(x.before.value, x.before.value % 1 ? 1 : 0), h('div.faint.small', null, x.before.metric)); } },
        { key: 'a', label: 'Sonra', right: true, cell: function () { return h('span.faint', null, 'ölçüm bekliyor'); } },
        { key: 'p', label: 'Beklenen kâr etkisi', right: true, cell: function (x) { return F.tlSigned(x.profitTL) + ' / ay'; } },
        { key: 'x', label: '', cell: function (x) { return h('button.btn.link', { type: 'button', onclick: function () { STORE.unmark(x.id); draw(); } }, 'Geri al'); } }
      ], mine));
    }
    draw();
    s1.appendChild(holder); el.appendChild(s1);
    var log = E.actionLog(model);
    var s2 = U.section('Geçmiş aksiyonlar', log.length + ' aksiyon · önce / sonra', qm('AKS-01'));
    s2.appendChild(h('div.card', { id: 'aks-log' }, U.table([
      { key: 'd', label: 'Tarih', cell: function (x) { return F.date(x.date); } },
      { key: 't', label: 'Aksiyon', cell: function (x) { return h('div', null, h('div', { style: 'font-weight:500' }, x.title), x.sku ? h('div.faint.small', null, x.sku) : null); } },
      { key: 'r', label: 'Kural', cell: function (x) { return h('a', { href: '#/kurallar#' + x.rule }, x.rule); } },
      { key: 'm', label: 'Metrik', cell: function (x) { return h('span.muted', null, x.before.metric); } },
      { key: 'b', label: 'Önce', right: true, cell: function (x) { return F.num(x.before.value, x.before.value % 1 ? 1 : 0); } },
      { key: 'a', label: 'Sonra', right: true, cell: function (x) { return F.num(x.after.value, x.after.value % 1 ? 1 : 0); } },
      { key: 'dl', label: 'Fark', right: true, cell: function (x) { return root.DOM.delta(good(x) ? 1 : -1, (x.delta > 0 ? '+' : x.delta < 0 ? '−' : '') + F.num(Math.abs(x.delta), x.delta % 1 ? 1 : 0)); } }
    ], log), h('p.note', null, 'Örnek veri. Canlıda “sonra” değeri aksiyondan 14 gün sonraki veriden ölçülür.')));
    el.appendChild(s2);
  }
  function good(x) { return /maliyet|boşa|adet\b|181|zarar/.test(x.before.metric) && !/stok günü|buy box|dönüşüm|marj/.test(x.before.metric) ? x.delta < 0 : x.delta > 0; }
  root.ACTION_STORE = STORE;
  root.PAGES = root.PAGES || {};
  root.PAGES.aksiyonlar = { render: render };
})(typeof self !== 'undefined' ? self : this);
