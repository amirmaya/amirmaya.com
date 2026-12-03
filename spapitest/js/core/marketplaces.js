/* Pazaryeri karşılaştırma (Trendyol / Hepsiburada) — pure, no DOM. Reads the platform mock responses, matches products to the
   Amazon SKU model (barcode first, then seller SKU, then a manual map), and computes per-platform stock split, price parity and
   unit margin. Field names are the platforms' own (camelCase kept). Every output row carries ruleIds[] (PZR-*). */
(function (root) {
  var PLATFORMS = ['trendyol', 'hepsiburada'];
  var LABEL = { amazon: 'Amazon', trendyol: 'Trendyol', hepsiburada: 'Hepsiburada' };
  function mean(a) { var t = 0; a.forEach(function (x) { t += x; }); return a.length ? t / a.length : null; }
  function todayActive(p, today) { return (!p.startDate || p.startDate.slice(0, 10) <= today) && (!p.endDate || p.endDate.slice(0, 10) >= today); }
  /* ---------------- 1. index the raw platform responses */
  function index(raw) {
    var out = { trendyol: null, hepsiburada: null };
    if (raw.ty_inventory_and_price) {
      var variants = [], byBarcode = {}, byCode = {};
      raw.ty_inventory_and_price.content.forEach(function (c) {
        c.variants.forEach(function (v) {
          var rec = { platform: 'trendyol', key: v.barcode, barcode: v.barcode, code: v.stockCode, price: v.salePrice, listPrice: v.listPrice,
            stock: v.quantity, productMainId: c.productMainId, contentId: c.contentId, variantId: v.variantId, title: c.productMainId + ' · ' + v.stockCode };
          variants.push(rec); byBarcode[v.barcode] = rec; if (v.stockCode) byCode[v.stockCode] = rec;
        });
      });
      var sales = {}, cargoByOrder = {}, allRates = [], allCargo = [];
      ((raw.ty_cargo_invoice_items || {}).content || []).forEach(function (it) {
        if (it.shipmentPackageType === 'Gönderi Kargo Bedeli') { cargoByOrder[it.orderNumber] = it.amount; allCargo.push(it.amount); }
      });
      ((raw.ty_settlements_sale || {}).content || []).forEach(function (t) {
        if (t.transactionType !== 'Sale') return;
        var s = sales[t.barcode] || (sales[t.barcode] = { units: 0, rates: [], revenue: 0, cargo: [] });
        s.units++; s.rates.push(t.commissionRate); s.revenue += t.sellerRevenue; allRates.push(t.commissionRate);
        if (cargoByOrder[t.orderNumber] !== undefined) s.cargo.push(cargoByOrder[t.orderNumber]);
      });
      out.trendyol = { items: variants, byBarcode: byBarcode, byCode: byCode, sales: sales, fallbackRate: mean(allRates), fallbackCargo: mean(allCargo) };
    }
    if (raw.hb_listings) {
      var items = [], hByBarcode = {}, hByCode = {}, byHb = {}, comm = {};
      (raw.hb_products ? raw.hb_products.content : []).forEach(function (p) { byHb[p.hbSku] = p; });
      ((raw.hb_commissions || {}).commissions || []).forEach(function (c) { comm[c.sku] = c.commissionRate; });
      raw.hb_listings.listings.forEach(function (l) {
        var p = byHb[l.hepsiburadaSku] || {}, camp = (l.pricings || []).filter(function (x) { return todayActive(x, (raw.meta || {}).today || '2026-12-01'); })[0] || null;
        var rec = { platform: 'hepsiburada', key: l.hepsiburadaSku, hbSku: l.hepsiburadaSku, barcode: p.barcode || null, code: l.merchantSku, listPrice: l.price,
          price: camp ? camp.finalPrice : l.price, campaign: camp, stock: l.availableStock, isSalable: l.isSalable, isFulfilledByHB: l.isFulfilledByHB,
          commissionRate: comm[l.hepsiburadaSku] !== undefined ? comm[l.hepsiburadaSku] / 100 : null, title: (p.productName || l.merchantSku) + ' · ' + l.merchantSku };
        items.push(rec); if (rec.barcode) hByBarcode[rec.barcode] = rec; if (l.merchantSku) hByCode[l.merchantSku] = rec;
      });
      var tx = {}, allShip = [], allFee = [];
      ((raw.hb_transactions || {}).transactions || []).forEach(function (t) {
        var s = tx[t.sku] || (tx[t.sku] = { units: 0, delivery: 0, sharing: 0, processing: 0, commission: 0 });
        if (t.transactionType === 'Payment') s.units++;
        else if (t.transactionType === 'Commission') s.commission += -t.amount;
        else if (t.transactionType === 'DeliveryProcessingFee') s.delivery += -t.amount;
        else if (t.transactionType === 'ShipmentCostSharingExpense') s.sharing += -t.amount;
        else if (t.transactionType === 'ProcessingFeeExpense') s.processing += -t.amount;
      });
      Object.keys(tx).forEach(function (k) { var s = tx[k]; if (s.units) { allShip.push((s.delivery + s.sharing) / s.units); allFee.push(s.processing / s.units); } });
      out.hepsiburada = { items: items, byBarcode: hByBarcode, byCode: hByCode, tx: tx, fallbackShip: mean(allShip), fallbackFee: mean(allFee) };
    }
    return out;
  }
  /* ---------------- 2. matching (PZR-01): barcode → seller SKU → manual map. amazonList: [{sku, barcode}] */
  function match(amazonList, idx, manual) {
    manual = manual || {};
    var out = {};
    PLATFORMS.forEach(function (p) {
      var ix = idx[p];
      if (!ix) { out[p] = null; return; }
      var bySku = {}, used = {}, unmatchedAmazon = [], byKey = {};
      ix.items.forEach(function (r) { byKey[r.key] = r; });
      amazonList.forEach(function (s) {
        var rec = null, how = null;
        if (s.barcode && ix.byBarcode[s.barcode] && !used[ix.byBarcode[s.barcode].key]) { rec = ix.byBarcode[s.barcode]; how = 'barcode'; }
        else if (ix.byCode[s.sku] && !used[ix.byCode[s.sku].key]) { rec = ix.byCode[s.sku]; how = 'sku'; }
        else if (manual[p] && manual[p][s.sku] && byKey[manual[p][s.sku]] && !used[manual[p][s.sku]]) { rec = byKey[manual[p][s.sku]]; how = 'manual'; }
        if (rec) { used[rec.key] = true; bySku[s.sku] = { rec: rec, matchedBy: how }; } else unmatchedAmazon.push(s.sku);
      });
      var unmatchedPlatform = ix.items.filter(function (r) { return !used[r.key]; });
      var byHow = { barcode: 0, sku: 0, manual: 0 };
      Object.keys(bySku).forEach(function (k) { byHow[bySku[k].matchedBy]++; });
      out[p] = { bySku: bySku, unmatchedAmazon: unmatchedAmazon, unmatchedPlatform: unmatchedPlatform, matched: Object.keys(bySku).length,
        total: amazonList.length, platformTotal: ix.items.length, byHow: byHow, ruleIds: ['PZR-01'] };
    });
    return out;
  }
  /* ---------------- 3. unit economics per platform (PZR-06): fiyat − KDV − komisyon − platform bedeli − kargo − ürün maliyeti − stopaj */
  function unit(s, platform, rec, idx, inputs, P) {
    var k = s.kdvRate, price, rate, rateSrc, ship, shipSrc, fee, feeSrc, label;
    if (platform === 'amazon') {
      price = s.price; rate = s.fees.referralRate; rateSrc = 'ücret tahmini';
      ship = s.channel === 'FBA' ? s.fees.fba : s.shippingPerUnit; shipSrc = s.channel === 'FBA' ? 'FBA ücreti' : 'kendi kargon (girdi)';
      fee = 0; feeSrc = '—'; label = 'Amazon';
    } else if (platform === 'trendyol') {
      var ix = idx.trendyol, sl = ix.sales[rec.barcode];
      price = rec.price;
      if (sl && sl.rates.length) { rate = mean(sl.rates) / 100; rateSrc = 'son satışlardan (' + sl.rates.length + ' satır)'; }
      else { rate = (ix.fallbackRate || 0) / 100; rateSrc = 'tahmini: mağaza ortalaması'; }
      if (sl && sl.cargo.length) { ship = mean(sl.cargo); shipSrc = 'kargo faturasından (' + sl.cargo.length + ' paket)'; }
      else { ship = ix.fallbackCargo || 0; shipSrc = 'tahmini: mağaza ortalaması'; }
      fee = 0; feeSrc = 'fatura düzeyinde gelir, adede dağıtılmadı'; label = 'Trendyol';
    } else {
      var hx = idx.hepsiburada, tx = hx.tx[rec.hbSku];
      price = rec.price;
      if (rec.commissionRate !== null) { rate = rec.commissionRate; rateSrc = 'komisyon servisinden'; }
      else if (tx && tx.units) { rate = tx.commission / tx.units / price; rateSrc = 'kayıtlardan'; } else { rate = 0; rateSrc = 'bilinmiyor'; }
      if (tx && tx.units) { ship = (tx.delivery + tx.sharing) / tx.units; shipSrc = 'kayıtlardan (' + tx.units + ' sipariş)'; fee = tx.processing / tx.units; feeSrc = 'kayıtlardan'; }
      else { ship = hx.fallbackShip || 0; shipSrc = 'tahmini: mağaza ortalaması'; fee = hx.fallbackFee || 0; feeSrc = 'tahmini: mağaza ortalaması'; }
      label = 'Hepsiburada';
    }
    var kdv = price * k / (1 + k), net = price - kdv, commission = rate * price, stopaj = (inputs.stopajRate || 0) * net;
    var margin = price - kdv - commission - fee - ship - s.cogs - stopaj;
    var T = inputs.targetMargin, pct = net > 0 ? margin / net : 0;
    var status = pct >= T - 1e-9 ? 'hedefte' : (margin >= 0 ? 'yakın' : 'zararda');
    return { platform: platform, label: label, price: price, kdv: kdv, netPrice: net, commission: commission, commissionRate: rate, rateSrc: rateSrc,
      platformFee: fee, feeSrc: feeSrc, shipping: ship, shipSrc: shipSrc, cogs: s.cogs, cogsSource: s.cogsSource, stopaj: stopaj,
      margin: margin, marginPct: pct, status: status, target: T, ruleIds: ['PZR-06', 'PZR-07', 'PZR-08'] };
  }
  /* ---------------- 4. the module: one row per Amazon SKU that matches on at least one selected platform */
  function velocity(platform, rec, idx) {
    if (platform === 'trendyol') { var sl = idx.trendyol.sales[rec.barcode]; return sl ? sl.units / 30 : 0; }
    var tx = idx.hepsiburada.tx[rec.hbSku]; return tx ? tx.units / 30 : 0;
  }
  function build(model, platforms, manual) {
    var P = model.params, inputs = model.inputs, idx = index(model.raw);
    platforms = (platforms || PLATFORMS).filter(function (p) { return idx[p]; });
    var m = match(model.list.map(function (s) { return { sku: s.sku, barcode: s.barcode }; }), idx, manual);
    var rows = [];
    model.list.forEach(function (s) {
      var row = { sku: s.sku, s: s, barcode: s.barcode, amazon: { price: s.price, stock: s.stock, v: s.v30, unit: unit(s, 'amazon', null, idx, inputs, P) }, platforms: {}, any: false };
      platforms.forEach(function (p) {
        var hit = m[p] && m[p].bySku[s.sku];
        if (!hit) { row.platforms[p] = null; return; }
        row.any = true;
        var rec = hit.rec;
        row.platforms[p] = { rec: rec, matchedBy: hit.matchedBy, price: rec.price, listPrice: rec.listPrice, campaign: rec.campaign || null, stock: rec.stock,
          v: velocity(p, rec, idx), unit: unit(s, p, rec, idx, inputs, P) };
      });
      if (!row.any) return;
      // PZR-02/03 price parity
      var chans = [{ p: 'amazon', price: s.price }];
      platforms.forEach(function (p) { if (row.platforms[p]) chans.push({ p: p, price: row.platforms[p].price }); });
      var cheapest = chans.slice().sort(function (a, b) { return a.price - b.price; })[0];
      var others = chans.filter(function (c) { return c.p !== 'amazon'; }).sort(function (a, b) { return a.price - b.price; })[0];
      var diff = others ? (s.price - others.price) / others.price : 0;
      row.parity = { cheapest: cheapest.p, cheapestPrice: cheapest.price, cheapestOther: others ? others.p : null, cheapestOtherPrice: others ? others.price : null,
        diffPct: diff, flag: diff > P.PARITY_FLAG_PCT + 1e-9, equal: Math.abs(diff) <= P.PARITY_EQUAL_TOL + 1e-9, amazonCheapest: diff < -P.PARITY_EQUAL_TOL,
        ruleIds: ['PZR-02', 'PZR-03'] };
      // PZR-04/05 stock split
      var tStock = s.stock, tV = s.v30, maxOther = null;
      platforms.forEach(function (p) { var x = row.platforms[p]; if (x) { tStock += x.stock; tV += x.v; if (!maxOther || x.stock > maxOther.stock) maxOther = { p: p, stock: x.stock }; } });
      var cards = [];
      if (s.stock === 0 && maxOther && maxOther.stock > 0) cards.push({ kind: 'amazon-oos', p: maxOther.p, stock: maxOther.stock, text: 'Amazon’da 0, ' + LABEL[maxOther.p] + '’da ' + maxOther.stock });
      platforms.forEach(function (p) { var x = row.platforms[p]; if (x && x.stock === 0 && s.stock > 0 && x.v > 0) cards.push({ kind: 'platform-oos', p: p, stock: s.stock, text: LABEL[p] + '’da 0, Amazon’da ' + s.stock }); });
      row.stock = { total: tStock, totalV: tV, cover: tV > 0 ? tStock / tV : null, amazonCover: s.v30 > 0 ? s.stock / s.v30 : null, cards: cards, ruleIds: ['PZR-04', 'PZR-05', 'PZR-09'] };
      // PZR-06 best channel
      var units = [row.amazon.unit].concat(platforms.map(function (p) { return row.platforms[p] ? row.platforms[p].unit : null; }).filter(Boolean));
      row.best = units.slice().sort(function (a, b) { return b.margin - a.margin; })[0].platform;
      row.ruleIds = ['PZR-01'];
      rows.push(row);
    });
    var summary = { matched: {}, platforms: platforms };
    platforms.forEach(function (p) { summary.matched[p] = m[p] ? { matched: m[p].matched, total: m[p].total, platformTotal: m[p].platformTotal, byHow: m[p].byHow } : null; });
    var flagged = rows.filter(function (r) { return r.parity.flag; }), equal = rows.filter(function (r) { return r.parity.equal; }), amzCheap = rows.filter(function (r) { return r.parity.amazonCheapest; });
    var cards = []; rows.forEach(function (r) { r.stock.cards.forEach(function (c) { cards.push({ row: r, card: c }); }); });
    var avg = { amazon: mean(rows.map(function (r) { return r.amazon.unit.marginPct; })) };
    platforms.forEach(function (p) { avg[p] = mean(rows.filter(function (r) { return r.platforms[p]; }).map(function (r) { return r.platforms[p].unit.marginPct; })); });
    var bestCount = { amazon: 0 }; platforms.forEach(function (p) { bestCount[p] = 0; }); rows.forEach(function (r) { bestCount[r.best]++; });
    var covers = rows.map(function (r) { return r.stock.cover; }).filter(function (c) { return c !== null; }).sort(function (a, b) { return a - b; });
    return { rows: rows, match: m, idx: idx, platforms: platforms, summary: summary, flagged: flagged, equal: equal, amazonCheapest: amzCheap,
      avgDiff: mean(flagged.map(function (r) { return r.parity.diffPct; })), stockCards: cards, avgMargin: avg, bestCount: bestCount,
      totalPlatformStock: rows.reduce(function (t, r) { return t + r.stock.total - r.s.stock; }, 0),
      medianCover: covers.length ? covers[Math.floor(covers.length / 2)] : null, ruleIds: ['PZR-01', 'PZR-02', 'PZR-04', 'PZR-06'] };
  }
  /* ---------------- persistence: manual map (localStorage), connection state (sessionStorage; keys are never stored) */
  var MAP_KEY = 'spdemo.mp.map.v1', CONN_KEY = 'spdemo.mp.conn.v1';
  function loadMap(storage) { if (!storage) return {}; try { return JSON.parse(storage.getItem(MAP_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function saveMap(storage, map) { if (storage) storage.setItem(MAP_KEY, JSON.stringify(map)); }
  function setMap(map, platform, sku, key) { map[platform] = map[platform] || {}; if (key) map[platform][sku] = key; else delete map[platform][sku]; return map; }
  function loadConn(storage) { if (!storage) return {}; try { return JSON.parse(storage.getItem(CONN_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function saveConn(storage, conn) { if (storage) storage.setItem(CONN_KEY, JSON.stringify(conn)); }
  /* one plain sentence for a match result: "109 / 120 ürün eşleşti (barkod 103, SKU 6[, elle k])" (no formatter: plain digits) */
  function summaryText(m) {
    if (!m) return 'eşleşme yok';
    var how = m.byHow || { barcode: 0, sku: 0, manual: 0 };
    return m.matched + ' / ' + m.total + ' ürün eşleşti (barkod ' + how.barcode + ', SKU ' + how.sku + (how.manual ? ', elle ' + how.manual : '') + ')';
  }
  /* Özet comparison strip (v5): one row per question, one column per channel (Amazon first), the winning channel per row.
     price  = matched products where the channel is the cheapest (PZR-03); same-price products (within PARITY_EQUAL_TOL) count for nobody
     stock  = units on hand over the matched products (PZR-04 inputs)
     margin = mean unit net margin % over the matched products (PZR-06; same as the Kârlılık page KPI)
     flagged = products where Amazon is above the cheapest other channel by more than PARITY_FLAG_PCT (PZR-02). */
  function strip(mp) {
    var chans = ['amazon'].concat(mp.platforms || []), rows = mp.rows || [];
    var price = {}, stock = {};
    chans.forEach(function (p) { price[p] = 0; stock[p] = 0; });
    rows.forEach(function (r) {
      if (r.parity && !r.parity.equal && price[r.parity.cheapest] !== undefined) price[r.parity.cheapest]++;
      stock.amazon += r.s.stock;
      (mp.platforms || []).forEach(function (p) { if (r.platforms[p]) stock[p] += r.platforms[p].stock; });
    });
    var margin = {}; chans.forEach(function (p) { margin[p] = mp.avgMargin ? (mp.avgMargin[p] === undefined ? null : mp.avgMargin[p]) : null; });
    function win(vals) { var best = null; chans.forEach(function (p) { if (vals[p] !== null && (best === null || vals[p] > vals[best])) best = p; }); return best; }
    return { channels: chans, n: rows.length, flagged: (mp.flagged || []).length, equal: (mp.equal || []).length,
      rows: [{ key: 'price', values: price, win: win(price), ruleId: 'PZR-03', href: '#/pazarfiyat' },
        { key: 'stock', values: stock, win: win(stock), ruleId: 'PZR-04', href: '#/pazarstok' },
        { key: 'margin', values: margin, win: win(margin), ruleId: 'PZR-06', href: '#/pazarkar' }] };
  }
  var X = { PLATFORMS: PLATFORMS, LABEL: LABEL, index: index, match: match, unit: unit, build: build, strip: strip, MAP_KEY: MAP_KEY, CONN_KEY: CONN_KEY,
    loadMap: loadMap, saveMap: saveMap, setMap: setMap, loadConn: loadConn, saveConn: saveConn, summaryText: summaryText };
  if (typeof module === 'object' && module.exports) module.exports = X; else root.MARKETPLACES = X;
})(typeof self !== 'undefined' ? self : this);
