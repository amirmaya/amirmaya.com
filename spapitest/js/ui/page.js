/* Shared page pieces for the module pages: head, KPI grid, sections, SKU cell, band chip, tabs, CSV download, "show all". */
(function (root) {
  var h = root.DOM.h, qm = root.DOM.qm;
  function head(el, title, sub, extra) {
    el.appendChild(h('div.page-head', null, h('div.row', null, h('h1', null, title), h('span.spacer'), extra || null), sub ? h('p.sub', null, sub) : null));
  }
  /* items: [{k, v, s, rule, tone:'pos'|'neg'|'warn', id, href}] */
  function kpis(items) {
    return h('div.kpis', null, items.map(function (it) {
      var body = [h('div.k', null, it.tone ? h('span', { class: 'dot ' + it.tone }) : null, it.k, it.rule ? qm(it.rule) : null),
        h('div.v', { id: it.id || null }, it.v), it.s ? h('div.s', null, it.s) : null];
      return h('div.card.kpi-card', null, h('div.kpi', null, body));
    }));
  }
  function section(title, meta, right) {
    var sec = h('section.section');
    sec.appendChild(h('div.section-head', null, h('h2', null, title), meta ? h('span.meta', null, meta) : null, right ? h('span.right', null, right) : null));
    return sec;
  }
  function skuCell(s, opts) {
    opts = opts || {};
    var t = root.ENGINE.shortTitle(s);
    return h('div.sku-cell', null,
      opts.sim ? h('a', { href: '#/simulator?sku=' + encodeURIComponent(s.sku), title: 'Simülatörde aç' }, t) : h('div', null, t),
      h('div.faint.small', null, s.sku + (opts.channel === false ? '' : ' · ' + s.channel)));
  }
  function bandChip(band, c, F) {
    if (band === 'none' || c === null || c === undefined) return h('span.faint', null, '—');
    var cls = band === 'red' ? 'neg' : (band === 'green' ? 'pos' : 'warn');
    return h('span', { class: 'chip ' + cls, 'data-band': band }, F.num(Math.floor(c), 0) + ' gün'); /* floor, same as the stockout sentence and date (STK-01) */
  }
  function statusChip(text, tone) { return h('span', { class: 'chip' + (tone ? ' ' + tone : '') }, text); }
  function tabs(items, active) {
    return h('nav.tabs', { 'aria-label': 'Bölümler' }, items.map(function (t) {
      return h('a', { class: 'tab' + (t.id === active ? ' active' : ''), href: t.href, 'data-tab': t.id }, t.label, t.count !== undefined ? h('span.count', null, String(t.count)) : null);
    }));
  }
  function pills(items, active, onPick) {
    return h('div.pills', null, items.map(function (t) {
      return h('button', { type: 'button', class: 'pill' + (t.id === active ? ' active' : ''), 'data-pill': t.id, onclick: function () { onPick(t.id); } },
        t.label, t.count !== undefined ? h('span.count', null, String(t.count)) : null);
    }));
  }
  /* table over all rows that shows the first n after sorting, and a "Tümünü göster" button */
  function limitedTable(cols, rows, n, opts) {
    var wrap = h('div.tbl-wrap'), all = false;
    var tbl = root.DOM.table(cols, rows, Object.assign({}, opts || {}, { limit: n }));
    wrap.appendChild(tbl);
    if (rows.length > n) {
      var btn = h('button.btn.link', { type: 'button', onclick: function () {
        all = !all; tbl.setLimit(all ? null : n); btn.textContent = all ? 'Daha az göster' : 'Tümünü göster (' + rows.length + ')';
      } }, 'Tümünü göster (' + rows.length + ')');
      wrap.appendChild(h('div.more', null, btn));
    }
    return wrap;
  }
  function table(cols, rows, opts) { return h('div.tbl-wrap', null, root.DOM.table(cols, rows, opts)); }
  function download(name, text) {
    var blob = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' });
    var a = h('a', { href: URL.createObjectURL(blob), download: name });
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  }
  /* "?" popover: one sentence what it is + where the number comes from, and a link to the rule */
  var openPop = null;
  function pop(text, ruleId) {
    var wrap = h('span.pop-wrap'), box = null;
    var btn = h('button', { type: 'button', class: 'qm pop-btn', 'aria-expanded': 'false', 'aria-label': 'Bu nedir?' }, '?');
    function hide() { if (box) { box.remove(); box = null; btn.setAttribute('aria-expanded', 'false'); if (openPop === hide) openPop = null; } }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (box) { hide(); return; }
      if (openPop) openPop();
      box = h('span.pop', { role: 'tooltip' }, text, ruleId ? h('a', { href: '#/kurallar#' + ruleId }, ' Kural ' + ruleId) : null);
      wrap.appendChild(box); btn.setAttribute('aria-expanded', 'true'); openPop = hide;
    });
    wrap.appendChild(btn);
    return wrap;
  }
  document.addEventListener('click', function (e) { if (openPop && !(e.target.closest && e.target.closest('.pop'))) openPop(); });
  var STATUS = { hedefte: ['Hedefte', 'pos'], 'yakın': ['Hedefe yakın', 'warn'], zararda: ['Zararda', 'neg'] };
  function targetChip(st) { var x = STATUS[st.status]; return h('span', { class: 'chip ' + x[1], 'data-target': st.status }, x[0]); }
  function empty(why, todo) { return h('div.empty', null, why + (todo ? ' ' + todo : '')); }
  function num(F, v, dec) { return h('span', null, F.num(v, dec)); }
  function tlCell(F, v, neg) { return h('span', { class: neg && v < -0.5 ? 'neg-text' : '' }, F.tl(v)); }
  root.UI = { head: head, kpis: kpis, section: section, skuCell: skuCell, bandChip: bandChip, statusChip: statusChip, tabs: tabs, pills: pills,
    limitedTable: limitedTable, table: table, pop: pop, targetChip: targetChip, STATUS: STATUS, download: download, empty: empty, num: num, tlCell: tlCell };
})(typeof self !== 'undefined' ? self : this);
