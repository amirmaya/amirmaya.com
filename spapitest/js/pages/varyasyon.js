/* Varyasyon sağlığı — catalog families (parent → children) with status chips, one-line fix per broken family, impact ₺, CSV. VAR-01…05. */
(function (root) {
  var h = root.DOM.h, qm = root.DOM.qm, U = root.UI;
  var STATUS = { ok: ['bağlı', 'pos'], detached: ['kopuk', 'warn'], orphan: ['yetim', 'neg'], mismatch: ['uyumsuz', 'warn'] };
  var KIND = { split: 'bölünmüş aile', orphan: 'yetim beden', empty: 'çocuksuz ebeveyn', mismatch: 'özellik uyumsuz' };
  var FIELD = { size_name: 'beden', brand: 'marka', variation_theme: 'tema', item_name: 'başlık' };
  function familyCard(f, ctx) {
    var F = ctx.F, P = ctx.P, M = P.MONTH, mis = {};
    f.mismatches.forEach(function (x) { (mis[x.sku] = mis[x.sku] || []).push(x); });
    function row(s, status) {
      var st = mis[s.sku] && status === 'ok' ? 'mismatch' : status, chip = STATUS[st];
      var note = '';
      if (status === 'detached') note = s.catalog.parentSku + ' altında';
      else if (status === 'orphan') note = 'ebeveyn yok';
      if (mis[s.sku]) note = (note ? note + ' · ' : '') + mis[s.sku].map(function (x) { return FIELD[x.field] + ' “' + x.got + '” (beklenen “' + x.expected + '”)'; }).join(', ');
      return h('div.fam-row', { 'data-status': st }, h('span', { class: 'chip ' + chip[1] }, chip[0]),
        h('div', null, h('div', null, s.sku), note ? h('div.faint.small', null, note) : null),
        h('div.faint.small', null, s.catalog && s.catalog.attributes.size_name ? 'beden ' + s.catalog.attributes.size_name : ''),
        h('div.r.small', null, F.num(s.months[M].units) + ' adet'));
    }
    var rows = f.children.map(function (s) { return row(s, 'ok'); }).concat(f.detached.map(function (s) { return row(s, 'detached'); }), f.orphans.map(function (s) { return row(s, 'orphan'); }));
    return h('div.card.fam-card', { 'data-family': f.parentSku, 'data-kind': f.kind },
      h('div.card-head', null, h('div.card-title', null, f.name), h('span.spacer'), f.broken ? U.statusChip(KIND[f.kind] || f.kind, f.kind === 'orphan' ? 'neg' : 'warn') : U.statusChip('sağlam', 'pos')),
      h('div.fam-parent', null, h('span.chip.plat', null, 'ebeveyn'), h('span', null, f.parentSku + ' · ' + f.parentAsin), h('span.faint', null, ' · tema ' + (f.theme || '—'))),
      rows.length ? h('div.fam-rows', null, rows) : U.empty('Bu ebeveynin altında çocuk yok.', 'Çocukları bağla ya da ebeveyn listingini kapat.'),
      f.broken ? h('p.fix-line', { title: f.fix }, h('strong', null, 'Düzeltme: '), f.fix.split(' → ')[f.fix.indexOf(' → ') >= 0 ? 1 : 0]) : null,
      f.broken ? h('p.note', null, f.affected.length ? f.affected.length + ' beden etkileniyor · ' + F.monthOnly(M) + ' satışı ' + F.tl(f.impactTL) + ' (' + F.num(f.units) + ' adet)' : 'Satış etkisi yok (çocuk yok).', ' ', qm('VAR-05')) : null);
  }
  function render(el, ctx) {
    var F = ctx.F, E = ctx.E, P = ctx.P, model = ctx.model, V = E.variationModule(model);
    var broken = V.families.filter(function (f) { return f.broken; }), fine = V.families.filter(function (f) { return !f.broken; });
    U.pageHead(el, { title: 'Varyasyon sağlığı', what: 'Bedenler tek ebeveyn altında durmalı. Kopuk veya yetim beden ürün sayfasında seçilemez, yorumlar ve sıralama bölünür; uyuşmayan özellik beden seçicisini yanıltır.',
      range: F.date(P.TODAY) + ' · anlık katalog', ruleId: 'VAR-01',
      right: h('button.btn.primary', { type: 'button', id: 'var-csv', onclick: function () { U.download('korayspor-varyasyon-duzeltme.csv', E.variationCsv(V)); } }, 'Düzeltme listesini indir (CSV)') });
    el.appendChild(U.kpis([
      { k: 'Kırık aile', v: V.brokenCount + ' / ' + V.total, s: 'aile', rule: 'VAR-01', tone: V.brokenCount ? 'warn' : 'pos', id: 'var-broken' },
      { k: 'Etkilenen beden', v: V.affectedCount + ' ürün', s: 'kopuk, yetim veya özelliği uyuşmayan', rule: 'VAR-02', tone: V.affectedCount ? 'warn' : null },
      { k: 'Etki', v: F.tl(V.impactTL), s: 'etkilenen bedenlerin ' + F.monthOnly(P.MONTH) + ' satışı', rule: 'VAR-05' }
    ]));
    var s1 = U.section('Kırık aileler', 'Catalog Items relationships · parentAsins / childAsins', h('span', null, qm('VAR-02'), ' ', qm('VAR-03'), ' ', qm('VAR-04')));
    s1.appendChild(broken.length ? h('div.grid-2', null, broken.map(function (f) { return familyCard(f, ctx); })) : h('div.card', null, U.empty('Kırık aile yok.', 'Her beden kendi ebeveynine bağlı.')));
    el.appendChild(s1);
    var s2 = U.section('Sağlam aileler', fine.length + ' aile');
    s2.appendChild(h('div.card', null, fine.length ? U.limitedTable([
      { key: 'n', label: 'Aile', sort: function (f) { return f.name; }, cell: function (f) { return h('div', null, h('div', null, f.name), h('div.faint.small', null, f.parentSku + ' · ' + f.parentAsin)); } },
      { key: 't', label: 'Tema', cell: function (f) { return f.theme || '—'; } },
      { key: 'c', label: 'Beden', right: true, sort: function (f) { return f.children.length; }, cell: function (f) { return F.num(f.children.length); } },
      { key: 'u', label: F.monthOnly(P.MONTH) + ' adet', right: true, sort: function (f) { return E.sumBy(f.children, function (s) { return s.months[P.MONTH].units; }); }, cell: function (f) { return F.num(E.sumBy(f.children, function (s) { return s.months[P.MONTH].units; })); } }
    ], fine, 8, { sortKey: 'u' }) : U.empty('Sağlam aile yok.', ''),
      h('p.note', null, 'Aksesuarlar (çanta, matara, bere) tek ürün olarak satılır, aile kontrolüne girmez. Bölünmüş aileler ', h('a', { href: '#/listing' }, 'Listing & varyasyon'), ' sayfasındaki LST-03 ile aynı testle bulunur.')));
    el.appendChild(s2);
  }
  root.PAGES = root.PAGES || {};
  root.PAGES.varyasyon = { render: render };
})(typeof self !== 'undefined' ? self : this);
