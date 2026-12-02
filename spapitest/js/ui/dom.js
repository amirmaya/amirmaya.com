/* Tiny DOM helpers. Text is always set via textContent (no HTML injection). */
(function (root) {
  function h(tag, attrs) {
    var parts = tag.split('.'), el = document.createElement(parts[0] || 'div');
    if (parts.length > 1) el.className = parts.slice(1).join(' ');
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = (el.className ? el.className + ' ' : '') + v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (k === 'style') el.setAttribute('style', v);
      else if (k in el && k !== 'list') { try { el[k] = v; } catch (e) { el.setAttribute(k, v); } }
      else el.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) append(el, arguments[i]);
    return el;
  }
  function append(el, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { append(el, x); }); return; }
    el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
  /* round "i" info button for a rule id; UI (page.js) loads after DOM but before any page renders, so resolve at call time */
  function qm(ruleId) { return root.UI.info(ruleId); }
  function delta(value, text, invert) {
    var cls = 'delta';
    if (value > 0.0000001) cls += invert ? ' neg' : ' pos';
    else if (value < -0.0000001) cls += invert ? ' pos' : ' neg';
    return h('span', { class: cls }, text);
  }
  function chain(parts) {
    var out = h('div.chain');
    parts.forEach(function (p, i) { if (i) out.appendChild(h('span.sep', { 'aria-hidden': 'true' }, '→')); out.appendChild(document.createTextNode(p)); });
    return out;
  }
  /* Sort all rows by the active column first, then cut to limit (null/0 = all), so a truncated table shows the top rows. */
  function visibleRows(cols, rows, key, dir, limit) {
    var data = rows.slice();
    var col = cols.filter(function (c) { return c.key === key; })[0];
    if (col && col.sort) data.sort(function (a, b) { var x = col.sort(a), y = col.sort(b); return (x > y ? 1 : x < y ? -1 : 0) * dir; });
    return limit > 0 ? data.slice(0, limit) : data;
  }
  /* cols: [{key, label, right, sort:fn(row)->value, cell:fn(row)->node|string}]; opts.limit shows only the first n rows after sorting */
  function table(cols, rows, opts) {
    opts = opts || {};
    var state = { key: opts.sortKey || null, dir: opts.sortDir || -1, limit: opts.limit || null };
    var tbl = h('table.tbl'), thead = h('thead'), tbody = h('tbody');
    tbl.appendChild(thead); tbl.appendChild(tbody);
    function renderHead() {
      clear(thead);
      var tr = h('tr');
      cols.forEach(function (c) {
        var label = c.label + (state.key === c.key ? (state.dir < 0 ? ' ↓' : ' ↑') : '');
        var th = h('th', { class: c.right ? 'r' : '' }, c.sort ? h('button', { type: 'button', onclick: function () {
          if (state.key === c.key) state.dir = -state.dir; else { state.key = c.key; state.dir = -1; }
          renderHead(); renderBody();
        } }, label) : c.label);
        tr.appendChild(th);
      });
      thead.appendChild(tr);
    }
    function renderBody() {
      clear(tbody);
      var data = visibleRows(cols, rows, state.key, state.dir, state.limit);
      data.forEach(function (r) {
        var tr = h('tr', { class: r._class || '' });
        cols.forEach(function (c) { tr.appendChild(h('td', { class: c.right ? 'r' : '' }, c.cell(r))); });
        tbody.appendChild(tr);
      });
      if (opts.footer) tbody.appendChild(opts.footer());
    }
    renderHead(); renderBody();
    tbl.setLimit = function (n) { state.limit = n || null; renderBody(); };
    return tbl;
  }
  root.DOM = { h: h, append: append, clear: clear, qm: qm, delta: delta, chain: chain, table: table, visibleRows: visibleRows };
})(typeof self !== 'undefined' ? self : this);
