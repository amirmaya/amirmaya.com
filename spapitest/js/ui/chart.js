/* SVG-free, CSS-positioned charts: waterfall rows, meters, slider markers. */
(function (root) {
  var h = root.DOM.h;
  /* rows: [{label, value, kind:'base'|'minus'|'add'|'total', ruleId, tag}] ; scale = base value */
  function waterfall(rows, scale, fmt, pctFmt) {
    var wrap = h('div.wf'), run = 0;
    rows.forEach(function (r) {
      var left, width, cls = 'bar';
      var v = Math.abs(r.value) / scale * 100;
      if (r.kind === 'base') { left = 0; width = v; run = r.value; cls += ' base'; }
      else if (r.kind === 'total') { left = r.value >= 0 ? 0 : 0; width = v; cls += ' total'; }
      else if (r.value < 0) { run += r.value; left = run / scale * 100; width = v; }
      else { left = run / scale * 100; width = v; run += r.value; cls += ' add'; }
      left = Math.max(0, Math.min(100, left)); width = Math.max(0.2, Math.min(100 - left, width));
      var row = h('div', { class: 'wf-row' + (r.kind === 'total' ? ' total' : '') },
        h('div.l', null, r.label, r.tag || null, r.ruleId ? root.DOM.qm(r.ruleId) : null),
        h('div.track', null, h('div', { class: cls, style: 'left:' + left.toFixed(2) + '%;width:' + width.toFixed(2) + '%' })),
        h('div.v', null, fmt(r.value)),
        h('div.p', null, r.kind === 'base' || r.kind === 'total' ? '' : pctFmt(r.value / scale)));
      wrap.appendChild(row);
    });
    return wrap;
  }
  function meter(share) { return h('div.meter', null, h('span', { style: 'width:' + Math.max(2, Math.min(100, share * 100)).toFixed(1) + '%' })); }
  /* markers: [{value, label, kind:'accent'|'grey'|'dashed', valueText}] → returns {ticks, marks} elements to place in .slider */
  function sliderMarkers(min, max, markers) {
    var ticks = h('div.ticks'), marks = h('div.marks');
    var placed = markers.filter(function (m) { return m.value !== null && isFinite(m.value) && m.value >= min && m.value <= max; })
      .map(function (m) { return Object.assign({ pos: (m.value - min) / (max - min) }, m); })
      .sort(function (a, b) { return a.pos - b.pos; });
    var rowsLast = [], height = 0;
    placed.forEach(function (m) {
      var row = 0;
      while (rowsLast[row] !== undefined && m.pos - rowsLast[row] < 0.2) row++;
      rowsLast[row] = m.pos;
      height = Math.max(height, row + 1);
      var cls = 'tick' + (m.kind === 'accent' ? ' accent' : m.kind === 'dashed' ? ' dashed' : '');
      ticks.appendChild(h('div', { class: cls, style: 'left:calc(9px + (100% - 18px) * ' + m.pos.toFixed(4) + ')', title: m.label }));
      var edge = m.pos < 0.08 ? ' edge-l' : (m.pos > 0.92 ? ' edge-r' : '');
      marks.appendChild(h('div', { class: 'mark' + (m.kind === 'accent' ? ' accent' : '') + edge,
        style: 'left:calc(9px + (100% - 18px) * ' + m.pos.toFixed(4) + ');top:' + (row * 32) + 'px', 'data-marker': m.id || '' },
        m.label, h('b', null, m.valueText)));
    });
    marks.style.height = (height * 32) + 'px';
    var hidden = markers.filter(function (m) { return placed.indexOf(m) < 0 && !placed.some(function (p) { return p.id === m.id; }); });
    return { ticks: ticks, marks: marks, outside: hidden };
  }
  /* inline SVG sparkline; refLine = optional horizontal reference value (e.g. break-even) */
  function spark(values, refLine, w, hgt) {
    w = w || 160; hgt = hgt || 40;
    var NS = 'http://www.w3.org/2000/svg', all = values.concat(refLine !== null && refLine !== undefined ? [refLine] : []);
    var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), pad = 4;
    function y(v) { return hi === lo ? hgt / 2 : pad + (hi - v) / (hi - lo) * (hgt - 2 * pad); }
    function x(i) { return values.length < 2 ? w / 2 : pad + i * (w - 2 * pad) / (values.length - 1); }
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'spark'); svg.setAttribute('width', w); svg.setAttribute('height', hgt); svg.setAttribute('viewBox', '0 0 ' + w + ' ' + hgt);
    if (refLine !== null && refLine !== undefined) {
      var ln = document.createElementNS(NS, 'line');
      ln.setAttribute('x1', 0); ln.setAttribute('x2', w); ln.setAttribute('y1', y(refLine)); ln.setAttribute('y2', y(refLine)); svg.appendChild(ln);
    }
    var pl = document.createElementNS(NS, 'polyline');
    pl.setAttribute('points', values.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); }).join(' '));
    svg.appendChild(pl);
    values.forEach(function (v, i) { var c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', x(i)); c.setAttribute('cy', y(v)); c.setAttribute('r', 2); svg.appendChild(c); });
    return svg;
  }
  /* rows: [{label, value, text}] horizontal bars scaled to the max */
  function bars(rows, accent) {
    var max = Math.max.apply(null, rows.map(function (r) { return Math.abs(r.value); }).concat([1e-9]));
    return h('div.bars', null, rows.map(function (r) {
      return h('div.barrow', null, h('div.l', { title: r.label }, r.label),
        h('div', { class: 'meter' + (accent ? ' accent' : '') }, h('span', { style: 'width:' + Math.max(1, Math.abs(r.value) / max * 100).toFixed(1) + '%' })),
        h('div.v', null, r.text));
    }));
  }
  root.CHART = { waterfall: waterfall, meter: meter, sliderMarkers: sliderMarkers, spark: spark, bars: bars };
})(typeof self !== 'undefined' ? self : this);
