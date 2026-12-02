/* Buy box & rakipler — buy box share, price to win, overlapping competitor sellers, who wins where we lose, price wars. */
(function (root) {
  var h = root.DOM.h, qm = root.DOM.qm, U = root.UI;
  function chText(c) { return c.fba ? 'FBA' : (c.prime ? 'SF (Prime)' : 'MFN'); }
  /* competitor name cell: store name (BB-07 mock) bold + SellerId small; without a profile → SellerId + 'ad bulunamadı'. 'profil' is a plain link, never a fetch. */
  function nameCell(c) {
    var link = c.profileUrl ? h('a.small', { href: c.profileUrl, target: '_blank', rel: 'noopener', style: 'margin-left:6px' }, 'profil') : null;
    return c.name ? h('div.comp-name', null, h('div', { style: 'font-weight:600' }, c.name, link), h('div.faint.small', null, c.sellerId))
      : h('div.comp-name', null, h('div', null, c.sellerId), h('div.faint.small', null, 'ad bulunamadı'));
  }
  function winnerCell(w, F) { return h('div', null, h('div', null, w.name || w.sellerId), h('div.faint.small', null, (w.name ? w.sellerId + ' · ' : '') + chText(w) + (F ? ' · ' + F.price(w.price) + ' · %' + w.rating + ' olumlu' : ''))); }
  function render(el, ctx) {
    var F = ctx.F, E = ctx.E, P = ctx.P, model = ctx.model, M = P.MONTH, B = E.buyBoxModule(model);
    U.pageHead(el, { title: 'Buy box & rakipler', what: 'Öne çıkan teklif (Sepete ekle düğmesi) kimdeyse satışı o alır. Kutuyu fiyat, gönderim (Prime) ve satıcı metrikleri belirler. Rakipler SP-API’de satıcı kimliğiyle gelir; mağaza adı herkese açık profil sayfasından okunur (BB-07, örnek veri).',
      range: F.monthName(P.MONTH) + ' · son tam ay', ruleId: 'BB-01' });
    el.appendChild(U.kpis([
      { k: 'Buy box payı', v: F.pct(B.weighted), s: 'oturum ağırlıklı, ' + F.monthOnly(M), rule: 'BB-01' },
      { k: 'Kutusu %80’in altında', v: B.lostCount + ' ürün', s: 'kutu sık sık rakipte', rule: 'BB-01', tone: B.lostCount ? 'neg' : null },
      { k: 'Geri kazanılabilir', v: F.num(B.recUnits, 0) + ' adet/ay', s: F.tl(B.recTL) + ' ciro · ' + F.tl(B.recProfit) + ' kâr', rule: 'BB-05' },
      { k: 'Fiyat savaşı', v: B.wars.length + ' ürün', s: 'son ' + P.PRICE_WAR_DAYS + ' günde kutu fiyatı art arda düştü', rule: 'BB-04', tone: B.wars.length ? 'warn' : null }
    ]));
    // lost
    var lost = B.rows.filter(function (r) { return r.lost; });
    var s1 = U.section('Kutuyu kaybettiğin ürünler', 'kazanmak için ne yapmalısın', h('span', null, qm('BB-05'), ' ', qm('BB-06')));
    s1.appendChild(h('div.card', { id: 'bb-lost' }, lost.length ? U.table([
      { key: 'sku', label: 'Ürün', sort: function (r) { return r.sku; }, cell: function (r) { return U.skuCell(r.s, { sim: true }); } },
      { key: 'bb', label: 'Kutu', right: true, sort: function (r) { return r.bb; }, cell: function (r) { return h('span.neg-text', null, F.pct(r.bb, 0)); } },
      { key: 'l', label: 'Senin fiyatın', right: true, sort: function (r) { return r.landed; }, cell: function (r) { return F.price(r.landed); } },
      { key: 'p', label: 'Kazanma fiyatı', right: true, sort: function (r) { return r.priceToWin || 0; }, cell: function (r) { return r.priceToWin !== null ? h('span', { style: 'color:var(--accent);font-weight:600' }, F.price(r.priceToWin)) : h('span.faint', null, r.foepStatus === 'OFFER_NOT_ELIGIBLE' ? 'uygun değil' : '—'); } },
      { key: 'g', label: 'Fark', right: true, sort: function (r) { return r.gap === null ? -1e9 : r.gap; }, cell: function (r) { return r.gap === null ? '—' : (r.gap > 0.005 ? h('span', null, F.price(r.gap) + ' pahalı', h('div.faint.small', null, F.pct(r.gapPct))) : h('span.faint', null, 'fiyat yetiyor')); } },
      { key: 'w', label: 'Kazanan', cell: function (r) { return r.winner ? winnerCell(r.winner, F) : h('span.faint', null, '—'); } },
      { key: 'lv', label: 'Ne yapmalı', cell: function (r) { return h('span.muted', null, r.lever ? r.lever.text : '—'); } },
      { key: 'rec', label: 'Geri kazanılır / ay', right: true, sort: function (r) { return r.recProfit; }, cell: function (r) { return h('span', null, F.num(r.recUnits, 0) + ' adet', h('div.faint.small', null, F.tl(r.recProfit) + ' kâr')); } }
    ], lost, { sortKey: 'rec' }) : U.empty('Kutusu %80’in altında ürün yok.', ''),
      h('p.note', null, 'Kazanma fiyatı = getFeaturedOfferExpectedPriceBatch (FOEP). Geri kazanılır adet = oturum × (kutu sendeyken dönüşüm − bugünkü dönüşüm). Ürün adına tıklayınca simülatörde kazanma fiyatını dene.')));
    el.appendChild(s1);
    // product link → ASIN → that listing's competitors (BB-07). Pure text parsing, no network call.
    var lsec = U.section('Ürün linkinden rakipleri bul', 'amazon.com.tr ürün linki veya ASIN yapıştır', qm('BB-07'));
    var out = h('div', { id: 'bb-link-result' }), inp = h('input.input', { type: 'text', id: 'bb-link', placeholder: 'https://www.amazon.com.tr/dp/B0… veya B0…', 'aria-label': 'Ürün linki veya ASIN', autocomplete: 'off' });
    function parseAsin(t) { var m = /\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})/i.exec(t) || /\b([A-Z0-9]{10})\b/i.exec(t); return m ? m[1].toUpperCase() : null; }
    function lookup() {
      root.DOM.clear(out);
      var t = inp.value.trim(), asin = parseAsin(t);
      if (!t) return;
      if (!asin) { out.appendChild(h('div.info', { 'data-state': 'noasin' }, h('span.dot.warn'), h('span', null, 'Linkte ASIN bulamadım. Ürün linki “/dp/” ile biter: /dp/B0XXXXXXXX; ya da 10 karakterlik ASIN’i yaz.'))); return; }
      var s = model.list.filter(function (x) { return x.asin === asin; })[0];
      if (!s) { out.appendChild(h('div.info', { 'data-state': 'notmine' }, h('span.dot.warn'), h('span', null, asin + ' senin listinglerinde yok. Gerçek üründe bu ASIN için getItemOffersBatch çağrılır ve satıcı kimlikleri gelir; örnek veri yalnızca kendi 120 ürününü içerir.'))); return; }
      var comps = s.offers.competitors;
      out.appendChild(h('div.card', { 'data-state': 'ok', 'data-asin': asin },
        h('div.card-head', null, h('div', null, h('div.card-title', null, E.shortTitle(s)), h('div.faint.small', null, s.sku + ' · ' + asin + ' · kutu payın ' + F.pct(s.months[M].bb, 0))), h('span.spacer'), U.statusChip(comps.length + ' rakip', comps.length ? 'warn' : 'pos')),
        comps.length ? U.table([
          { key: 'n', label: 'Satıcı', cell: nameCell },
          { key: 'ch', label: 'Gönderim', cell: function (c) { return U.statusChip(chText(c), c.prime ? 'accent' : ''); } },
          { key: 'p', label: 'Fiyat', right: true, cell: function (c) { return F.price(c.price); } },
          { key: 'r', label: 'Puan', right: true, cell: function (c) { return c.rating !== null && c.rating !== undefined ? '%' + c.rating : '—'; } },
          { key: 'w', label: 'Kutu', cell: function (c) { return c.winner ? h('span.neg-text', null, 'kutu onda') : h('span.faint', null, '—'); } }
        ], comps) : U.empty('Bu ASIN’de başka satıcı yok; kutu sende.', ''),
        h('p.note', null, 'Satıcı adı SP-API’de yoktur: getItemOffersBatch yalnızca SellerId verir. Gerçek üründe ad, herkese açık satıcı profil sayfasından (amazon.com.tr/sp?seller=<SellerId>) okunur ve tarihle önbelleğe alınır; burada örnek veridir. Hiçbir yere istek gitmez.')));
    }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); lookup(); } });
    lsec.appendChild(h('div.card', null, h('div.row.bb-link-row', null, inp, h('button.btn.primary', { type: 'button', id: 'bb-link-btn', onclick: lookup }, 'Rakipleri göster'),
      h('span.faint.small', null, 'Örnek: ', h('button.btn.link', { type: 'button', id: 'bb-link-sample', onclick: function () { var ex = B.losses[0] || B.rows[0]; inp.value = 'https://www.amazon.com.tr/dp/' + (ex ? ex.asin || ex.s.asin : model.list[0].asin); lookup(); } }, 'kutuyu kaybettiğin bir ürün'))), out));
    el.appendChild(lsec);
    // competitors
    var s2 = U.section('En çok çakıştığın satıcılar', B.competitors.length + ' rakip satıcı · getItemOffersBatch', h('span', null, qm('BB-02'), ' ', qm('BB-07')));
    s2.appendChild(h('div.grid-12', { id: 'bb-top' }, B.competitors.slice(0, 3).map(function (c, i) {
      return h('div.card.g-third', { 'data-comp': c.sellerId }, h('div.card-head', null, h('div', null, h('div.card-title', null, (i + 1) + '. ' + (c.name || c.sellerId)), h('div.faint.small', null, c.name ? c.sellerId : 'ad bulunamadı')), h('span.spacer'), U.statusChip(c.channel, c.prime ? 'accent' : '')),
        h('div.row', { style: 'gap:16px;align-items:center' }, root.CHART.ring(c.winRate, { size: 62, stroke: 7, color: c.winRate >= 0.5 ? 'neg' : (c.winRate > 0 ? 'warn' : 'pos'), center: F.pct(c.winRate, 0) }),
          h('div.kv', { style: 'flex:1' }, h('div.k', null, 'Çakışan ürün'), h('div.v', null, F.num(c.overlap)), h('div.k', null, 'Kutuyu aldığı'), h('div.v', null, F.num(c.wins)), h('div.k', null, 'Puan'), h('div.v', null, c.rating !== null ? '%' + c.rating : '—'))));
    })));
    s2.appendChild(h('div.card', { id: 'bb-competitors' }, U.limitedTable([
      { key: 'id', label: 'Satıcı', sort: function (c) { return c.name || c.sellerId; }, cell: nameCell },
      { key: 'ch', label: 'Gönderim', sort: function (c) { return c.channel; }, cell: function (c) { return U.statusChip(c.channel, c.prime ? 'accent' : ''); } },
      { key: 'r', label: 'Puan', right: true, sort: function (c) { return c.rating || 0; }, cell: function (c) { return h('span', null, c.rating !== null ? '%' + c.rating : '—', h('div.faint.small', null, c.feedbackCount !== null ? F.num(c.feedbackCount) + ' değerlendirme' : '')); } },
      { key: 'o', label: 'Çakışan ürün', right: true, sort: function (c) { return c.overlap; }, cell: function (c) { return h('span', { style: 'font-weight:600' }, F.num(c.overlap)); } },
      { key: 'w', label: 'Kutuyu aldığı', right: true, sort: function (c) { return c.wins; }, cell: function (c) { return c.wins ? h('span.neg-text', null, F.num(c.wins)) : h('span.faint', null, '0'); } },
      { key: 'wr', label: 'Kazanma oranı', right: true, sort: function (c) { return c.winRate; }, cell: function (c) { return h('div.row', { style: 'justify-content:flex-end;gap:8px;align-items:center' }, root.CHART.ring(c.winRate, { size: 36, stroke: 5, color: c.winRate >= 0.5 ? 'neg' : (c.winRate > 0 ? 'warn' : 'pos') }), h('span', null, F.pct(c.winRate, 0))); } },
      { key: 'g', label: 'Aldığında senden', right: true, sort: function (c) { return c.avgGap === null ? 1e9 : c.avgGap; }, cell: function (c) { return c.avgGap === null ? h('span.faint', null, '—') : (c.avgGap < 0 ? F.price(-c.avgGap) + ' ucuz' : F.price(c.avgGap) + ' pahalı'); } }
    ], B.competitors, 10, { sortKey: 'o' }),
      h('p.note', null, 'Prime’lı rakip (FBA veya SF) kutuyu bazen senden pahalıyken de alır: Amazon hızlı teslimatı ve satıcı metriğini fiyatla birlikte tartar. Mağaza adları herkese açık profil sayfasından okunan örnek veridir (BB-07); profili olmayan satıcıda yalnızca kimlik görünür.')));
    el.appendChild(s2);
    // who wins
    var s3 = U.section('Kim kazanıyor, ne kadar ucuz', B.losses.length + ' üründe kutu şu an rakipte', qm('BB-03'));
    s3.appendChild(h('div.card', null, U.limitedTable([
      { key: 'sku', label: 'Ürün', sort: function (r) { return r.sku; }, cell: function (r) { return U.skuCell(r.s, { sim: true }); } },
      { key: 'a', label: 'ASIN', cell: function (r) { return h('span.faint', null, r.asin); } },
      { key: 'w', label: 'Kazanan', sort: function (r) { return r.winner.name || r.winner.sellerId; }, cell: function (r) { return winnerCell(r.winner, null); } },
      { key: 'wp', label: 'Kazanan fiyat', right: true, cell: function (r) { return F.price(r.winnerPrice); } },
      { key: 'o', label: 'Senin fiyatın', right: true, cell: function (r) { return F.price(r.ours); } },
      { key: 'd', label: 'Fark', right: true, sort: function (r) { return r.diff; }, cell: function (r) { return r.diff > 0.005 ? h('span.neg-text', null, F.price(r.diff) + ' pahalısın') : h('span.muted', null, F.price(-r.diff) + ' ucuzsun, yine kaybediyorsun'); } },
      { key: 'bb', label: 'Kutu payın', right: true, sort: function (r) { return r.bb; }, cell: function (r) { return F.pct(r.bb, 0); } }
    ], B.losses, 15, { sortKey: 'd' })));
    el.appendChild(s3);
    // price wars
    var s4 = U.section('Fiyat savaşı uyarıları', 'ANY_OFFER_CHANGED, son ' + P.PRICE_WAR_DAYS + ' gün', qm('BB-04'));
    var warCards = B.wars.map(function (w) {
      var s = w.s;
      return h('div.card', { 'data-war': w.sku }, h('div.card-head', null, h('div', null, h('div.card-title', null, s ? E.shortTitle(s) : w.asin), h('div.faint.small', null, (w.sku || '') + ' · ' + w.asin)), h('span.spacer'), U.statusChip('−' + F.pct(w.drop), 'warn')),
        root.CHART.spark(w.events.map(function (e) { return e.price; }), w.breakEven, 260, 56),
        h('div.kv', { style: 'margin-top:12px' }, h('div.k', null, 'Kutu fiyatı ' + F.dateShort(w.events[0].date)), h('div.v', null, F.price(w.first)),
          h('div.k', null, 'Kutu fiyatı ' + F.dateShort(w.events[w.events.length - 1].date)), h('div.v', null, F.price(w.last)),
          h('div.k', null, 'Senin başa baş fiyatın (kesikli çizgi)'), h('div.v', null, w.breakEven ? F.price(Math.ceil(w.breakEven)) : '—')),
        h('p.note', null, w.breakEven && w.last < w.breakEven ? 'Kutu fiyatı başa başın altına indi: takip edersen zarar edersin.' : w.events.length + ' fiyat düşüşü: takip etmeden önce simülatörde marjı gör. ', s ? h('a', { href: '#/simulator?sku=' + encodeURIComponent(s.sku) }, 'Simülatörde aç') : null));
    });
    s4.appendChild(warCards.length ? h('div.grid-3', null, warCards) : h('div.card', null, U.empty('Son ' + P.PRICE_WAR_DAYS + ' günde fiyat savaşı yok.', '')));
    if (B.pricingHealth.length) {
      s4.appendChild(h('div.card', { style: 'margin-top:16px' }, h('div.card-head', null, h('div.card-title', null, 'PRICING_HEALTH bildirimleri'), h('span.faint.small', null, 'teklif kutuya uygunluğunu kaybetti')),
        U.table([
          { key: 'd', label: 'Tarih', cell: function (r) { return F.date(r.date); } },
          { key: 's', label: 'Ürün', cell: function (r) { return r.s ? U.skuCell(r.s) : r.asin; } },
          { key: 'i', label: 'Sorun', cell: function (r) { return r.issue === 'BuyBoxDisqualification' ? 'Kutudan çıkarıldı (fiyat referansın üstünde)' : r.issue; } },
          { key: 'p', label: 'Senin fiyatın', right: true, cell: function (r) { return F.price(r.landed); } }
        ], B.pricingHealth)));
    }
    el.appendChild(s4);
  }
  root.PAGES = root.PAGES || {};
  root.PAGES.buybox = { render: render };
})(typeof self !== 'undefined' ? self : this);
