/* Pazaryeri karşılaştırma — three pages (stok, kârlılık, fiyat) + the connection pieces (root.PAZAR: connCard, connWarning, statusRow,
   unmatchedSection) used by Kurulum step 4 and Ayarlar → Bağlantılar; #/pazarbaglanti redirects there. Data from MARKETPLACES.build (PZR-* rules).
   Platform names are the seller's own store accounts; no live call is made. */
(function (root) {
  var h = root.DOM.h, U = root.UI;
  function L(p) { return root.MARKETPLACES.LABEL[p]; }
  function sess() { try { return root.sessionStorage; } catch (e) { return null; } }
  function matchedLine(mp, F) {
    return mp.platforms.map(function (p) { var x = mp.summary.matched[p]; return x ? L(p) + ' ' + F.num(x.matched) + ' / ' + F.num(x.total) : null; }).filter(Boolean).join(' · ');
  }
  function demoBanner(ctx, mp) {
    var conn = root.MARKETPLACES.loadConn(sess()), missing = mp.platforms.filter(function (p) { return !conn[p]; });
    if (!missing.length) return null;
    return h('div.info', { style: 'margin-bottom:16px' }, h('span.dot'), h('span', null, 'Demo: ' + missing.map(L).join(' ve ') + ' bağlantısı kurulmadı; örnek veri yine görünür. '),
      h('a', { href: '#/ayarlar?tab=baglantilar' }, 'Ayarlar → Bağlantılar'));
  }
  function platChip(p) { return h('span.chip.plat', { 'data-plat': p }, L(p)); }
  function stockCell(F, stock, v, cover, P) {
    var E = root.ENGINE;
    return h('span', null, h('b', null, F.num(stock)), h('div.faint.small', null, 'hız ' + F.num(v, 1) + '/gün' + (cover !== null ? ' · ' : ''), cover !== null ? U.bandChip(E.coverBand(cover, P), cover, F) : null));
  }
  function marginCell(F, u) {
    if (!u) return h('span.faint', null, '—');
    return h('span', null, h('span', { class: u.margin < 0 ? 'neg-text' : '', style: 'font-weight:600' }, F.tl(u.margin)), h('div.faint.small', null, F.pct(u.marginPct)), h('div', { style: 'margin-top:2px' }, U.targetChip(u)));
  }
  // ------------------------------------------------------------------ bağlantı pieces (shared by Kurulum step 4 and Ayarlar → Bağlantılar)
  function field(id, label, type, help) {
    return h('div.field.conn-field', null, h('label', { htmlFor: id }, label, help ? h('small', null, help) : null), h('input', { type: type || 'text', id: id, autocomplete: 'off', placeholder: 'demo' }));
  }
  /* status line inside a connection card: "Bağlı değil" or "Bağlandı, N ürün" (N = products in the platform store) + "a / b ürün eşleşti" */
  function connStatus(ctx, p, conn, mp) {
    var F = ctx.F, c = conn[p], m = mp.match[p];
    if (!c) return h('div.conn-status', { id: 'conn-status-' + p }, h('span.chip', null, 'Bağlı değil'), h('span.faint.small', null, 'Alanları doldur ve Bağlan’a bas (demo).'));
    return h('div.conn-status', { id: 'conn-status-' + p }, h('span.chip.pos', null, 'Bağlandı, ' + F.num(m.platformTotal) + ' ürün'),
      h('span', { id: 'conn-match-' + p, style: 'font-weight:600' }, F.num(m.matched) + ' / ' + F.num(m.total) + ' ürün eşleşti'), U.pop('Amazon’daki ' + F.num(m.total) + ' üründen kaçının ' + L(p) + ' mağazanda karşılığı bulundu. Önce barkod, sonra ürün kodu, sonra elle eşleştirme.', 'PZR-01'),
      h('div.faint.small', null, 'barkodla ' + m.byHow.barcode + ', ürün koduyla ' + m.byHow.sku + ', elle ' + m.byHow.manual + ' · bağlandı ' + c.at));
  }
  /* one connection card (Trendyol: Satıcı ID / API Key / API Secret · Hepsiburada: Mağaza ID / Servis Anahtarı or kullanıcı-şifre). onChange(p) after Bağlan. */
  function connCard(ctx, p, onChange) {
    var MP = root.MARKETPLACES, mp = ctx.mp(), st = sess(), conn = MP.loadConn(st);
    var fields, idField;
    if (p === 'trendyol') { fields = [field('ty-seller', 'Satıcı ID', 'text', 'sellerId'), field('ty-key', 'API Key', 'password'), field('ty-secret', 'API Secret', 'password')]; idField = 'ty-seller'; }
    else {
      var mode = 'key', hbBox = h('div');
      function hbFields() {
        root.DOM.clear(hbBox);
        hbBox.appendChild(U.pills([{ id: 'key', label: 'Servis Anahtarı' }, { id: 'user', label: 'Kullanıcı adı / şifre' }], mode, function (id) { mode = id; hbFields(); }));
        if (mode === 'key') hbBox.appendChild(field('hb-key', 'Servis Anahtarı', 'password', 'Entegratör bilgilerinden kopyala'));
        else { hbBox.appendChild(field('hb-user', 'Kullanıcı adı', 'text')); hbBox.appendChild(field('hb-pass', 'Şifre', 'password')); }
      }
      hbFields();
      fields = [field('hb-merchant', 'Mağaza ID', 'text', 'merchantId (GUID)'), hbBox]; idField = 'hb-merchant';
    }
    var box = h('div.card.conn-card', { id: 'conn-' + p });
    box.appendChild(h('div.card-head', null, h('div', null, h('div.card-title', null, L(p), h('span.chip.small', null, 'demo')), h('div.card-sub', null, p === 'trendyol' ? 'Satıcı Paneli → Hesap Bilgilerim → Entegrasyon Bilgileri' : 'Hesabım → Bilgilerim → Entegrasyon → Entegratör bilgileri'))));
    fields.forEach(function (f) { box.appendChild(f); });
    var btn = h('button.btn.primary', { type: 'button', id: 'conn-btn-' + p, onclick: function () {
      var idv = (document.getElementById(idField) || {}).value || '';
      conn[p] = { id: idv.slice(0, 40), at: ctx.P.TODAY }; MP.saveConn(st, conn);
      box.replaceChild(connStatus(ctx, p, conn, mp), box.querySelector('#conn-status-' + p));
      btn.textContent = 'Yeniden bağlan (demo)';
      if (onChange) onChange(p);
    } }, conn[p] ? 'Yeniden bağlan (demo)' : 'Bağlan (demo)');
    box.appendChild(h('div.row', { style: 'margin-top:14px' }, btn, h('span.spacer'), h('span.faint.small', null, 'Anahtar saklanmaz; yalnızca “bağlı” durumu bu sekme kapanınca silinir.')));
    box.appendChild(connStatus(ctx, p, conn, mp));
    return box;
  }
  /* the warning every connection screen carries */
  function connWarning() {
    return h('div.warnline', { style: 'margin:0 0 16px' }, h('span.dot.warn'), h('span', null, 'Bu anahtarlar hesabında yazma yetkisi de verir: fiyat ve stok değiştirebilir. Bu araç yalnızca okur, hiçbir şeyi değiştirmez.'));
  }
  /* status table row for Ayarlar → Bağlantılar: [platform, chip, son senkron, eşleşme] */
  function statusRow(ctx, p) {
    var MP = root.MARKETPLACES;
    if (p === 'amazon') {
      var st = root.SETUP ? root.SETUP.load(root.localStorage) : null, a = st && st.amazon;
      return { p: 'amazon', label: 'Amazon', on: !!(a && a.connected), at: a && a.connected ? a.at : '—', text: a && a.connected ? ctx.F.num(a.products || ctx.model.list.length) + ' ürün' : 'Kurulum → Amazon bağla' };
    }
    var conn = MP.loadConn(sess()), c = conn[p], m = ctx.mp().match[p];
    return { p: p, label: L(p), on: !!c, at: c ? c.at : '—', text: m ? MP.summaryText(m) : 'bu platform için örnek veri yok' };
  }
  /* unmatched Amazon products per platform + manual map (select[data-map-sku] + [data-map-btn]) */
  function unmatchedSection(ctx) {
    var F = ctx.F, MP = root.MARKETPLACES, mp = ctx.mp(), map = ctx.mpMap();
    var s2 = U.section('Eşleşmeyen ürünler', 'barkod ve ürün kodu tutmayanlar', U.pop('Barkodu ve ürün kodu hiçbir platform ürününe uymayan Amazon ürünleri. Sağdaki listeden doğru ürünü seçip Eşleştir’e basarsan karşılaştırmalara girer.', 'PZR-01'));
    mp.platforms.forEach(function (p) {
      var m = mp.match[p];
      var card2 = h('div.card', { id: 'unmatched-' + p }, h('div.card-head', null, h('div', null, h('div.card-title', null, platChip(p), ' Amazon’da olup ' + L(p) + '’da eşleşmeyen: ' + m.unmatchedAmazon.length),
        h('div.card-sub', null, L(p) + '’da olup Amazon’da olmayan: ' + m.unmatchedPlatform.length + ' ürün'))));
      if (!m.unmatchedAmazon.length) card2.appendChild(U.empty('Bütün Amazon ürünleri eşleşti.', ''));
      else {
        var list = h('div.mini-list');
        m.unmatchedAmazon.slice(0, 12).forEach(function (sku) {
          var s = ctx.model.skus[sku];
          var sel = h('select', { 'aria-label': L(p) + ' ürünü seç', 'data-map-sku': sku }, h('option', { value: '' }, L(p) + ' ürünü seç…'),
            m.unmatchedPlatform.map(function (r) { return h('option', { value: r.key }, r.title + ' · ' + F.tl(r.price)); }));
          list.appendChild(h('div', null, h('span', null, U.skuCell(s, { channel: false }), h('span.chip', null, 'eşleşmedi')),
            h('span.row', null, sel, h('button.btn', { type: 'button', 'data-map-btn': sku, onclick: function () { if (!sel.value) return; ctx.saveMpMap(MP.setMap(map, p, sku, sel.value)); } }, 'Eşleştir'))));
        });
        card2.appendChild(list);
        if (m.unmatchedAmazon.length > 12) card2.appendChild(h('p.note', null, 'İlk 12 gösteriliyor; ' + (m.unmatchedAmazon.length - 12) + ' ürün daha var.'));
      }
      var manual = Object.keys((map[p] || {}));
      if (manual.length) card2.appendChild(h('p.note', null, 'Elle eşleştirilen: ' + manual.join(', ') + '. ', h('button.btn.link', { type: 'button', onclick: function () { delete map[p]; ctx.saveMpMap(map); } }, 'Elle eşleştirmeleri sil')));
      if (m.unmatchedPlatform.length) card2.appendChild(h('p.note', null, L(p) + '’da olup Amazon’da olmayan: ' + m.unmatchedPlatform.slice(0, 8).map(function (r) { return r.title; }).join(' · ') + (m.unmatchedPlatform.length > 8 ? ' …' : '')));
      s2.appendChild(card2);
    });
    s2.appendChild(h('p.note', null, 'Eşleştirme kuralı: önce barkod (Amazon All Listings raporundaki product-id, Trendyol barcode, Hepsiburada katalog barcode), sonra ürün kodu (seller-sku = stockCode = merchantSku), sonra elle. Elle eşleştirme tarayıcında saklanır. ', root.DOM.qm('PZR-01')));
    return s2;
  }
  /* the old #/pazarbaglanti route now lives in Ayarlar */
  function renderConn(el, ctx) { ctx.go('#/ayarlar?tab=baglantilar'); }
  // ------------------------------------------------------------------ stok
  function renderStok(el, ctx) {
    var F = ctx.F, P = ctx.P, mp = ctx.mp(), rows = mp.rows;
    U.pageHead(el, { title: 'Pazaryeri stok karşılaştırma', what: 'Aynı ürünün Amazon, ' + mp.platforms.map(L).join(' ve ') + ' stoğu yan yana. Bir kanalda bitmiş, diğerinde bekliyorsa söyler; üç depoyu toplayıp kaç gün yeteceğini hesaplar.',
      range: F.date(P.TODAY) + ' · anlık', ruleId: 'PZR-01', right: U.matchChip(mp) });
    var b = demoBanner(ctx, mp); if (b) el.appendChild(b);
    var oos = mp.stockCards.filter(function (c) { return c.card.kind === 'amazon-oos'; }), poos = mp.stockCards.filter(function (c) { return c.card.kind === 'platform-oos'; });
    el.appendChild(U.kpis([
      { k: ['Eşleşen ürün', U.pop('Barkod veya ürün koduyla en az bir platformda karşılığı bulunan Amazon ürünü sayısı.', 'PZR-01')], v: String(rows.length), s: matchedLine(mp, F), id: 'pz-matched' },
      { k: ['Amazon’da 0, başka kanalda var', U.pop('Amazon stoğu sıfır ama aynı ürün Trendyol veya Hepsiburada deposunda duruyor. O stoğu Amazon’a taşımayı düşün.', 'PZR-05')], v: String(oos.length), s: 'ürün · ' + F.num(oos.reduce(function (t, c) { return t + c.card.stock; }, 0)) + ' adet bekliyor', tone: oos.length ? 'neg' : null, id: 'pz-oos' },
      { k: ['Başka kanalda 0, Amazon’da var', U.pop('Trendyol veya Hepsiburada’da stok bitti ve orada satış vardı; Amazon stoğundan pay ayırabilirsin.', 'PZR-05')], v: String(poos.length), s: 'ürün', tone: poos.length ? 'warn' : null },
      { k: ['Diğer kanallardaki stok', U.pop('Trendyol quantity ve Hepsiburada availableStock toplamı, eşleşen ürünlerde.', 'PZR-04')], v: F.num(mp.totalPlatformStock), s: 'adet, Amazon dışında' },
      { k: ['Birleşik stok günü (orta değer)', U.pop('Üç kanalın stoğu / üç kanalın günlük satış hızı; eşleşen ürünlerin ortadaki değeri.', 'PZR-04')], v: mp.medianCover !== null ? F.num(Math.floor(mp.medianCover)) + ' gün' : '—', s: 'eşleşen ürünlerde' }
    ]));
    var s1 = U.section('Taşıma fırsatları', mp.stockCards.length + ' kart', root.DOM.qm('PZR-05'));
    s1.appendChild(h('div.card', { id: 'pz-cards' }, mp.stockCards.length ? h('div.mini-list', null, mp.stockCards.map(function (c) {
      return h('div', null, h('span', null, U.skuCell(c.row.s, { channel: false })), h('span', null, U.statusChip(c.card.text, c.card.kind === 'amazon-oos' ? 'neg' : 'warn'),
        h('div.faint.small', { style: 'text-align:right;margin-top:4px' }, c.card.kind === 'amazon-oos' ? 'Amazon’da satış durdu; ' + L(c.card.p) + ' stoğundan taşı' : L(c.card.p) + '’da satış vardı (hız ' + F.num(c.row.platforms[c.card.p].v, 1) + '/gün)')));
    })) : U.empty('Bir kanalda 0, diğerinde stok olan ürün yok.', 'Aşağıdaki tabloda dağılımı gör.')));
    el.appendChild(s1);
    var cols = [
      { key: 'sku', label: 'Ürün', sort: function (r) { return r.sku; }, cell: function (r) { return U.skuCell(r.s, { sim: true }); } },
      { key: 'a', label: 'Amazon', right: true, sort: function (r) { return r.s.stock; }, cell: function (r) { return stockCell(F, r.s.stock, r.s.v30, r.stock.amazonCover, P); } }
    ];
    mp.platforms.forEach(function (p) {
      cols.push({ key: p, label: L(p), right: true, sort: function (r) { return r.platforms[p] ? r.platforms[p].stock : -1; }, cell: function (r) {
        var x = r.platforms[p]; return x ? stockCell(F, x.stock, x.v, x.v > 0 ? x.stock / x.v : null, P) : h('span.faint', null, 'eşleşmedi'); } });
    });
    cols.push({ key: 't', label: 'Toplam', right: true, sort: function (r) { return r.stock.total; }, cell: function (r) { return h('b', null, F.num(r.stock.total)); } });
    cols.push({ key: 'c', label: 'Birleşik stok günü', right: true, sort: function (r) { return r.stock.cover === null ? 1e9 : r.stock.cover; }, cell: function (r) {
      return h('span', null, U.bandChip(root.ENGINE.coverBand(r.stock.cover, P), r.stock.cover, F), h('div.faint.small', null, 'hız ' + F.num(r.stock.totalV, 1) + '/gün')); } });
    var s2 = U.section('Ürün başına stok dağılımı', rows.length + ' eşleşen ürün', root.DOM.qm('PZR-04'));
    s2.appendChild(h('div.card', { id: 'pz-stok-table' }, U.limitedTable(cols, rows, 30, { sortKey: 'c', sortDir: 1 }),
      h('p.note', null, 'Stok: Amazon = FBA satılabilir veya kendi stoğun; Trendyol = quantity; Hepsiburada = availableStock. Hız: Amazon son 30 gün sevk / 30; platformlar son 30 günün satış kaydı / 30 ', U.pop('Platform hızı = son 30 günde o ürün için düşen satış kaydı sayısı bölü 30. Trendyol’da Sale satırı, Hepsiburada’da Payment satırı.', 'PZR-09'),
        '. Birleşik stok günü = toplam stok / toplam hız ', U.pop('Üç kanaldaki stoğu toplar, üç kanaldaki günlük satışa böleriz; renkler Stok sayfasıyla aynı.', 'PZR-04'), '.')));
    el.appendChild(s2);
  }
  // ------------------------------------------------------------------ kârlılık
  function renderKar(el, ctx) {
    var F = ctx.F, P = ctx.P, mp = ctx.mp(), rows = mp.rows, chans = ['amazon'].concat(mp.platforms);
    U.pageHead(el, { title: 'Pazaryeri kârlılık karşılaştırma', what: 'Aynı üründe bir satıştan elinde kalan, platform platform: fiyattan KDV, o platformun komisyonu, kargosu, platform bedeli, ürün maliyetin ve stopaj düşülür. Hedef rengi Ürün marjı sayfasıyla aynı.',
      range: F.date(P.TODAY) + ' · anlık', ruleId: 'PZR-06', right: [U.matchChip(mp), h('button.btn', { type: 'button', onclick: function () { ctx.openInputs(); } }, 'Maliyetlerim')] });
    var b = demoBanner(ctx, mp); if (b) el.appendChild(b);
    var kp = chans.map(function (p) {
      return { k: ['Ortalama kâr, ' + L(p), U.pop(L(p) + '’da eşleşen ürünlerin adet başı kâr yüzdesinin ortalaması (KDV hariç fiyata göre). Formül: fiyat − KDV − komisyon − platform bedeli − kargo − ürün maliyeti − stopaj.', 'PZR-06')],
        v: F.pct(mp.avgMargin[p]), s: 'eşleşen ürünlerin ortalaması', id: 'pz-avg-' + p, tone: mp.avgMargin[p] < 0 ? 'neg' : null };
    });
    var leader = chans.slice().sort(function (a, b) { return mp.bestCount[b] - mp.bestCount[a]; })[0];
    kp.push({ k: ['En kârlı kanal', U.pop('Her ürünün adet kârı üç platformda hesaplanır; en yüksek olan kanal sayılır. Değer, en çok üründe kazanan kanal.', 'PZR-06')], v: L(leader),
      s: chans.map(function (p) { return L(p) + ' ' + mp.bestCount[p]; }).join(' · ') + ' ürün', id: 'pz-best' });
    el.appendChild(U.kpis(kp));
    var selected = (rows.filter(function (r) { return r.best !== 'amazon'; })[0] || rows[0]).sku, detail = h('div');
    function drawDetail() {
      root.DOM.clear(detail);
      var r = rows.filter(function (x) { return x.sku === selected; })[0], s = r.s;
      var units = chans.map(function (p) { return p === 'amazon' ? r.amazon.unit : (r.platforms[p] ? r.platforms[p].unit : null); });
      var lines = [
        ['Fiyat (KDV dahil)', function (u) { return F.tl(u.price); }, null],
        ['KDV', function (u) { return F.tl(-u.kdv); }, 'PNL-19'],
        ['Komisyon', function (u) { return h('span', null, F.tl(-u.commission), h('div.faint.small', null, F.pct(u.commissionRate) + ' · ' + u.rateSrc)); }, 'PZR-07'],
        ['Kargo', function (u) { return h('span', null, F.tl(-u.shipping), h('div.faint.small', null, u.shipSrc)); }, 'PZR-08'],
        ['Platform bedeli', function (u) { return h('span', null, F.tl(-u.platformFee), h('div.faint.small', null, u.feeSrc)); }, 'PZR-08'],
        ['Ürün maliyeti', function (u) { return h('span', null, F.tl(-u.cogs), h('div.faint.small', null, u.cogsSource)); }, 'PNL-10'],
        ['Stopaj', function (u) { return F.tl(-u.stopaj); }, 'PNL-17'],
        ['Birim kâr', function (u) { return h('span', null, h('b', { class: u.margin < 0 ? 'neg-text' : '' }, F.tl(u.margin)), ' ', h('span.muted', null, F.pct(u.marginPct)), ' ', U.targetChip(u)); }, 'PZR-06']
      ];
      var tb = h('tbody');
      lines.forEach(function (ln, i) {
        tb.appendChild(h('tr', { class: i === lines.length - 1 ? 'total' : '' }, h('td', null, ln[0], ln[2] ? [' ', root.DOM.qm(ln[2])] : null),
          units.map(function (u) { return h('td.r', null, u ? ln[1](u) : h('span.faint', null, 'eşleşmedi')); })));
      });
      detail.appendChild(h('div.card', { id: 'pz-kar-detail' },
        h('div.card-head', null, h('div', null, h('div.card-title', null, s.title), h('div.faint.small', null, s.sku + (s.barcode ? ' · barkod ' + s.barcode : ' · barkod yok'))), h('span.spacer'),
          h('span.chip.accent', null, 'En kârlı: ' + L(r.best)), h('a.btn', { href: '#/simulator?sku=' + encodeURIComponent(s.sku) }, 'Simülatörde dene')),
        h('table.tbl.unit-tbl', null, h('thead', null, h('tr', null, h('th', null, 'Kalem'), chans.map(function (p) { return h('th.r', null, L(p)); }))), tb),
        h('p.note', null, 'Üç kanal aynı formülle: fiyat − KDV − komisyon − platform bedeli − kargo − ürün maliyeti − stopaj. Reklam, iade ve kupon burada yok; Ürün marjı sayfasındaki Amazon rakamı onları da düşer. ', root.DOM.qm('PZR-06'))));
    }
    var cols = [{ key: 'sku', label: 'Ürün', sort: function (r) { return r.sku; }, cell: function (r) {
      return h('div.sku-cell', null, h('button.btn.link', { type: 'button', onclick: function () { selected = r.sku; drawDetail(); detail.scrollIntoView({ block: 'start' }); } }, root.ENGINE.shortTitle(r.s)), h('div.faint.small', null, r.sku)); } }];
    chans.forEach(function (p) {
      cols.push({ key: p, label: L(p), right: true, sort: function (r) { var u = p === 'amazon' ? r.amazon.unit : (r.platforms[p] && r.platforms[p].unit); return u ? u.margin : -1e9; },
        cell: function (r) { return marginCell(F, p === 'amazon' ? r.amazon.unit : (r.platforms[p] && r.platforms[p].unit)); } });
    });
    cols.push({ key: 'best', label: 'En kârlı', sort: function (r) { return r.best; }, cell: function (r) { return platChip(r.best); } });
    var s1 = U.section('Seçili ürünün dökümü', 'platform platform', root.DOM.qm('PZR-06')); s1.appendChild(detail); el.appendChild(s1);
    var s2 = U.section('Tüm eşleşen ürünler', rows.length + ' ürün');
    s2.appendChild(h('div.card', { id: 'pz-kar-table' }, U.limitedTable(cols, rows, 30, { sortKey: 'amazon', sortDir: 1 }),
      h('p.note', null, 'Komisyon: Amazon ücret tahmini; Trendyol son satışların commissionRate ortalaması ', U.pop('Trendyol satış öncesi oran vermez; her satılan adedin kaydında commissionRate yazar, ortalamasını alırız. Kayıt yoksa mağaza ortalaması.', 'PZR-07'),
        '; Hepsiburada komisyon servisi. Kargo ve platform bedeli kayıtlardan adet başına ', U.pop('Trendyol kargo faturası kalemleri sipariş numarasıyla satışa bağlanır; Hepsiburada’da DeliveryProcessingFee + ShipmentCostSharingExpense kargo, ProcessingFeeExpense platform bedelidir.', 'PZR-08'), '. Satırdaki ürün adına tıklarsan dökümü yukarıda açılır.')));
    el.appendChild(s2);
    drawDetail();
  }
  // ------------------------------------------------------------------ fiyat
  function renderFiyat(el, ctx) {
    var F = ctx.F, P = ctx.P, mp = ctx.mp(), rows = mp.rows;
    U.pageHead(el, { title: 'Pazaryeri fiyat karşılaştırma', what: 'Aynı ürünün Amazon, ' + mp.platforms.map(L).join(' ve ') + ' fiyatı yan yana. Amazon fiyatın kendi en ucuz kanalından ' + F.pct(P.PARITY_FLAG_PCT, 0) + '’ten fazla yüksekse bayrak koyar; fiyatı Simülatörde denersin.',
      range: F.date(P.TODAY) + ' · anlık', ruleId: 'PZR-02', right: U.matchChip(mp) });
    var b = demoBanner(ctx, mp); if (b) el.appendChild(b);
    el.appendChild(U.kpis([
      { k: ['Amazon pahalı', U.pop('Amazon fiyatı, kendi diğer mağazandaki en ucuz fiyattan ' + F.pct(P.PARITY_FLAG_PCT, 0) + '’ten fazla yüksek. Müşteri ve Amazon’un fiyat rekabeti kuralı bunu görür.', 'PZR-02')], v: String(mp.flagged.length), s: 'ürün bayraklı', tone: mp.flagged.length ? 'neg' : null, id: 'pz-flagged' },
      { k: ['Aynı fiyat', U.pop('Fark ±' + F.pct(P.PARITY_EQUAL_TOL, 0) + ' içinde.', 'PZR-02')], v: String(mp.equal.length), s: 'ürün' },
      { k: ['Amazon en ucuz', U.pop('Amazon fiyatı diğer kanallarının hepsinden düşük.', 'PZR-03')], v: String(mp.amazonCheapest.length), s: 'ürün', tone: 'pos' },
      { k: ['Ortalama fark (bayraklılarda)', U.pop('Bayraklı ürünlerde (Amazon − en ucuz diğer kanal) / en ucuz diğer kanal ortalaması.', 'PZR-02')], v: mp.avgDiff !== null ? F.pctSigned(mp.avgDiff) : '—', s: 'Amazon, en ucuz kanala göre' }
    ]));
    var f = 'all';
    var holder = h('div');
    function draw() {
      root.DOM.clear(holder);
      var list = f === 'flag' ? mp.flagged : (f === 'equal' ? mp.equal : (f === 'cheap' ? mp.amazonCheapest : rows));
      holder.appendChild(U.pills([{ id: 'all', label: 'Tümü', count: rows.length }, { id: 'flag', label: 'Amazon pahalı', count: mp.flagged.length }, { id: 'equal', label: 'Aynı fiyat', count: mp.equal.length }, { id: 'cheap', label: 'Amazon en ucuz', count: mp.amazonCheapest.length }], f, function (id) { f = id; draw(); }));
      var cols = [
        { key: 'sku', label: 'Ürün', sort: function (r) { return r.sku; }, cell: function (r) { return U.skuCell(r.s, { channel: false }); } },
        { key: 'a', label: 'Amazon', right: true, sort: function (r) { return r.s.price; }, cell: function (r) { return h('span', { style: 'font-weight:600' }, F.price(r.s.price)); } }
      ];
      mp.platforms.forEach(function (p) {
        cols.push({ key: p, label: L(p), right: true, sort: function (r) { return r.platforms[p] ? r.platforms[p].price : 1e12; }, cell: function (r) {
          var x = r.platforms[p]; if (!x) return h('span.faint', null, 'eşleşmedi');
          return h('span', null, F.price(x.price), x.campaign ? h('div.faint.small', null, 'kampanya · liste ' + F.price(x.listPrice)) : (x.listPrice && x.listPrice > x.price + 0.01 ? h('div.faint.small', null, 'liste ' + F.price(x.listPrice)) : null)); } });
      });
      cols.push({ key: 'ch', label: 'En ucuz', sort: function (r) { return r.parity.cheapest; }, cell: function (r) { return platChip(r.parity.cheapest); } });
      cols.push({ key: 'd', label: 'Amazon farkı', right: true, sort: function (r) { return r.parity.diffPct; }, cell: function (r) {
        return h('span', { class: r.parity.flag ? 'neg-text' : (r.parity.amazonCheapest ? 'pos-text' : ''), style: 'font-weight:600' }, F.pctSigned(r.parity.diffPct)); } });
      cols.push({ key: 'st', label: 'Durum', sort: function (r) { return r.parity.flag ? 0 : (r.parity.equal ? 1 : 2); }, cell: function (r) {
        return h('div', null, r.parity.flag ? U.statusChip('Amazon ' + F.pct(r.parity.diffPct, 0) + ' pahalı', 'neg') : (r.parity.equal ? U.statusChip('Aynı fiyat') : (r.parity.amazonCheapest ? U.statusChip('Amazon en ucuz', 'pos') : U.statusChip('Amazon biraz pahalı', 'warn'))),
          h('div.fix-line', { style: 'margin-top:4px' }, h('a', { href: '#/simulator?sku=' + encodeURIComponent(r.sku) }, r.parity.flag ? F.price(r.parity.cheapestOtherPrice) + ' ile Simülatörde dene' : 'Simülatörde dene'))); } });
      holder.appendChild(h('div.card', { id: 'pz-fiyat-table' }, list.length ? U.limitedTable(cols, list, 30, { sortKey: 'd' }) : U.empty('Bu filtrede ürün yok.', 'Tümü’ne dön.'),
        h('p.note', null, 'Fiyatlar KDV dahil müşteri fiyatıdır. Trendyol = salePrice, Hepsiburada = price (bugün geçerli kampanya varsa pricings[].finalPrice) ', U.pop('Hepsiburada’da kampanya süresince müşteri finalPrice öder; karşılaştırma o fiyatla yapılır, liste fiyatı altta yazar.', 'PZR-02'),
          '. En ucuz kanal ', U.pop('Üç fiyatın en düşüğü. Eşleşmeyen platform karşılaştırmaya girmez.', 'PZR-03'), '. Bayrak eşiği ' + F.pct(P.PARITY_FLAG_PCT, 0) + ' (varsayım).')));
    }
    var s1 = U.section('Ürün başına fiyat', rows.length + ' eşleşen ürün', root.DOM.qm('PZR-02'));
    s1.appendChild(holder); el.appendChild(s1); draw();
  }
  root.PAZAR = { connCard: connCard, connWarning: connWarning, statusRow: statusRow, unmatchedSection: unmatchedSection };
  root.PAGES = root.PAGES || {};
  root.PAGES.pazarbaglanti = { render: renderConn };
  root.PAGES.pazarstok = { render: renderStok };
  root.PAGES.pazarkar = { render: renderKar };
  root.PAGES.pazarfiyat = { render: renderFiyat };
})(typeof self !== 'undefined' ? self : this);
