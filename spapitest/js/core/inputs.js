/* Seller inputs — "Amazon bu bilgiyi bilmez, sen gir". Storage is injected (localStorage in the browser).
   Ürün maliyeti = alış/üretim + ambalaj + diğer, adet başına, KDV hariç. Sources per part: 'girdi' (seller typed),
   'örnek' (sample value shipped with the demo), 'varsayılan' (bulk rule: % of KDV-hariç price, or category packaging). */
(function (root) {
  var KEY = 'spdemo.inputs.v1';
  function fromDefaults(def, P) {
    P = P || {};
    return { defaultCogsPct: def.defaultCogsPct, shipping: { MFN: def.shipping.MFN, SF: def.shipping.SF },
      fixedMonthly: def.fixedMonthly || 0,
      sampleCogs: Object.assign({}, def.cogs || {}),          // örnek değer (demo ile gelen), saklanmaz
      costs: {},                                              // satıcı girdisi: {sku: {buy, pack, other}}
      packByCat: Object.assign({}, P.DEFAULT_PACK || {}),
      kdvByCat: Object.assign({}, P.KDV_RATE || {}), kdv: {},
      invoiceKdvRate: P.INVOICE_KDV_RATE !== undefined ? P.INVOICE_KDV_RATE : 0.20,
      stopajRate: P.STOPAJ_RATE !== undefined ? P.STOPAJ_RATE : 0.01,
      targetMargin: P.TARGET_MARGIN !== undefined ? P.TARGET_MARGIN : 0.15, ignoreSamples: false };
  }
  function num(x) { return x !== null && x !== undefined && x !== '' && isFinite(x); }
  function load(storage, def, P) {
    var base = fromDefaults(def, P);
    if (!storage) return base;
    try {
      var raw = storage.getItem(KEY);
      if (!raw) return base;
      var s = JSON.parse(raw);
      if (typeof s.defaultCogsPct === 'number') base.defaultCogsPct = s.defaultCogsPct;
      if (s.shipping) { if (num(s.shipping.MFN)) base.shipping.MFN = +s.shipping.MFN; if (num(s.shipping.SF)) base.shipping.SF = +s.shipping.SF; }
      if (num(s.fixedMonthly)) base.fixedMonthly = +s.fixedMonthly;
      if (s.costs && typeof s.costs === 'object') base.costs = s.costs;
      else if (s.cogs && typeof s.cogs === 'object') Object.keys(s.cogs).forEach(function (k) {       // v1 format: cogs = {sku: number}
        if (num(s.cogs[k]) && s.cogs[k] !== base.sampleCogs[k]) base.costs[k] = { buy: +s.cogs[k] }; });
      ['packByCat', 'kdvByCat'].forEach(function (f) { if (s[f]) Object.keys(s[f]).forEach(function (k) { if (num(s[f][k])) base[f][k] = +s[f][k]; }); });
      if (s.kdv) Object.keys(s.kdv).forEach(function (k) { if (num(s.kdv[k])) base.kdv[k] = +s.kdv[k]; });
      ['invoiceKdvRate', 'stopajRate', 'targetMargin'].forEach(function (f) { if (num(s[f])) base[f] = +s[f]; });
      base.ignoreSamples = !!s.ignoreSamples;
      return base;
    } catch (e) { return base; }
  }
  function serial(inputs) {
    return { defaultCogsPct: inputs.defaultCogsPct, shipping: inputs.shipping, fixedMonthly: inputs.fixedMonthly, costs: inputs.costs,
      packByCat: inputs.packByCat, kdvByCat: inputs.kdvByCat, kdv: inputs.kdv, invoiceKdvRate: inputs.invoiceKdvRate,
      stopajRate: inputs.stopajRate, targetMargin: inputs.targetMargin, ignoreSamples: !!inputs.ignoreSamples };
  }
  function save(storage, inputs) { if (storage) storage.setItem(KEY, JSON.stringify(serial(inputs))); }
  function reset(storage) { if (storage) storage.removeItem(KEY); }
  function clone(inputs) {
    var c = JSON.parse(JSON.stringify(serial(inputs)));
    c.sampleCogs = Object.assign({}, inputs.sampleCogs);
    return c;
  }
  /* part: 'buy' | 'pack' | 'other'; empty → remove the seller's value (back to örnek / varsayılan) */
  function setCost(inputs, sku, part, value) {
    var x = inputs.costs[sku] || {};
    if (!num(value)) delete x[part]; else x[part] = Math.max(0, +value);
    if (Object.keys(x).length) inputs.costs[sku] = x; else delete inputs.costs[sku];
    return inputs;
  }
  function setCogs(inputs, sku, value) { return setCost(inputs, sku, 'buy', value); }
  /* bulk: alış/üretim = pct × KDV-hariç fiyat for every SKU; overwrite=true also clears typed and sample values */
  function applyBulkPct(inputs, pct, overwrite, skus) {
    setDefaultCogsPct(inputs, pct);
    if (overwrite) {
      (skus || Object.keys(inputs.costs)).forEach(function (k) { setCost(inputs, k, 'buy', null); });
      inputs.ignoreSamples = true;
    }
    return inputs;
  }
  function setDefaultCogsPct(inputs, pct) { inputs.defaultCogsPct = Math.min(0.95, Math.max(0, +pct)); return inputs; }
  function setShipping(inputs, s) {
    if (s && num(s.MFN)) inputs.shipping.MFN = Math.max(0, +s.MFN);
    if (s && num(s.SF)) inputs.shipping.SF = Math.max(0, +s.SF);
    return inputs;
  }
  function setFixed(inputs, v) { inputs.fixedMonthly = Math.max(0, +v || 0); return inputs; }
  function setRate(inputs, field, v, max) { if (num(v)) inputs[field] = Math.min(max === undefined ? 1 : max, Math.max(0, +v)); return inputs; }
  function parseNum(s) {
    s = String(s).trim().replace(/\s|₺|TL/gi, '');
    if (s === '') return NaN;
    if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.');
    return /^-?\d+(\.\d+)?$/.test(s) ? parseFloat(s) : NaN;
  }
  /* columns: sku;alış[;ambalaj[;diğer]] (';' or tab; ',' only for sku,maliyet). Turkish decimal comma accepted with ';' / tab.
     rows[sku] = alış (number, back-compatible); parts[sku] = {buy, pack?, other?} */
  function parseCogsCsv(text, knownSkus) {
    var rows = {}, parts = {}, errors = [];
    var lines = String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/);
    lines.forEach(function (line, i) {
      if (!line.trim()) return;
      var sep = line.indexOf(';') >= 0 ? ';' : (line.indexOf('\t') >= 0 ? '\t' : ',');
      var cols = line.split(sep).map(function (c) { return c.trim().replace(/^"|"$/g, ''); });
      if (sep === ',' && cols.length > 2) cols = [cols[0], cols.slice(1).join(',')];      // "sku,1.234,5" stays one number
      if (cols.length < 2) { errors.push('Satır ' + (i + 1) + ': en az iki sütun bekleniyor (sku;maliyet)'); return; }
      var sku = cols[0], v = parseNum(cols[1]);
      if (i === 0 && isNaN(v)) return; // header
      if (isNaN(v) || v < 0) { errors.push('Satır ' + (i + 1) + ': maliyet sayı değil (' + cols[1] + ')'); return; }
      if (knownSkus && knownSkus.indexOf(sku) < 0) { errors.push('Satır ' + (i + 1) + ': SKU bulunamadı (' + sku + ')'); return; }
      var p = { buy: v };
      if (cols.length > 2 && cols[2] !== '') { var a = parseNum(cols[2]); if (isNaN(a) || a < 0) { errors.push('Satır ' + (i + 1) + ': ambalaj sayı değil (' + cols[2] + ')'); return; } p.pack = a; }
      if (cols.length > 3 && cols[3] !== '') { var o = parseNum(cols[3]); if (isNaN(o) || o < 0) { errors.push('Satır ' + (i + 1) + ': diğer sayı değil (' + cols[3] + ')'); return; } p.other = o; }
      rows[sku] = v; parts[sku] = p;
    });
    return { ok: errors.length === 0, rows: rows, parts: parts, count: Object.keys(rows).length, errors: errors };
  }
  /* per-SKU cost parts with sources; priceExKdv = KDV-hariç list price */
  function costOf(inputs, sku, category, priceExKdv) {
    var c = inputs.costs[sku] || {}, out = {};
    if (num(c.buy)) out.buy = { tl: +c.buy, src: 'girdi' };
    else if (!inputs.ignoreSamples && num(inputs.sampleCogs[sku])) out.buy = { tl: +inputs.sampleCogs[sku], src: 'örnek' };
    else out.buy = { tl: inputs.defaultCogsPct * priceExKdv, src: 'varsayılan' };
    out.pack = num(c.pack) ? { tl: +c.pack, src: 'girdi' } : { tl: +(inputs.packByCat[category] || 0), src: 'örnek' };
    out.other = num(c.other) ? { tl: +c.other, src: 'girdi' } : { tl: 0, src: 'boş' };
    out.total = out.buy.tl + out.pack.tl + out.other.tl;
    out.source = out.buy.src;
    return out;
  }
  var I = { KEY: KEY, load: load, save: save, reset: reset, fromDefaults: fromDefaults, clone: clone, serial: serial, setCogs: setCogs, setCost: setCost,
    applyBulkPct: applyBulkPct, setDefaultCogsPct: setDefaultCogsPct, setShipping: setShipping, setFixed: setFixed, setRate: setRate,
    parseCogsCsv: parseCogsCsv, costOf: costOf };
  if (typeof module === 'object' && module.exports) module.exports = I; else root.INPUTS = I;
})(typeof self !== 'undefined' ? self : this);
