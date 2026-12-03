/* v5 simple UI kit — the shared pieces every simplified page uses (feedback 2026-12: "very easy, guidance, no paragraphs").
   head      title + one short line (≤ ~10 words) + round i; nothing else above the numbers
   next      one-line "Sonraki adım" hint with one button
   tiles     big-number tiles; with onPick they double as the page's filter (data-pill ids)
   compare   side-by-side channel table: product rows × Amazon | Trendyol | Hepsiburada columns, winning / problem cell highlighted
   strip     Özet's compact comparison (price · stock · net margin per channel, winner per row) from MARKETPLACES.strip
   mpTabs    Fiyat · Stok · Kâr tabs that join the three comparison pages
   emptyCta  one-sentence empty state with a button
   Text is short on purpose; explanations live behind UI.info (rule registry) and on the Rehber page. */
(function (root) {
  var h = root.DOM.h, U = root.UI, C = root.CHART;
  function L(p) { return p === 'amazon' ? 'Amazon' : root.MARKETPLACES.LABEL[p]; }
  function head(el, o) {
    o = o || {};
    el.appendChild(h('div.page-head.v5-head', null,
      h('div.row', null, h('h1', null, o.title), o.ruleId ? U.info(o.ruleId) : null, h('span.spacer'), o.right || null),
      o.line ? h('p.v5-line', null, o.line) : null));
  }
  /* o: {text, label, href | onClick, id} */
  function next(o) {
    var btn = o.href ? h('a.btn.primary', { href: o.href, id: o.id || null }, o.label)
      : h('button.btn.primary', { type: 'button', id: o.id || null, onclick: o.onClick }, o.label);
    return h('div.next-step', { 'data-next': '1' }, h('span.next-tag', null, 'Sonraki adım'), h('span.next-text', null, o.text), h('span.spacer'), o.label ? btn : null);
  }
  /* items: [{id, label, value, tone, elId, ruleId}] */
  function tiles(items, active, onPick) {
    return h('div.tiles', null, items.map(function (it) {
      var kids = [h('div.tile-k', null, it.tone ? h('span', { class: 'dot ' + it.tone }) : null, it.label, it.ruleId ? U.info(it.ruleId) : null),
        h('div.tile-v', { id: it.elId || null }, it.value)];
      if (!onPick || !it.id) return h('div.tile', null, kids);
      return h('div', { class: 'tile pick' + (it.id === active ? ' active' : ''), role: 'button', tabindex: '0', 'data-pill': it.id, 'aria-pressed': it.id === active ? 'true' : 'false',
        onclick: function (e) { if (e.target.closest && e.target.closest('.pop-wrap')) return; onPick(it.id); },
        onkeydown: function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); onPick(it.id); } } }, kids);
    }));
  }
  function platHead(p) { return h('span.plat-head', { 'data-plat': p }, L(p)); }
  /* o: {id, channels, rows, product(row) → node, cell(row, ch) → {v: node, tone: 'win'|'bad'|null, note} | null, action(row) → node, limit} */
  function compare(o) {
    var limit = o.limit || 0, all = false;
    var tbody = h('tbody');
    var tbl = h('table.tbl.cmp-tbl', null, h('thead', null, h('tr', null, h('th', null, 'Ürün'),
      o.channels.map(function (p) { return h('th.r.cmp-ch', { 'data-plat': p }, platHead(p)); }), o.action ? h('th', null, '') : null)), tbody);
    function draw() {
      root.DOM.clear(tbody);
      (all || !limit ? o.rows : o.rows.slice(0, limit)).forEach(function (r) {
        tbody.appendChild(h('tr', null, h('td', null, o.product(r)), o.channels.map(function (p) {
          var c = o.cell(r, p);
          if (!c) return h('td.r.cmp-cell.cmp-none', { 'data-plat': p }, h('span.faint', null, '—'));
          return h('td', { class: 'r cmp-cell' + (c.tone ? ' cmp-' + c.tone : ''), 'data-plat': p }, h('span.cmp-v', null, c.v), c.note ? h('span.cmp-note', null, c.note) : null);
        }), o.action ? h('td.cmp-act', null, o.action(r)) : null));
      });
    }
    draw();
    var wrap = h('div.tbl-wrap', null, tbl);
    if (limit && o.rows.length > limit) {
      var btn = h('button.btn.link', { type: 'button', onclick: function () { all = !all; draw(); btn.textContent = all ? 'Daha az göster' : 'Tümünü göster (' + o.rows.length + ')'; } }, 'Tümünü göster (' + o.rows.length + ')');
      wrap.appendChild(h('div.more', null, btn));
    }
    return h('div.card.cmp-card', { id: o.id || null }, wrap);
  }
  /* Özet strip. st = MARKETPLACES.strip(mp) */
  function strip(ctx, st) {
    var F = ctx.F, LBL = { price: 'En ucuz', stock: 'Stok', margin: 'Net marj' };
    function val(key, v) { if (v === null || v === undefined) return '—'; return key === 'price' ? F.num(v) + ' ürün' : (key === 'stock' ? F.num(v) + ' adet' : F.pct(v)); }
    var tbl = h('table.tbl.cmp-tbl.strip-tbl', null,
      h('thead', null, h('tr', null, h('th', null, ''), st.channels.map(function (p) { return h('th.r.cmp-ch', { 'data-plat': p }, platHead(p)); }))),
      h('tbody', null, st.rows.map(function (r) {
        return h('tr', { 'data-strip': r.key }, h('td', null, h('span.strip-k', null, LBL[r.key], U.info(r.ruleId))),
          st.channels.map(function (p) { return h('td', { class: 'r cmp-cell' + (r.win === p ? ' cmp-win' : ''), 'data-plat': p }, h('span.cmp-v', null, val(r.key, r.values[p]))); }));
      })));
    var foot = st.flagged > 0
      ? h('div.strip-foot', null, h('span.dot.neg'), h('span', null, st.flagged + ' üründe Amazon daha pahalı'), h('span.spacer'), h('a.btn.primary', { href: '#/pazarfiyat', id: 'ozet-compare-open' }, 'Karşılaştırmayı aç'))
      : h('div.strip-foot', null, h('span.dot.pos'), h('span', null, 'Amazon fiyatların rekabetçi'), h('span.spacer'), h('a.btn', { href: '#/pazarfiyat', id: 'ozet-compare-open' }, 'Karşılaştırmayı aç'));
    return h('div.card.strip-card', { id: 'ozet-compare' },
      h('div.card-cap', null, 'Amazon · ' + st.channels.slice(1).map(L).join(' · '), h('span.right', null, st.n + ' ortak ürün')),
      h('div.tbl-wrap', null, tbl), foot);
  }
  function mpTabs(active) {
    var items = [{ id: 'pazarfiyat', label: 'Fiyat' }, { id: 'pazarstok', label: 'Stok' }, { id: 'pazarkar', label: 'Kâr' }]
      .filter(function (t) { return root.MODULES.isEnabled(t.id); }).map(function (t) { return { id: t.id, label: t.label, href: '#/' + t.id }; });
    var nav = U.tabs(items, active); nav.classList.add('mp-tabs');
    return nav;
  }
  function emptyCta(text, label, href, onClick) {
    return h('div.empty.empty-cta', null, h('span', null, text), label ? (href ? h('a.btn.primary', { href: href }, label) : h('button.btn.primary', { type: 'button', onclick: onClick }, label)) : null);
  }
  root.SIMPLE = { head: head, next: next, tiles: tiles, compare: compare, strip: strip, mpTabs: mpTabs, emptyCta: emptyCta, platHead: platHead, L: L };
})(typeof self !== 'undefined' ? self : this);
