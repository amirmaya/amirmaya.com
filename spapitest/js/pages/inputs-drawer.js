/* "Maliyetlerim" drawer — the only manual inputs: profit target, product cost (alış/üretim + ambalaj + diğer), shipping, fixed costs, tax rates. */
(function (root) {
  var h = root.DOM.h;
  var openEl = null;
  function close() { if (openEl) { openEl.forEach(function (e) { e.remove(); }); openEl = null; } document.removeEventListener('keydown', onKey); }
  function onKey(e) { if (e.key === 'Escape') close(); }
  var CAT = { AYAKKABI: 'Ayakkabı', GIYIM: 'Giyim', CANTA_AKSESUAR: 'Çanta ve aksesuar' };
  function open(ctx, focusSku) {
    close();
    var F = ctx.F, P = ctx.P, model = ctx.model, I = root.INPUTS;
    var draft = I.clone(ctx.inputs);
    var skuList = Object.keys(model.skus);
    function pctVal(x) { return Math.round(x * 1000) / 10; }
    function numInput(id, value, step, onChange, attrs) {
      var inp = h('input', Object.assign({ type: 'number', id: id, value: value, step: step || 1, min: 0 }, attrs || {}));
      inp.addEventListener('input', function () { onChange(inp.value); });
      return inp;
    }
    function field(id, label, help, inp) { return h('div.field', null, h('label', { htmlFor: id }, label, help ? h('small', null, help) : null), inp); }
    function sec(id, title, sub) { return h('section.in-sec', { id: id }, h('h2', null, title), sub ? h('p.muted.small', { style: 'margin:4px 0 12px' }, sub) : null); }
    // ---------- 1. hedef
    var tgtNum = numInput('in-target', pctVal(draft.targetMargin), 1, function (v) { I.setRate(draft, 'targetMargin', (+v || 0) / 100, 0.9); tgtRange.value = pctVal(draft.targetMargin); tgtText(); }, { max: 90 });
    var tgtRange = h('input', { type: 'range', min: 0, max: 50, step: 1, value: pctVal(draft.targetMargin), 'aria-label': 'Hedef net kâr %' });
    var tgtSentence = h('p.in-sentence', { id: 'in-target-sentence' });
    function tgtText() { tgtSentence.textContent = 'Her üründen en az %' + F.num(draft.targetMargin * 100, 0) + ' net kâr istiyorum.'; }
    tgtRange.addEventListener('input', function () { I.setRate(draft, 'targetMargin', +tgtRange.value / 100, 0.9); tgtNum.value = tgtRange.value; tgtText(); });
    tgtText();
    var s1 = sec('in-hedef', 'Kârlılık hedefi', 'Net kâr = satıştan KDV, Amazon ücretleri, kargo, reklam, ürün maliyeti ve stopaj çıktıktan sonra kalan; KDV hariç fiyata göre yüzde.');
    s1.appendChild(tgtSentence);
    s1.appendChild(h('div.slider', { style: 'margin:8px 0 4px' }, tgtRange));
    s1.appendChild(field('in-target', 'Hedef net kâr (%)', 'Her ürün hedefte, hedefe yakın veya zararda diye işaretlenir', tgtNum));
    // ---------- 2. ürün maliyeti
    var s2 = sec('in-maliyet', 'Ürün başı maliyet', 'Adet başına, KDV hariç: alış veya üretim maliyeti + ambalaj + diğer (etiket, kargo poşeti, depoya getirme…).');
    s2.appendChild(h('div.chip.warn', { style: 'margin-bottom:12px' }, 'Tablodaki değerler örnek değer, kendininkini gir'));
    var pctInp = numInput('in-cogs-pct', pctVal(draft.defaultCogsPct), 0.5, function (v) { I.setDefaultCogsPct(draft, (+v || 0) / 100); renderTable(); }, { max: 95 });
    var over = h('input', { type: 'checkbox', id: 'in-bulk-over' });
    var bulkMsg = h('div.msg');
    s2.appendChild(h('div.bulk', null,
      h('div.bulk-line', null, h('span', null, 'Tüm ürünlere aynı oran: alış/üretim maliyeti = KDV hariç fiyatın %'), pctInp, h('span', null, '’i')),
      h('label.check', { htmlFor: 'in-bulk-over' }, over, ' Girdiğim ve örnek değerlerin yerine de uygula'),
      h('div', { style: 'margin-top:8px' }, h('button.btn', { type: 'button', id: 'in-bulk-apply', onclick: function () {
        I.applyBulkPct(draft, (+pctInp.value || 0) / 100, over.checked, skuList);
        bulkMsg.className = 'msg ok'; bulkMsg.textContent = over.checked ? 'Bütün ürünlerde alış maliyeti fiyatın %' + pctInp.value + '’i oldu. Kaydet’e bas.' : 'Maliyet girilmemiş ürünlerde oran %' + pctInp.value + ' oldu. Kaydet’e bas.';
        renderTable(); } }, 'Uygula')), bulkMsg));
    var packRow = h('div.cat-grid');
    Object.keys(CAT).forEach(function (c) {
      packRow.appendChild(h('div.field', null, h('label', { htmlFor: 'in-pack-' + c }, 'Ambalaj, ' + CAT[c].toLowerCase(), h('small', null, '₺ / adet, örnek değer')),
        numInput('in-pack-' + c, draft.packByCat[c] || 0, 1, function (v) { draft.packByCat[c] = Math.max(0, +v || 0); renderTable(); })));
    });
    s2.appendChild(packRow);
    var paste = h('textarea.ai-q', { id: 'in-csv-text', placeholder: 'Excel’den kopyala yapıştır: sku;alış;ambalaj;diğer\nKS-AER-40;1050;12;0\nKS-COR;62,5' });
    var csvMsg = h('div.msg', { id: 'in-csv-msg' });
    function readCsv(text) {
      var res = I.parseCogsCsv(text, skuList);
      Object.keys(res.parts).forEach(function (k) { var x = res.parts[k]; I.setCost(draft, k, 'buy', x.buy); if (x.pack !== undefined) I.setCost(draft, k, 'pack', x.pack); if (x.other !== undefined) I.setCost(draft, k, 'other', x.other); });
      csvMsg.className = 'msg ' + (res.ok ? 'ok' : 'err');
      csvMsg.textContent = res.count + ' ürün okundu' + (res.errors.length ? '; ' + res.errors.length + ' hata: ' + res.errors.slice(0, 3).join(' · ') : '') + '. Kaydet’e bas.';
      renderTable();
    }
    var file = h('input', { type: 'file', accept: '.csv,.txt', id: 'in-csv' });
    file.addEventListener('change', function () { var f = file.files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function () { readCsv(rd.result); }; rd.readAsText(f); });
    s2.appendChild(h('div', { style: 'margin-top:16px' }, h('div.mod-t', null, 'Toplu yapıştır'),
      h('p.muted.small', { style: 'margin:2px 0 8px' }, 'Her satırda sku ve maliyet; ambalaj ve diğer isteğe bağlı. Ayraç noktalı virgül veya sekme; ondalık virgül olabilir.'),
      paste, h('div.row', { style: 'margin-top:8px' }, h('button.btn', { type: 'button', id: 'in-csv-read', onclick: function () { readCsv(paste.value); } }, 'Yapıştırılanı oku'),
        h('span.faint.small', null, 'veya dosya seç'), file), csvMsg));
    var q = h('input', { type: 'search', placeholder: 'Ürün ara', value: focusSku || '', id: 'in-search' });
    var tableWrap = h('div', { id: 'in-cost-table' });
    var SRC = { girdi: ['senin', 'pos'], 'örnek': ['örnek', 'warn'], 'varsayılan': ['oran', ''], 'boş': ['—', ''] };
    function renderTable() {
      root.DOM.clear(tableWrap);
      var term = q.value.trim().toLowerCase();
      var list = model.list.filter(function (s) { return !term || s.sku.toLowerCase().indexOf(term) >= 0 || s.title.toLowerCase().indexOf(term) >= 0; }).slice(0, 40);
      var tb = h('tbody');
      list.forEach(function (s) {
        var kRate = draft.kdv[s.sku] !== undefined ? draft.kdv[s.sku] : draft.kdvByCat[s.feeCategory];
        var c = I.costOf(draft, s.sku, s.feeCategory, s.price / (1 + kRate)), mine = draft.costs[s.sku] || {};
        var total = h('td.r.cost-total', null, F.tl(c.total));
        function cell(part, cur) {
          var inp = h('input', { type: 'number', min: 0, step: 1, value: mine[part] !== undefined ? mine[part] : '', placeholder: F.num(cur.tl, 0), 'data-sku': s.sku, 'data-part': part, 'aria-label': s.sku + ' ' + part });
          inp.addEventListener('input', function () { I.setCost(draft, s.sku, part, inp.value === '' ? null : +inp.value); var n = I.costOf(draft, s.sku, s.feeCategory, s.price / (1 + kRate)); total.textContent = F.tl(n.total); });
          return h('td.r', null, inp, mine[part] === undefined && cur.src !== 'boş' ? h('div', null, h('span', { class: 'chip ' + SRC[cur.src][1], style: 'margin-top:2px' }, SRC[cur.src][0])) : null);
        }
        var kInp = h('input', { type: 'number', min: 0, max: 30, step: 1, value: draft.kdv[s.sku] !== undefined ? pctVal(draft.kdv[s.sku]) : '', placeholder: pctVal(draft.kdvByCat[s.feeCategory]), 'aria-label': s.sku + ' KDV %', style: 'width:56px' });
        kInp.addEventListener('input', function () { if (kInp.value === '') delete draft.kdv[s.sku]; else draft.kdv[s.sku] = Math.min(0.3, Math.max(0, +kInp.value / 100)); });
        tb.appendChild(h('tr', null, h('td', null, h('div', null, s.sku), h('div.faint.small', null, root.ENGINE.shortTitle(s))),
          h('td.r', null, F.tl(s.price)), cell('buy', c.buy), cell('pack', c.pack), cell('other', c.other), total, h('td.r', null, kInp)));
      });
      tableWrap.appendChild(h('table.tbl.cogs-tbl', null, h('thead', null, h('tr', null, h('th', null, 'Ürün'), h('th.r', null, 'Fiyat'), h('th.r', null, 'Alış / üretim'),
        h('th.r', null, 'Ambalaj'), h('th.r', null, 'Diğer'), h('th.r', null, 'Toplam'), h('th.r', null, 'KDV %'))), tb));
      if (!list.length) tableWrap.appendChild(h('div.empty', null, 'Bu aramaya uyan ürün yok. Başka bir kelime dene.'));
      else if (list.length === 40) tableWrap.appendChild(h('p.faint.small', { style: 'margin-top:8px' }, 'İlk 40 ürün gösteriliyor; aramayla daralt.'));
    }
    q.addEventListener('input', renderTable);
    s2.appendChild(h('div', { style: 'margin-top:16px' }, h('div.mod-t', null, 'Tek tek düzenle'),
      h('p.muted.small', { style: 'margin:2px 0 8px' }, 'Boş kutu örnek değeri veya oranı kullanır (gri yazı). Yazdığın değer “senin” olur.'), h('div.search', { style: 'margin-bottom:8px' }, q), tableWrap));
    // ---------- 3. kargo + sabit
    var s3 = sec('in-kargo', 'Kargo ve sabit giderler', 'FBA siparişlerinde kargo Amazon’un FBA ücretinin içinde; burada sadece kendi gönderdiğin siparişler.');
    s3.appendChild(field('in-ship-mfn', 'Kendi kargon, MFN (₺/sipariş)', 'KDV dahil, kargo faturandaki tutar', numInput('in-ship-mfn', draft.shipping.MFN, 1, function (v) { I.setShipping(draft, { MFN: +v || 0 }); })));
    s3.appendChild(field('in-ship-sf', 'Kendi kargon, Seller Flex (₺/sipariş)', 'KDV dahil; Prime rozetiyle sen gönderirsin', numInput('in-ship-sf', draft.shipping.SF, 1, function (v) { I.setShipping(draft, { SF: +v || 0 }); })));
    s3.appendChild(field('in-fixed', 'Aylık sabit giderler (₺)', 'Kira, maaş, yazılım… isteğe bağlı', numInput('in-fixed', draft.fixedMonthly, 100, function (v) { I.setFixed(draft, v); })));
    // ---------- 4. vergiler
    var s4 = sec('in-vergi', 'Vergiler', P.TAX_NOTE);
    Object.keys(CAT).forEach(function (c) {
      s4.appendChild(field('in-kdv-' + c, 'Satış KDV’si, ' + CAT[c].toLowerCase() + ' (%)', 'Satış fiyatının içindeki KDV devlete gider, senin gelirin değil',
        numInput('in-kdv-' + c, pctVal(draft.kdvByCat[c]), 1, function (v) { draft.kdvByCat[c] = Math.min(0.3, Math.max(0, (+v || 0) / 100)); renderTable(); }, { max: 30 })));
    });
    s4.appendChild(field('in-inv-kdv', 'Faturalardaki KDV (%)', 'Amazon ücreti, reklam ve kargo faturalarının içindeki KDV; satış KDV’sinden düşersin',
      numInput('in-inv-kdv', pctVal(draft.invoiceKdvRate), 1, function (v) { I.setRate(draft, 'invoiceKdvRate', (+v || 0) / 100, 0.3); }, { max: 30 })));
    s4.appendChild(field('in-stopaj', 'E-ticaret stopajı (%)', 'Amazon ödemeni yaparken KDV hariç satıştan keser; yıllık gelir vergisinden düşülür',
      numInput('in-stopaj', pctVal(draft.stopajRate), 0.1, function (v) { I.setRate(draft, 'stopajRate', (+v || 0) / 100, 0.1); }, { max: 10 })));
    var msg = h('div.msg');
    var drawer = h('aside.drawer.wide', { role: 'dialog', 'aria-label': 'Maliyetlerim', id: 'inputs-drawer' },
      h('div.drawer-head', null, h('div.row', null, h('h1', null, 'Maliyetlerim'), h('span.spacer'), h('button.btn', { type: 'button', onclick: close }, 'Kapat')),
        h('div.chip.manual', { style: 'margin-top:10px' }, 'Amazon bu bilgiyi bilmez, sen gir'),
        h('nav.in-nav', null, [['in-hedef', 'Hedef'], ['in-maliyet', 'Ürün maliyeti'], ['in-kargo', 'Kargo ve sabit gider'], ['in-vergi', 'Vergiler']].map(function (x) {
          return h('a', { href: '#', onclick: function (e) { e.preventDefault(); drawer.querySelector('#' + x[0]).scrollIntoView({ block: 'start' }); } }, x[1]); })),
        h('p.muted.small', { style: 'margin-top:8px' }, 'Sadece bu tarayıcıda saklanır. Kaydet’e basınca bütün sayfalardaki kâr ve marj yeniden hesaplanır.')),
      h('div.drawer-body', null, s1, s2, s3, s4),
      h('div.drawer-foot', null, msg,
        h('button.btn', { type: 'button', id: 'inputs-reset', onclick: function () { close(); ctx.resetInputs(); } }, 'Varsayılana dön'),
        h('button.btn.primary', { type: 'button', id: 'inputs-save', onclick: function () { close(); ctx.saveInputs(draft); } }, 'Kaydet')));
    renderTable();
    var bd = h('div.backdrop', { onclick: close });
    document.body.appendChild(bd); document.body.appendChild(drawer);
    openEl = [bd, drawer];
    document.addEventListener('keydown', onKey);
    if (focusSku) drawer.querySelector('#in-maliyet').scrollIntoView({ block: 'start' });
  }
  root.INPUTS_DRAWER = { open: open, close: close };
})(typeof self !== 'undefined' ? self : this);
