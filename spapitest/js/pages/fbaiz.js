/* FBA stok izi — per-SKU timeline (gönderildi → teslim alındı → kayboldu → bulundu / tazmin → removal → geri gönderildi),
   KPIs kayıp adet / tazmin edilen / tazmin bekleyen / iadede, "Tazminat talebi aç" and "Gelen sevkiyatta fark" lists. FBZ-01…05. */
(function (root) {
  var h = root.DOM.h, qm = root.DOM.qm, U = root.UI;
  var REMOVAL_TYPE = { Disposal: 'imha', Return: 'sana geri gönderim', Liquidation: 'tasfiye' };
  function step(e, F) {
    var label = '', detail = [], tone = '';
    if (e.qty !== undefined && e.qty !== null && e.kind !== 'pending') detail.push(F.num(e.qty) + ' adet');
    if (e.fc) detail.push('depo ' + e.fc);
    switch (e.kind) {
      case 'shipped': label = 'Gönderildi'; detail.push('sevkiyat ' + e.ref); break;
      case 'received': label = 'Teslim alındı'; if (e.gap > 0) { detail.push('fark ' + F.num(e.gap) + ' adet' + (e.closed ? ' (kapatıldı: tazminat adayı)' : ' (sayım sürüyor)')); tone = e.closed ? 'neg' : 'warn'; } else tone = 'pos'; break;
      case 'lost': label = 'Depoda kayboldu'; tone = 'neg'; if (e.tl) detail.push('maliyet ' + F.tl(e.tl)); break;
      case 'damaged': label = 'Depoda hasar gördü'; tone = 'neg'; if (e.tl) detail.push('maliyet ' + F.tl(e.tl)); break;
      case 'found': label = 'Bulundu'; tone = 'pos'; break;
      case 'disposed': label = 'İmha edildi'; tone = 'warn'; break;
      case 'reimbursed': label = 'Tazmin edildi'; tone = 'pos'; detail.unshift(F.tl(e.tl)); detail.push(e.reason + (e.matched ? '' : ' · eşleşen kayıp olayı yok')); break;
      case 'removal': label = 'Removal emri verildi'; tone = 'warn'; detail.push(REMOVAL_TYPE[e.type] || e.type); if (e.tl) detail.push('ücret ' + F.tl(e.tl)); break;
      case 'returned':
        if (e.pending) { label = e.type === 'Return' ? 'Sana geri gönderilecek (işlemde)' : 'İmha işlemde'; tone = 'warn'; }
        else { label = e.type === 'Return' ? 'Sana geri gönderildi' : 'İmha tamamlandı'; tone = 'pos'; }
        break;
      case 'pending':
        label = e.early ? 'Tazmin bekliyor' : 'Tazmin bekliyor → talep aç'; tone = 'neg';
        detail = [F.num(e.qty) + ' adet', F.tl(e.tl), e.early ? 'talep için ' + e.daysLeft + ' gün kaldı' : e.days + ' gün geçti'];
        break;
      default: label = e.kind;
    }
    return h('li.tl-step', { 'data-kind': e.kind }, h('span', { class: 'tl-dot' + (tone ? ' ' + tone : '') }), h('span.tl-date', null, F.dateShort(e.date)),
      h('div.tl-body', null, h('div.tl-label', null, label), detail.length ? h('div.faint.small', null, detail.join(' · ')) : null));
  }
  function render(el, ctx) {
    var F = ctx.F, E = ctx.E, P = ctx.P, model = ctx.model, T = E.fbaTraceModule(model);
    U.pageHead(el, { title: 'FBA stok izi', what: 'Her adedin depodaki izi: gönderildi, teslim alındı, kayboldu, bulundu, tazmin edildi, geri çekildi. Bekleme süresi dolmuş kayıp için tazminat talebi açarsın.',
      range: F.date(P.TODAY) + ' · tüm hareketler', ruleId: 'FBZ-01' });
    el.appendChild(U.kpis([
      { k: 'Kayıp adet', v: F.num(T.lostUnits) + ' adet', s: 'kayıp − bulunan', rule: 'FBZ-02', tone: T.lostUnits ? 'neg' : 'pos' },
      { k: 'Tazmin edilen', v: F.tl(T.reimbursedTL), s: 'onaylanan tazminatlar', rule: 'FBZ-03', tone: 'pos' },
      { k: 'Tazmin bekleyen', v: F.tl(T.pendingTL), s: T.claims.length + ' üründe talep açılabilir' + (T.waiting.length ? ', ' + T.waiting.length + ' ürün süre bekliyor' : ''), rule: 'FBZ-04', tone: T.pendingTL ? 'neg' : 'pos', id: 'fbz-pending' },
      { k: 'İadede olan', v: F.num(T.inRemoval) + ' adet', s: 'removal işlemde', rule: 'FBZ-05', tone: T.inRemoval ? 'warn' : null }
    ]));
    var s1 = U.section('Tazminat talebi aç', 'kayıp ' + P.REIMB_ELIGIBLE_DAYS + ' günü geçti, tazminat gelmedi', qm('FBZ-04'));
    s1.appendChild(h('div.card', { id: 'fbz-claims' }, T.claims.length ? U.table([
      { key: 's', label: 'Ürün', cell: function (r) { return U.skuCell(r.s); } },
      { key: 'd', label: 'Kayıp tarihi', sort: function (r) { return r.lostDate; }, cell: function (r) { return h('div', null, F.date(r.lostDate), h('div.faint.small', null, r.fc ? 'depo ' + r.fc : '')); } },
      { key: 'q', label: 'Açık adet', right: true, sort: function (r) { return r.qty; }, cell: function (r) { return F.num(r.qty); } },
      { key: 'w', label: 'Bekleme', right: true, sort: function (r) { return r.daysWaiting; }, cell: function (r) { return r.daysWaiting + ' gün'; } },
      { key: 't', label: 'Maliyet', right: true, sort: function (r) { return r.tl; }, cell: function (r) { return h('span', { style: 'font-weight:600' }, F.tl(r.tl)); } },
      { key: 'a', label: 'Ne yapmalı', cell: function (r) { return h('div.fix-line', null, 'Seller Central › Tazminat talebi: ' + r.sku + ', ' + F.date(r.lostDate) + ', ' + F.num(r.qty) + ' adet'); } }
    ], T.claims, { sortKey: 't' }) : U.empty('Talep açılacak kayıp yok.', 'Kayıplar bulundu ya da tazmin edildi.'),
      T.waiting.length ? h('p.note', null, 'Süresi dolmayı bekleyen: ' + T.waiting.map(function (w) { return w.sku + ' (' + F.num(w.qty) + ' adet, ' + w.daysLeft + ' gün kaldı)'; }).join(', ') + '.') : null));
    el.appendChild(s1);
    var s2 = U.section('SKU zaman çizelgesi', T.bySku.length + ' ürün hareket gördü', h('span', null, qm('FBZ-01'), ' ', qm('FBZ-03')));
    s2.appendChild(T.bySku.length ? h('div.grid-2', null, T.bySku.map(function (r) {
      var chip = r.claim ? U.statusChip('tazmin bekliyor', 'neg') : (r.lostNet > 0 ? U.statusChip('kayıp tazmin edildi', 'pos') : null);
      return h('div.card.tl-card', { 'data-sku': r.sku }, h('div.card-head', null, U.skuCell(r.s), h('span.spacer'), chip),
        h('ol.tl-steps', null, r.timeline.map(function (e) { return step(e, F); })));
    })) : h('div.card', null, U.empty('Hareket yok.', '')));
    el.appendChild(s2);
    var s3 = U.section('Gelen sevkiyatta fark', 'gönderilen − teslim alınan', qm('FBZ-05'));
    s3.appendChild(h('div.card', { id: 'fbz-gaps' }, T.inboundGaps.length ? U.table([
      { key: 'i', label: 'Sevkiyat', cell: function (g) { return h('div', null, h('div', null, g.id), h('div.faint.small', null, 'depo ' + g.fc + ' · ' + F.date(g.eta))); } },
      { key: 'st', label: 'Durum', cell: function (g) { return U.statusChip(g.closed ? 'kapatıldı' : 'teslim alınıyor', g.closed ? 'neg' : 'warn'); } },
      { key: 'p', label: 'Ürünler', cell: function (g) { return h('div', null, g.items.map(function (it) { return h('div.small', null, it.sku + ': ' + F.num(it.shipped) + ' → ' + F.num(it.received) + ' (eksik ' + F.num(it.missing) + ')'); })); } },
      { key: 'm', label: 'Eksik', right: true, sort: function (g) { return g.missing; }, cell: function (g) { return F.num(g.missing) + ' adet'; } },
      { key: 't', label: 'Maliyet', right: true, sort: function (g) { return g.missingCogs; }, cell: function (g) { return F.tl(g.missingCogs); } },
      { key: 'a', label: 'Ne yapmalı', cell: function (g) { return h('div.fix-line', null, g.closed ? 'Sevkiyat kapatıldı: eksik adet için tazminat talebi aç' : 'Sayım bitmeden talep açılmaz; kapanınca kontrol et'); } }
    ], T.inboundGaps, { sortKey: 'm' }) : U.empty('Gelen sevkiyatlarda fark yok.', ''),
      h('p.note', null, 'Sevkiyat ayrıntıları ', h('a', { href: '#/stok?tab=gelen' }, 'Stok (FBA) › Gelen'), ' sekmesinde.')));
    el.appendChild(s3);
  }
  root.PAGES = root.PAGES || {};
  root.PAGES.fbaiz = { render: render };
})(typeof self !== 'undefined' ? self : this);
