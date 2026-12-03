/* Kurallar — causal model + every rule with formula, live parameters and source endpoints.
   v5: one line per rule (id · title · badges); the formula / threshold / sources open on click (<details>). #/kurallar#ID opens that rule (app.js). */
(function (root) {
  var h = root.DOM.h;
  function render(el, ctx) {
    var R = ctx.R, P = ctx.P;
    root.UI.pageHead(el, { title: 'Kurallar', what: 'Ekrandaki her ₺ ve her “neden” aşağıdaki kurallardan birinden gelir. Kurallar sabittir, aynı veriyle her zaman aynı sonucu verir. AI rakam üretmez.',
      range: ctx.F.monthName(P.MONTH) + ' · son tam ay' });

    var honesty = h('div.card.honesty', null, h('div.card-title', null, 'Veri dürüstlüğü'),
      h('ul', null,
        h('li', null, 'Örnek veri; hiçbir SP-API veya Ads API çağrısı yok.'),
        h('li', null, 'Komisyon ve FBA ücretleri örnek oran.'),
        h('li', null, 'Seller Flex bir çıkarım: Prime rozetli, Amazon göndermiyor.'),
        h('li', null, 'Deal tavanı ve simülatör talep modeli varsayım.'),
        h('li', null, 'Reklam verisi Ads API’den, ayrı yetkiyle.'),
        h('li', null, 'Ürün maliyetini sen girersin; Amazon bilmez.')));
    el.appendChild(honesty);

    var causal = h('section.section', null, h('div.section-head', null, h('h2', null, 'Girdi → çıktı'), h('span.meta', null, 'ciro bir çıktıdır')));
    var tb = h('tbody');
    R.CAUSAL.forEach(function (c) {
      tb.appendChild(h('tr', null, h('td', { style: 'font-weight:600' }, c.girdi), h('td', null, c.mekanizma), h('td', null, c.cikti),
        h('td', null, c.kural.split(', ').map(function (id, i) { var base = id.replace(/….*/, ''); return [i ? ', ' : '', R.rule(base) ? h('a', { href: '#/kurallar#' + base }, id) : id]; })),
        h('td.faint', null, c.kaynak)));
    });
    causal.appendChild(h('details.card.fold-card', { style: 'padding:8px 16px' }, h('summary', null, 'Tabloyu aç (' + R.CAUSAL.length + ' girdi)'), h('div.tbl-wrap', null, h('table.tbl', null,
      h('thead', null, h('tr', null, h('th', null, 'Girdi'), h('th', null, 'Mekanizma'), h('th', null, 'Çıktı'), h('th', null, 'Kural'), h('th', null, 'Kaynak'))), tb))));
    el.appendChild(causal);

    R.MODULE_ORDER.forEach(function (mod) {
      var rules = R.RULES.filter(function (r) { return r.module === mod; }).sort(function (a, b) {
        var x = a.id.split('-'), y = b.id.split('-'); return x[0] === y[0] ? +x[1] - +y[1] : (x[0] < y[0] ? -1 : 1); });
      if (!rules.length) return;
      var sec = h('section.section', null, h('div.section-head', null, h('h2', null, mod), h('span.meta', null, rules.length + ' kural')));
      var card = h('div.card');
      rules.forEach(function (r) {
        card.appendChild(h('details.rule', { id: r.id },
          h('summary.rule-head', null, h('span.rule-id', null, r.id), h('span.rule-title', null, r.title),
            r.badges.map(function (b) { return h('span', { class: 'chip' + (b === 'girdi' ? ' manual' : b === 'Ads API' ? ' ads' : '') }, b); })),
          h('dl.rule-grid', null,
            h('dt', null, 'Zincir'), h('dd', null, root.DOM.chain([r.chain.girdi, r.chain.mekanizma, r.chain.cikti])),
            h('dt', null, 'Formül'), h('dd', null, r.formula),
            h('dt', null, 'Eşik / parametre'), h('dd', null, r.threshold(P)),
            h('dt', null, 'Kaynak'), h('dd', null, r.sources.map(function (s, i) { return [i ? ' · ' : '', s.doc ? h('a', { href: s.doc, target: '_blank', rel: 'noopener' }, s.name) : s.name]; })),
            r.note ? [h('dt', null, 'Not'), h('dd.muted', null, r.note)] : null)));
      });
      sec.appendChild(card);
      el.appendChild(sec);
    });
  }
  root.PAGES = root.PAGES || {};
  root.PAGES.kurallar = { render: render };
})(typeof self !== 'undefined' ? self : this);
