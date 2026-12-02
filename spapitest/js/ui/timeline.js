/* Timeline charts (Metrik etkisi + Özet hero): stacked line / bar panels over one shared day axis with event markers,
   a synchronized hover tooltip (absolute values, previous-period value on the same offset), keyboard-focusable
   (Tab → ← → Home End move the cursor), a table view alternative, and a scatter for correlation cells.
   Custom SVG only, token colours via CSS classes (.tl-chart …); no charting library. */
(function (root) {
  var h = root.DOM.h, NS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs) { var el = document.createElementNS(NS, tag); Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); }); return el; }
  function fin(x) { return typeof x === 'number' && isFinite(x); }
  function shortDay(iso) { var p = iso.split('-'); return +p[2] + ' ' + ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'][+p[1] - 1]; }
  /* opts: { days, series: [{ id, label, values, prev, fmt, kind: 'line'|'bar', tone }], events: [{ i, kind, kindLabel, label, skus }],
            width, panelH, prevLabel, hero: bool (single tall panel, no panel caption), ariaLabel } */
  function chart(opts) {
    var days = opts.days, n = days.length, series = opts.series, events = opts.events || [];
    var W = opts.width || 1040, padL = opts.hero ? 8 : 64, padR = 16, panelH = opts.panelH || (opts.hero ? 220 : 120), gapP = 14, axisH = 44;
    var H = series.length * (panelH + gapP) + axisH, plotW = W - padL - padR;
    var wrap = h('div.tl-chart' + (opts.hero ? '.hero' : ''), { tabindex: '0', role: 'img', 'aria-label': opts.ariaLabel || ('Zaman çizelgesi: ' + series.map(function (s) { return s.label; }).join(', ') + '; ok tuşlarıyla günler arasında gez') });
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'tl-svg', 'aria-hidden': 'true' });
    wrap.appendChild(svg);
    function xAt(i) { return n > 1 ? padL + i * plotW / (n - 1) : padL + plotW / 2; }
    var cursors = [];
    series.forEach(function (s, pi) {
      var top = pi * (panelH + gapP), vals = s.values, prev = s.prev || [];
      var all = vals.concat(prev).filter(fin), lo = Math.min.apply(null, all.concat([0])), hi = Math.max.apply(null, all.concat([1e-9]));
      if (s.kind !== 'bar' && all.length) { var mn = Math.min.apply(null, all); lo = mn > 0 ? Math.max(0, mn - (hi - mn) * 0.35) : mn; }
      if (hi === lo) hi = lo + 1;
      function yAt(v) { return top + 12 + (hi - v) / (hi - lo) * (panelH - 24); }
      var g = svgEl('g', { class: 'tl-panel', 'data-metric': s.id });
      // baseline + 2 gridlines
      [0, 0.5, 1].forEach(function (t) { var y = top + 12 + t * (panelH - 24); g.appendChild(svgEl('line', { x1: padL, x2: W - padR, y1: y, y2: y, class: t === 1 ? 'tl-base' : 'tl-grid' })); });
      if (!opts.hero) {
        var cap = svgEl('text', { x: padL, y: top + 8, class: 'tl-cap' }); cap.textContent = s.label; g.appendChild(cap);
        var hiT = svgEl('text', { x: padL - 8, y: top + 16, class: 'tl-tick', 'text-anchor': 'end' }); hiT.textContent = s.fmt(hi); g.appendChild(hiT);
        var loT = svgEl('text', { x: padL - 8, y: top + panelH - 10, class: 'tl-tick', 'text-anchor': 'end' }); loT.textContent = s.fmt(lo); g.appendChild(loT);
      }
      if (s.kind === 'bar') {
        var bw = Math.max(2, plotW / n * 0.62);
        vals.forEach(function (v, i) { if (!fin(v)) return; var y = yAt(v), y0 = yAt(Math.max(lo, 0)); g.appendChild(svgEl('rect', { x: xAt(i) - bw / 2, y: Math.min(y, y0), width: bw, height: Math.max(1, Math.abs(y0 - y)), class: 'tl-bar' })); });
      } else {
        if (prev.length) {
          var pp = prev.map(function (v, i) { return fin(v) ? xAt(i).toFixed(1) + ',' + yAt(v).toFixed(1) : null; }).filter(Boolean);
          g.appendChild(svgEl('polyline', { points: pp.join(' '), class: 'tl-prev' }));
        }
        var pts = vals.map(function (v, i) { return fin(v) ? [xAt(i), yAt(v)] : null; });
        if (opts.hero) {   // soft area under the hero line
          var area = pts.filter(Boolean).map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); });
          if (area.length) g.appendChild(svgEl('polygon', { points: xAt(0).toFixed(1) + ',' + yAt(lo).toFixed(1) + ' ' + area.join(' ') + ' ' + xAt(n - 1).toFixed(1) + ',' + yAt(lo).toFixed(1), class: 'tl-area' }));
        }
        g.appendChild(svgEl('polyline', { points: pts.filter(Boolean).map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '), class: 'tl-line' + (s.tone ? ' ' + s.tone : '') }));
      }
      var dot = svgEl('circle', { r: opts.hero ? 5 : 4, class: 'tl-dot', opacity: 0 });
      g.appendChild(dot);
      cursors.push({ s: s, dot: dot, yAt: yAt, top: top });
      svg.appendChild(g);
    });
    // shared axis: month boundaries + first / last day, event markers
    var axisY = series.length * (panelH + gapP) + 4;
    var ax = svgEl('g', { class: 'tl-axis' });
    days.forEach(function (d, i) {
      var first = i === 0 || d.slice(8) === '01' || (n <= 14) || (n <= 35 && i % 7 === 0), last = i === n - 1;
      if (first || last) { var t = svgEl('text', { x: xAt(i), y: axisY + 14, class: 'tl-tick', 'text-anchor': i === 0 ? 'start' : (last ? 'end' : 'middle') }); t.textContent = shortDay(d); ax.appendChild(t); }
    });
    var evByI = {};
    events.forEach(function (e) { (evByI[e.i] = evByI[e.i] || []).push(e); });
    Object.keys(evByI).forEach(function (k) {
      var i = +k, x = xAt(i), es = evByI[k];
      ax.appendChild(svgEl('line', { x1: x, x2: x, y1: 0, y2: axisY - 2, class: 'tl-evline' }));
      var m = svgEl('rect', { x: x - 5, y: axisY + 22, width: 10, height: 10, transform: 'rotate(45 ' + x + ' ' + (axisY + 27) + ')', class: 'tl-event ' + es[0].kind });
      var tt = svgEl('title'); tt.textContent = es.map(function (e) { return e.date + ' · ' + e.label; }).join('\n'); m.appendChild(tt);
      ax.appendChild(m);
    });
    svg.appendChild(ax);
    var vline = svgEl('line', { y1: 0, y2: axisY, class: 'tl-cursor', opacity: 0 }); svg.appendChild(vline);
    // tooltip (HTML, inside the wrapper so it can hold several lines)
    var tip = h('div.tl-tip', { role: 'status', 'aria-live': 'polite', hidden: true });
    wrap.appendChild(tip);
    var cur = -1;
    function setIndex(i, fromKey) {
      if (i < 0 || i >= n) return;
      cur = i;
      var x = xAt(i);
      vline.setAttribute('x1', x); vline.setAttribute('x2', x); vline.setAttribute('opacity', 1);
      var rows = [h('div.tl-tip-d', null, days[i] + (opts.prevDays && opts.prevDays[i] ? ' · önceki ' + opts.prevDays[i] : ''))];
      cursors.forEach(function (c) {
        var v = c.s.values[i], p = c.s.prev ? c.s.prev[i] : null;
        if (fin(v)) { c.dot.setAttribute('cx', x); c.dot.setAttribute('cy', c.yAt(v)); c.dot.setAttribute('opacity', 1); } else c.dot.setAttribute('opacity', 0);
        rows.push(h('div.tl-tip-r', null, h('span.k', null, c.s.label), h('b', null, fin(v) ? c.s.fmt(v) : '—'), c.s.prev ? h('span.p', null, fin(p) ? c.s.fmt(p) : '—') : null));
      });
      (evByI[i] || []).forEach(function (e) { rows.push(h('div.tl-tip-e', null, h('span.chip.small', null, e.kindLabel), ' ', e.label, h('span.faint', null, ' · ' + e.skus.length + ' SKU'))); });
      root.DOM.clear(tip); rows.forEach(function (r) { tip.appendChild(r); });
      tip.removeAttribute('hidden');
      var left = x / W * 100; tip.style.left = Math.min(Math.max(left, 0), 100) + '%'; tip.classList.toggle('flip', left > 62);
      if (opts.onIndex) opts.onIndex(i, fromKey);
    }
    function clear() { cur = -1; vline.setAttribute('opacity', 0); cursors.forEach(function (c) { c.dot.setAttribute('opacity', 0); }); tip.setAttribute('hidden', ''); }
    wrap.addEventListener('mousemove', function (e) {
      var r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, i = Math.round((x - padL) / plotW * (n - 1));
      setIndex(Math.max(0, Math.min(n - 1, i)));
    });
    wrap.addEventListener('mouseleave', function () { if (document.activeElement !== wrap) clear(); });
    wrap.addEventListener('focus', function () { if (cur < 0) setIndex(n - 1, true); });
    wrap.addEventListener('blur', clear);
    wrap.addEventListener('keydown', function (e) {
      var k = e.key, i = cur < 0 ? n - 1 : cur;
      if (k === 'ArrowLeft') i--; else if (k === 'ArrowRight') i++; else if (k === 'Home') i = 0; else if (k === 'End') i = n - 1; else return;
      e.preventDefault(); setIndex(Math.max(0, Math.min(n - 1, i)), true);
    });
    wrap.setIndex = setIndex;
    return wrap;
  }
  /* table view alternative: one row per day, one column per series (+ previous-period value) */
  function table(days, series, prevDays) {
    var head = h('tr', null, h('th', null, 'Gün'), series.map(function (s) { return [h('th.r', null, s.label), s.prev ? h('th.r', null, s.label + ' · önceki') : null]; }));
    var rows = days.map(function (d, i) {
      return h('tr', null, h('td', null, d + (prevDays && prevDays[i] ? h('div.faint.small', null, 'önceki ' + prevDays[i]) : null)), series.map(function (s) {
        return [h('td.r', null, fin(s.values[i]) ? s.fmt(s.values[i]) : '—'), s.prev ? h('td.r.faint', null, fin(s.prev[i]) ? s.fmt(s.prev[i]) : '—') : null];
      }));
    });
    return h('div.tbl-wrap', null, h('table.tbl.tl-table', null, h('thead', null, head), h('tbody', null, rows)));
  }
  /* scatter of two daily-change series: points + zero axes + r text */
  function scatter(points, o) {
    var W = o.width || 420, H = o.height || 260, pad = 36, wrap = h('div.tl-scatter');
    var xs = points.map(function (p) { return p.x; }), ys = points.map(function (p) { return p.y; });
    var xa = Math.max.apply(null, xs.map(Math.abs).concat([1e-9])), ya = Math.max.apply(null, ys.map(Math.abs).concat([1e-9]));
    function X(v) { return pad + (v + xa) / (2 * xa) * (W - 2 * pad); } function Y(v) { return H - pad - (v + ya) / (2 * ya) * (H - 2 * pad); }
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'tl-svg', role: 'img', 'aria-label': o.xLabel + ' ile ' + o.yLabel + ' günlük değişimleri, ' + points.length + ' gün' });
    svg.appendChild(svgEl('line', { x1: pad, x2: W - pad, y1: Y(0), y2: Y(0), class: 'tl-base' }));
    svg.appendChild(svgEl('line', { x1: X(0), x2: X(0), y1: pad, y2: H - pad, class: 'tl-base' }));
    points.forEach(function (p) { var c = svgEl('circle', { cx: X(p.x), cy: Y(p.y), r: 4, class: 'tl-pt', tabindex: '0' }); var t = svgEl('title'); t.textContent = p.day + ': ' + o.xLabel + ' ' + o.fmtX(p.x) + ', ' + o.yLabel + ' ' + o.fmtY(p.y); c.appendChild(t); svg.appendChild(c); });
    var tx = svgEl('text', { x: W - pad, y: H - 8, class: 'tl-tick', 'text-anchor': 'end' }); tx.textContent = 'Δ ' + o.xLabel + ' →'; svg.appendChild(tx);
    var ty = svgEl('text', { x: pad, y: 14, class: 'tl-tick' }); ty.textContent = '↑ Δ ' + o.yLabel; svg.appendChild(ty);
    wrap.appendChild(svg);
    return wrap;
  }
  root.TIMELINE = { chart: chart, table: table, scatter: scatter, shortDay: shortDay };
})(typeof self !== 'undefined' ? self : this);
