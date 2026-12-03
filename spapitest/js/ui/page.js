/* Shared page pieces for the module pages: page head, info popover, KPI grid, sections, SKU cell, band chip, tabs, CSV download, "show all". */
(function (root) {
  var h = root.DOM.h;
  /* Page head pattern (every module page, v5): h1 · date-range chip · round i · optional right node; below it ONE short line
     (o.line, else ROUTES[].line of the page) and the page's "Sonraki adım" (o.next, else ROUTES[].next; o.next === false = none).
     The old one-paragraph explanation (o.what) is no longer printed: it opens from the i next to the title (page rule + that text). */
  function pageHead(el, o) {
    o = o || {};
    var id = el.getAttribute ? el.getAttribute('data-page') : null, meta = id && root.MODULES ? root.MODULES.get(id) : null;
    var line = o.line || (meta && meta.line) || null, nx = o.next === false ? null : (o.next || (meta && meta.next) || null);
    var i = o.ruleId ? (o.what ? info(o.ruleId, { text: o.what }) : info(o.ruleId)) : null;
    el.appendChild(h('div.page-head.v5-head', null,
      h('div.row', null, h('h1', null, o.title), o.range ? h('span.range-chip', null, o.range) : null, i, h('span.spacer'), o.right || null),
      line ? h('p.v5-line', null, line) : null));
    if (nx && root.SIMPLE) {
      var href = nx.href ? root.MODULES.href(nx.href) : null;
      if (nx.href && !href) return;   // the target module is switched off: no hint rather than a dead link
      el.appendChild(root.SIMPLE.next({ text: nx.text, label: nx.label, href: href, onClick: nx.onClick, id: nx.id || 'page-next' }));
    }
  }
  /* Match-status chip for the pazaryeri pages: "Trendyol 109/120 · Hepsiburada 97/120 eşleşti" → Ayarlar → Bağlantılar; warn when anything is unmatched. */
  function matchChip(mp) {
    var L = root.MARKETPLACES.LABEL, any = false;
    var parts = (mp.platforms || []).map(function (p) {
      var m = mp.summary && mp.summary.matched ? mp.summary.matched[p] : null;
      if (m && m.matched < m.total) any = true;
      return L[p] + ' ' + (m ? m.matched + '/' + m.total : '—');
    });
    return h('a', { class: 'match-chip chip ' + (any ? 'warn' : 'pos'), href: '#/ayarlar?tab=baglantilar', title: 'Bağlantılar ve eşleştirme' }, parts.join(' · ') + ' eşleşti');
  }
  /* items: [{k, v, s, rule, tone:'pos'|'neg'|'warn', id, href}]; v5: a string s longer than KPI_SUB_MAX is shown as the value's title only */
  var KPI_SUB_MAX = 32, META_MAX = 26;
  function kpis(items) {
    return h('div.kpis', null, items.map(function (it) {
      var longS = typeof it.s === 'string' && it.s.length > KPI_SUB_MAX;   // v5: long sub-captions move to the value's tooltip
      var body = [h('div.card-cap.k', null, it.tone ? h('span', { class: 'dot ' + it.tone }) : null, it.k, it.rule ? info(it.rule) : null),
        h('div.num-card.v', { id: it.id || null, title: longS ? it.s : null }, it.v), it.s && !longS ? h('div.s', null, it.s) : null];
      return h('div.card.kpi-card', null, h('div.kpi', null, body));
    }));
  }
  function section(title, meta, right) {
    var sec = h('section.section');
    var longM = typeof meta === 'string' && meta.length > META_MAX;   // v5: long section captions move to the heading's tooltip
    sec.appendChild(h('div.section-head', null, h('h2', { title: longM ? meta : null }, title), meta && !longM ? h('span.meta', null, meta) : null, right ? h('span.right', null, right) : null));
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
  /* Round "i" info popover, built from the rule registry (RULES.rule(id)): plain sentence (opts.text or the rule's mechanism),
     where the number comes from (örnek veri · sources), the threshold when any, and a link to the full rule. One open at a time,
     Esc closes and refocuses the button, outside click closes. The box is appended to <body> with fixed coordinates taken from the
     button (so overflow containers such as .tbl-wrap / .card.scrolls cannot clip it), flips left near the right edge, follows the
     button on scroll/resize and closes when the button leaves the document or the route changes. DOM.qm delegates here. */
  var openPop = null;
  function info(ruleId, opts) {
    opts = opts || {};
    var rule = root.RULES && root.RULES.rule ? root.RULES.rule(ruleId) : null;
    var title = rule ? rule.title : 'Kural ' + ruleId;
    var wrap = h('span.pop-wrap'), box = null;
    var btn = h('button', { type: 'button', class: 'info-btn pop-btn', 'aria-label': 'Bilgi: ' + title, 'aria-expanded': 'false', 'aria-haspopup': 'dialog' }, 'i');
    function place() {
      if (!box) return;
      if (!document.body.contains(btn)) { hide(false); return; }
      var r = btn.getBoundingClientRect(), vw = root.innerWidth, w = Math.min(320, vw - 32), left = r.left - 8;
      if (r.right > vw - 300) left = r.right + 8 - w;
      left = Math.max(8, Math.min(left, vw - w - 8));
      box.setAttribute('style', 'top:' + Math.round(r.bottom + 6) + 'px;left:' + Math.round(left) + 'px;width:' + w + 'px');
    }
    function hide(refocus) {
      if (!box) return;
      box.remove(); box = null; btn.setAttribute('aria-expanded', 'false');
      root.removeEventListener('scroll', place, true); root.removeEventListener('resize', place);
      if (openPop === hide) openPop = null;
      if (refocus) btn.focus();
    }
    function show() {
      if (openPop) openPop();
      var kids = [], sentence = opts.text || (rule ? rule.chain.mekanizma : null), P = root.PARAMS;
      if (sentence) kids.push(h('div.pop-text', null, sentence));
      if (rule) {
        kids.push(h('div.pop-src', null, 'Nereden geliyor: örnek veri · ' + rule.sources.map(function (x) { return x.name; }).join(' · ')));
        var th = null; try { th = rule.threshold(P); } catch (e) { th = null; }
        if (th && th !== '—') kids.push(h('div.pop-src', null, 'Eşik: ' + th));
      }
      kids.push(h('div.pop-link', null, h('a', { href: '#/kurallar#' + ruleId }, 'Kuralın tamamı')));
      box = h('div.pop', { role: 'dialog', 'aria-label': title }, kids);
      box.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hide(true); } });
      document.body.appendChild(box); place(); btn.setAttribute('aria-expanded', 'true'); openPop = hide;
      var first = box.querySelector('a, button'); if (first) first.focus();   // portaled to body: move focus into the dialog so Tab reaches the link
      root.addEventListener('scroll', place, true); root.addEventListener('resize', place);
    }
    btn.addEventListener('click', function (e) { e.stopPropagation(); if (box) hide(false); else show(); });
    wrap.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box) { e.preventDefault(); e.stopPropagation(); hide(true); } });
    wrap.appendChild(btn);
    return wrap;
  }
  function pop(text, ruleId) { return info(ruleId, { text: text }); }
  document.addEventListener('click', function (e) { if (openPop && !(e.target.closest && e.target.closest('.pop'))) openPop(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openPop) openPop(true); });
  root.addEventListener('hashchange', function () { if (openPop) openPop(false); });
  /* v5 "no paragraphs on screens": every explanatory p.note and every long cause chain (.chain, > FOLD_CHARS) is folded behind a
     one-word disclosure ("Nasıl hesaplanır?" / "Neden?"). Nothing is deleted: the text, its i buttons and links stay inside the
     <details>. Runs after each render and on later redraws (filters, tabs) through a MutationObserver set up in app.js. Rehber is the
     long-text page by design and is left alone. */
  var FOLD_CHARS = 90;
  function foldNotes(container) {
    if (!container || (container.getAttribute && container.getAttribute('data-page') === 'rehber')) return;
    var els = container.querySelectorAll('p.note, .chain');
    for (var i = 0; i < els.length; i++) {
      var n = els[i];
      if (n.closest('details.fold, .pop, .drawer, [data-nofold]')) continue;
      var isNote = n.classList.contains('note');
      if (!isNote && (n.textContent || '').length <= FOLD_CHARS) continue;
      var d = h('details', { class: 'fold' + (isNote ? ' fold-note' : ' fold-chain') }, h('summary', null, isNote ? 'Nasıl hesaplanır?' : 'Neden?'));
      n.parentNode.insertBefore(d, n); d.appendChild(n);
    }
  }
  /* one short fix line for table cells: drop the trailing "(…)" reason and compress the price-or-cost sentence; the full text stays in title */
  function shortFix(t) {
    return String(t || '').replace(/\s*\([^)]*\)\s*$/, '')
      .replace(/^Hedef için fiyat (\S+) olmalı ya da maliyet (\S+?)’\S* düşmeli$/, 'Fiyat $1 ya da maliyet $2')
      .replace(/^(.{20,}?), .{40,}$/, '$1');   // > ~70 chars: keep the first clause
  }
  var STATUS = { hedefte: ['Hedefte', 'pos'], 'yakın': ['Hedefe yakın', 'warn'], zararda: ['Zararda', 'neg'] };
  function targetChip(st) { var x = STATUS[st.status]; return h('span', { class: 'chip ' + x[1], 'data-target': st.status }, x[0]); }
  function empty(why, todo) { return h('div.empty', null, why + (todo ? ' ' + todo : '')); }
  function num(F, v, dec) { return h('span', null, F.num(v, dec)); }
  function tlCell(F, v, neg) { return h('span', { class: neg && v < -0.5 ? 'neg-text' : '' }, F.tl(v)); }
  root.UI = { pageHead: pageHead, foldNotes: foldNotes, shortFix: shortFix, matchChip: matchChip, info: info, kpis: kpis, section: section, skuCell: skuCell, bandChip: bandChip, statusChip: statusChip, tabs: tabs, pills: pills,
    limitedTable: limitedTable, table: table, pop: pop, targetChip: targetChip, STATUS: STATUS, download: download, empty: empty, num: num, tlCell: tlCell };
})(typeof self !== 'undefined' ? self : this);
