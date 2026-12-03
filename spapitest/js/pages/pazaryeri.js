/* Pazaryeri karşılaştırma — three pages (stok, kârlılık, fiyat) + the connection pieces (root.PAZAR: connCard, connWarning, statusRow,
   unmatchedSection) used by Kurulum step 4 and Ayarlar → Bağlantılar; #/pazarbaglanti redirects there. Data from MARKETPLACES.build (PZR-* rules).
   Platform names are the seller's own store accounts; no live call is made. */
(function (root) {
  var h = root.DOM.h, U = root.UI;
  function L(p) { return root.MARKETPLACES.LABEL[p]; }
  function sess() { try { return root.sessionStorage; } catch (e) { return null; } }
  function demoBanner(ctx, mp) {
    var conn = root.MARKETPLACES.loadConn(sess()), missing = mp.platforms.filter(function (p) { return !conn[p]; });
    if (!missing.length) return null;
    return h('div.info.demo-line', null, h('span.dot'), h('span', null, 'Demo: ' + missing.map(L).join(' ve ') + ' bağlı değil.'), h('a', { href: '#/ayarlar?tab=baglantilar' }, 'Bağla'));
  }
  function platChip(p) { return h('span.chip.plat', { 'data-plat': p }, L(p)); }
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
    return h('div.warnline', { style: 'margin:0 0 16px' }, h('span.dot.warn'), h('span', null, 'Anahtar yazma yetkisi de verir; bu araç yalnızca okur.'));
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
  // ------------------------------------------------------------------ shared v5 head for the three comparison pages
  /* title + one line + range chip + match chip + Fiyat · Stok · Kâr tabs + demo line + Sonraki adım (nx) */
  function mpHead(el, ctx, mp, o, nx) {
    U.pageHead(el, { title: o.title, range: ctx.F.date(ctx.P.TODAY) + ' · anlık', ruleId: o.ruleId, what: o.what, right: [U.matchChip(mp)].concat(o.right || []), next: false });
    el.appendChild(root.SIMPLE.mpTabs(o.tab));
    var b = demoBanner(ctx, mp); if (b) el.appendChild(b);
    if (nx) el.appendChild(root.SIMPLE.next(nx));
  }
  // ------------------------------------------------------------------ stok (v5: tiles = filter, then Amazon | Trendyol | Hepsiburada stock columns)
  function renderStok(el, ctx) {
    var F = ctx.F, P = ctx.P, mp = ctx.mp(), rows = mp.rows, SP = root.SIMPLE, E = root.ENGINE, chans = ['amazon'].concat(mp.platforms);
    var byKind = {}; mp.stockCards.forEach(function (c) { (byKind[c.row.sku] = byKind[c.row.sku] || []).push(c.card); });
    var oos = mp.stockCards.filter(function (c) { return c.card.kind === 'amazon-oos'; }), poos = mp.stockCards.filter(function (c) { return c.card.kind === 'platform-oos'; });
    var first = oos[0] || poos[0];
    mpHead(el, ctx, mp, { title: 'Stok karşılaştırma', tab: 'pazarstok', ruleId: 'PZR-04',
      what: 'Aynı ürünün stoğu her mağazada yan yana. Bir kanalda bitmiş, diğerinde bekliyorsa kırmızı. Birleşik stok günü = üç kanalın stoğu / üç kanalın günlük satışı.' },
      first ? { text: first.card.text + ': ' + E.shortTitle(first.row.s) + '.', label: first.card.kind === 'amazon-oos' ? 'Amazon’a gönder' : 'Stok ayır', href: '#/stok?tab=replenish', id: 'pz-next' }
        : { text: 'Stoklar dengeli. Sırada kârlılık var.', label: 'Kâra bak', href: '#/pazarkar', id: 'pz-next' });
    var f = 'all', holder = h('div');
    var order = rows.slice().sort(function (x, y) {
      var kx = byKind[x.sku] ? 1 : 0, ky = byKind[y.sku] ? 1 : 0;
      return (ky - kx) || ((x.stock.cover === null ? 1e9 : x.stock.cover) - (y.stock.cover === null ? 1e9 : y.stock.cover));
    });
    function draw() {
      root.DOM.clear(holder);
      holder.appendChild(SP.tiles([
        { id: 'all', label: 'Ortak ürün', value: String(rows.length), elId: 'pz-matched', ruleId: 'PZR-01' },
        { id: 'aoos', label: 'Amazon’da 0, başkasında var', value: String(oos.length), tone: oos.length ? 'neg' : null, elId: 'pz-oos', ruleId: 'PZR-05' },
        { id: 'poos', label: 'Başkasında 0, Amazon’da var', value: String(poos.length), tone: poos.length ? 'warn' : null, ruleId: 'PZR-05' },
        { label: 'Birleşik stok günü', value: mp.medianCover !== null ? F.num(Math.floor(mp.medianCover)) + ' gün' : '—', ruleId: 'PZR-04' }
      ], f, function (id) { if (id) { f = id; draw(); } }));
      var want = f === 'aoos' ? 'amazon-oos' : (f === 'poos' ? 'platform-oos' : null);
      var list = want ? order.filter(function (r) { return (byKind[r.sku] || []).some(function (c) { return c.kind === want; }); }) : order;
      if (!list.length) { holder.appendChild(SP.emptyCta('Bu filtrede ürün yok.', 'Tümünü göster', null, function () { f = 'all'; draw(); })); return; }
      holder.appendChild(h('div.cmp-legend', null, h('span.cmp-key.win', null, 'stok burada'), h('span.cmp-key.bad', null, 'stok bitti'), U.pop('Stok: Amazon = FBA satılabilir veya kendi stoğun; Trendyol = quantity; Hepsiburada = availableStock. Gün = stok / son 30 günün günlük satışı.', 'PZR-09')));
      holder.appendChild(SP.compare({ id: 'pz-stok-table', channels: chans, rows: list, limit: 30,
        product: function (r) { return h('div.cmp-prod', { title: r.sku }, E.shortTitle(r.s)); },
        cell: function (r, p) {
          var cards = byKind[r.sku] || [];
          if (p === 'amazon') {
            var aBad = cards.some(function (c) { return c.kind === 'amazon-oos'; });
            return { v: F.num(r.s.stock), tone: aBad ? 'bad' : null, note: r.stock.amazonCover !== null ? F.num(Math.floor(r.stock.amazonCover)) + ' gün' : null };
          }
          var x = r.platforms[p]; if (!x) return null;
          var bad = cards.some(function (c) { return c.kind === 'platform-oos' && c.p === p; }), src = cards.some(function (c) { return c.kind === 'amazon-oos' && c.p === p; });
          return { v: F.num(x.stock), tone: bad ? 'bad' : (src ? 'win' : null), note: x.v > 0 ? F.num(Math.floor(x.stock / x.v)) + ' gün' : null };
        },
        action: function (r) { return h('span', null, U.bandChip(E.coverBand(r.stock.cover, P), r.stock.cover, F)); } }));
    }
    el.appendChild(holder); draw();
  }
  // ------------------------------------------------------------------ kârlılık (v5: average per channel, then per-product unit profit columns; click → breakdown)
  function renderKar(el, ctx) {
    var F = ctx.F, P = ctx.P, mp = ctx.mp(), rows = mp.rows, chans = ['amazon'].concat(mp.platforms), SP = root.SIMPLE, E = root.ENGINE;
    var leader = chans.slice().sort(function (a, b) { return mp.bestCount[b] - mp.bestCount[a]; })[0];
    function unitOf(r, p) { return p === 'amazon' ? r.amazon.unit : (r.platforms[p] ? r.platforms[p].unit : null); }
    var loss = rows.filter(function (r) { var u = r.amazon.unit; return u && u.margin < 0 && r.best !== 'amazon'; });
    mpHead(el, ctx, mp, { title: 'Kâr karşılaştırma', tab: 'pazarkar', ruleId: 'PZR-06',
      what: 'Aynı üründe bir satıştan kalan, platform platform: fiyat − KDV − komisyon − platform bedeli − kargo − ürün maliyeti − stopaj. Reklam, iade ve kupon burada yok.',
      right: [h('button.btn', { type: 'button', onclick: function () { ctx.openInputs(); } }, 'Maliyetlerim')] },
      loss.length ? { text: E.shortTitle(loss[0].s) + ': Amazon’da zarar, ' + L(loss[0].best) + '’da kâr.', label: 'Simülatörde dene', href: '#/simulator?sku=' + encodeURIComponent(loss[0].sku), id: 'pz-next' }
        : { text: 'En kârlı kanal: ' + (leader === 'amazon' ? 'Amazon' : L(leader)) + '. Fiyatlara bak.', label: 'Fiyata bak', href: '#/pazarfiyat', id: 'pz-next' });
    el.appendChild(SP.tiles(chans.map(function (p) {
      return { label: 'Ortalama kâr · ' + (p === 'amazon' ? 'Amazon' : L(p)), value: F.pct(mp.avgMargin[p]), elId: 'pz-avg-' + p, tone: mp.avgMargin[p] < 0 ? 'neg' : (p === leader ? 'pos' : null), ruleId: 'PZR-06' };
    }).concat([{ label: 'En kârlı kanal', value: leader === 'amazon' ? 'Amazon' : L(leader), elId: 'pz-best', ruleId: 'PZR-06' }])));
    var selected = (rows.filter(function (r) { return r.best !== 'amazon'; })[0] || rows[0]).sku, detail = h('div');
    function drawDetail() {
      root.DOM.clear(detail);
      var r = rows.filter(function (x) { return x.sku === selected; })[0], s = r.s;
      var units = chans.map(function (p) { return unitOf(r, p); });
      var lines = [
        ['Fiyat (KDV dahil)', function (u) { return F.tl(u.price); }, null],
        ['KDV', function (u) { return F.tl(-u.kdv); }, 'PNL-19'],
        ['Komisyon', function (u) { return h('span', { title: u.rateSrc }, F.tl(-u.commission), h('div.faint.small', null, F.pct(u.commissionRate))); }, 'PZR-07'],
        ['Kargo', function (u) { return h('span', { title: u.shipSrc }, F.tl(-u.shipping)); }, 'PZR-08'],
        ['Platform bedeli', function (u) { return h('span', { title: u.feeSrc }, F.tl(-u.platformFee)); }, 'PZR-08'],
        ['Ürün maliyeti', function (u) { return h('span', { title: u.cogsSource }, F.tl(-u.cogs)); }, 'PNL-10'],
        ['Stopaj', function (u) { return F.tl(-u.stopaj); }, 'PNL-17'],
        ['Birim kâr', function (u) { return h('span', null, h('b', { class: u.margin < 0 ? 'neg-text' : '' }, F.tl(u.margin)), ' ', h('span.muted', null, F.pct(u.marginPct))); }, 'PZR-06']
      ];
      var tb = h('tbody');
      lines.forEach(function (ln, i) {
        tb.appendChild(h('tr', { class: i === lines.length - 1 ? 'total' : '' }, h('td', null, ln[0], ln[2] ? [' ', root.DOM.qm(ln[2])] : null),
          units.map(function (u, k) { return h('td', { class: 'r' + (i === lines.length - 1 && chans[k] === r.best ? ' cmp-win' : '') }, u ? ln[1](u) : h('span.faint', null, '—')); })));
      });
      detail.appendChild(h('div.card', { id: 'pz-kar-detail' },
        h('div.card-head', null, h('div', null, h('div.card-title', null, s.title), h('div.faint.small', null, s.sku)), h('span.spacer'),
          h('span.chip.accent', null, 'En kârlı: ' + (r.best === 'amazon' ? 'Amazon' : L(r.best))), h('a.btn', { href: '#/simulator?sku=' + encodeURIComponent(s.sku) }, 'Simülatörde dene')),
        h('div.tbl-wrap', null, h('table.tbl.unit-tbl.cmp-tbl', null, h('thead', null, h('tr', null, h('th', null, 'Kalem'), chans.map(function (p) { return h('th.r.cmp-ch', { 'data-plat': p }, SP.platHead(p)); }))), tb))));
    }
    el.appendChild(h('div.cmp-legend', null, h('span.cmp-key.win', null, 'en kârlı'), h('span.cmp-key.bad', null, 'zarar'), U.pop('Komisyon: Amazon ücret tahmini, Trendyol son satışların commissionRate ortalaması, Hepsiburada komisyon servisi. Kargo ve platform bedeli kayıtlardan adet başına. Ürün adına tıkla: döküm aşağıda açılır.', 'PZR-07')));
    el.appendChild(SP.compare({ id: 'pz-kar-table', channels: chans, rows: rows.slice().sort(function (x, y) { return (x.amazon.unit ? x.amazon.unit.margin : 0) - (y.amazon.unit ? y.amazon.unit.margin : 0); }), limit: 30,
      product: function (r) { return h('button.btn.link.cmp-prod', { type: 'button', title: r.sku, onclick: function () { selected = r.sku; drawDetail(); detail.scrollIntoView({ block: 'start' }); } }, E.shortTitle(r.s)); },
      cell: function (r, p) {
        var u = unitOf(r, p); if (!u) return null;
        return { v: F.tl(u.margin), tone: u.margin < 0 ? 'bad' : (r.best === p ? 'win' : null), note: F.pct(u.marginPct) };
      } }));
    var s1 = U.section('Seçili ürün', null, root.DOM.qm('PZR-06')); s1.appendChild(detail); el.appendChild(s1);
    drawDetail();
  }
  // ------------------------------------------------------------------ fiyat
  /* v5 simplified: title + one line, Fiyat · Stok · Kâr tabs, four big-number tiles that are also the filter, then the
     side-by-side table (Amazon | Trendyol | Hepsiburada columns, cheapest cell green, Amazon red when flagged). Notes → i popovers. */
  function renderFiyat(el, ctx) {
    var F = ctx.F, P = ctx.P, mp = ctx.mp(), rows = mp.rows, SP = root.SIMPLE, chans = ['amazon'].concat(mp.platforms);
    var order = rows.slice().sort(function (x, y) { return (y.parity.flag - x.parity.flag) || (y.parity.diffPct - x.parity.diffPct); });
    var top = order[0] && order[0].parity.flag ? order[0] : null;
    mpHead(el, ctx, mp, { title: 'Fiyat karşılaştırma', tab: 'pazarfiyat', ruleId: 'PZR-02',
      what: 'Aynı ürünün KDV dahil müşteri fiyatı her mağazada. Amazon fiyatın diğer mağazandan belirgin yüksekse Amazon’un fiyat rekabeti kuralı bunu görür.' },
      top ? { text: root.ENGINE.shortTitle(top.s) + ': Amazon ' + F.pct(top.parity.diffPct, 0) + ' pahalı.', label: 'Simülatörde düzelt', href: '#/simulator?sku=' + encodeURIComponent(top.sku), id: 'pz-next' }
        : { text: 'Fiyatların dengeli. Sırada stok var.', label: 'Stoka bak', href: '#/pazarstok', id: 'pz-next' });
    var f = 'all', holder = h('div');
    function draw() {
      root.DOM.clear(holder);
      holder.appendChild(SP.tiles([
        { id: 'all', label: 'Ortak ürün', value: String(rows.length), ruleId: 'PZR-01' },
        { id: 'flag', label: 'Amazon pahalı', value: String(mp.flagged.length), tone: mp.flagged.length ? 'neg' : null, elId: 'pz-flagged', ruleId: 'PZR-02' },
        { id: 'equal', label: 'Aynı fiyat', value: String(mp.equal.length) },
        { id: 'cheap', label: 'Amazon en ucuz', value: String(mp.amazonCheapest.length), tone: 'pos', ruleId: 'PZR-03' }
      ], f, function (id) { f = id; draw(); }));
      var pick = f === 'flag' ? function (r) { return r.parity.flag; } : (f === 'equal' ? function (r) { return r.parity.equal; } : (f === 'cheap' ? function (r) { return r.parity.amazonCheapest; } : null));
      var list = pick ? order.filter(pick) : order;
      if (!list.length) { holder.appendChild(SP.emptyCta('Bu filtrede ürün yok.', 'Tümünü göster', null, function () { f = 'all'; draw(); })); return; }
      holder.appendChild(h('div.cmp-legend', null, h('span.cmp-key.win', null, 'en ucuz'), h('span.cmp-key.bad', null, 'Amazon pahalı'), U.pop('Fiyatlar KDV dahil müşteri fiyatı. Hepsiburada’da kampanya varsa kampanya fiyatı. Bayrak eşiği ' + F.pct(P.PARITY_FLAG_PCT, 0) + ' (varsayım).', 'PZR-02')));
      holder.appendChild(SP.compare({ id: 'pz-fiyat-table', channels: chans, rows: list, limit: 30,
        product: function (r) { return h('div.cmp-prod', { title: r.sku }, root.ENGINE.shortTitle(r.s)); },
        cell: function (r, p) {
          var win = !r.parity.equal && r.parity.cheapest === p;
          if (p === 'amazon') return { v: F.price(r.s.price), tone: r.parity.flag ? 'bad' : (win ? 'win' : null), note: r.parity.flag ? F.pct(r.parity.diffPct, 0) + ' pahalı' : null };
          var x = r.platforms[p]; if (!x) return null;
          return { v: F.price(x.price), tone: win ? 'win' : null, note: x.campaign ? 'kampanya' : null };
        },
        action: function (r) { return r.parity.flag ? h('span.fix-line', null, h('a', { href: '#/simulator?sku=' + encodeURIComponent(r.sku) }, 'Düzelt')) : null; } }));
    }
    el.appendChild(holder); draw();
  }
  root.PAZAR = { connCard: connCard, connWarning: connWarning, statusRow: statusRow, unmatchedSection: unmatchedSection };
  root.PAGES = root.PAGES || {};
  root.PAGES.pazarbaglanti = { render: renderConn };
  root.PAGES.pazarstok = { render: renderStok };
  root.PAGES.pazarkar = { render: renderKar };
  root.PAGES.pazarfiyat = { render: renderFiyat };
})(typeof self !== 'undefined' ? self : this);
