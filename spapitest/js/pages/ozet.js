/* Özet (v5, simplified) — at most five blocks: Sonraki adım (or the Kurulum bar while setup is incomplete) → hero (Net kâr + three
   rings) → marketplace comparison strip (only when Trendyol / Hepsiburada are picked) + "Bugün ne yapmalıyım?" top 3 → module tiles.
   The v4 blocks that left Özet (GMS timeline → #/metrik; "Nerede para kaybediyorum?" and Ciro zinciri) stay available as
   PAGES.ozet.leaksCard / funnelCard so other pages can render them. Module tiles come from OZET_CARDS; the strip from MARKETPLACES.strip. */
(function (root) {
  var h = root.DOM.h, qm = root.DOM.qm, delta = root.DOM.delta, C = root.CHART, SP = root.SIMPLE;
  function ringItem(progress, tone, center, label, ruleId, sub) {
    return h('div.ring-item', null, C.ring(progress, { size: 84, stroke: 8, color: tone, center: center }),
      h('div.ring-txt', null, h('div.ring-cap', null, label, qm(ruleId)), sub ? h('div.ring-sub', null, sub) : null));
  }
  function appliedControl(ctx, a) {
    var S = root.ACTION_STORE, box = h('span', { class: 'applied-ctl', 'data-applied': a.id });
    function draw() {
      root.DOM.clear(box);
      if (S.has(a.id)) box.append(h('a.applied', { href: '#/aksiyonlar', title: 'Aksiyon geçmişinde gör' }, '✓ Uygulandı'));
      else box.append(h('button.btn.link.small', { type: 'button', title: 'Uygulandı olarak işaretle', onclick: function () { S.mark(ctx, a); draw(); } }, 'Yaptım'));
    }
    draw();
    return box;
  }
  /* #setup-bar: the Sonraki adım of an incomplete setup — "Kurulum X/6" + meter + one link per missing step + Devam et */
  function setupBar(ctx) {
    var S = root.SETUP, state = ctx.setup(), prog = S.progress(state), bar = h('div', { id: 'setup-bar' });
    if (prog.done >= prog.total) return bar;
    var first = prog.missing[0];
    bar.appendChild(h('div.next-step.setup-next', { 'data-next': '1' }, h('span.next-tag', null, 'Sonraki adım'),
      h('span', { id: 'setup-bar-text' }, 'Kurulum ' + prog.done + '/' + prog.total), C.meter(prog.pct),
      h('span.setup-missing', null, prog.missing.map(function (id, i) {
        return [i ? ' · ' : null, h('a', { href: '#/kurulum?step=' + id, 'data-missing': id }, S.step(id).label)];
      })), h('span.spacer'), h('a.btn.primary', { href: '#/kurulum?step=' + first, id: 'setup-continue' }, 'Devam et')));
    return bar;
  }
  /* v4 blocks kept for reuse on other pages (not rendered on Özet any more) */
  function leaksCard(ctx) {
    var F = ctx.F, E = ctx.E, leaks = E.leaks(ctx.model), total = leaks.reduce(function (t, b) { return t + b.tl; }, 0), maxL = leaks.length ? leaks[0].tl : 1;
    return h('div.card.q-card', { 'data-q': '2' },
      h('div.card-cap', null, 'Nerede para kaybediyorum?', qm('LEAK-01'), h('span.right', null, F.tl(total) + ' / ay')),
      h('div.leaks', null, leaks.map(function (b, i) {
        return h('div.leak', { 'data-leak': b.id }, h('div.rank', null, String(i + 1)),
          h('div', null, h('div.t', null, b.label), C.meter(b.tl / maxL)),
          h('div.v', null, F.tl(b.tl), h('small', null, '/ ay', root.MODULES.href(b.page) ? [' · ', h('a', { href: b.page, 'data-leak-link': b.id }, 'aç')] : null)));
      })));
  }
  function funnelCard(ctx) {
    var F = ctx.F, fu = ctx.E.funnel(ctx.model);
    return h('div.card', { id: 'funnel-card' }, h('div.card-cap', null, 'Ciro zinciri', qm('FUN-01')), h('div.funnel', null, fu.steps.map(function (st, i) {
      var v = st.key === 'conversion' ? F.pct(st.value, 2) : (st.key === 'gms' ? F.tlShort(st.value) : F.num(st.value));
      return h('div.funnel-step', null, i ? h('span.arrow', { 'aria-hidden': 'true' }, '›') : null, h('div.k', null, st.label), h('div.v', null, v),
        h('div', null, st.pp ? delta(st.delta, F.ppSigned(st.delta)) : delta(st.delta, F.pctSigned(st.delta))));
    })));
  }
  function render(el, ctx) {
    var F = ctx.F, E = ctx.E, P = ctx.P, model = ctx.model;
    var cur = E.pnl(model, P.MONTH), prev = E.pnl(model, P.PREV_MONTH), T = cur.totals, T0 = prev.totals;
    var pName = F.monthOnly(P.PREV_MONTH), target = model.inputs.targetMargin;
    var acts = E.topActions(model).slice(0, 3);
    SP.head(el, { title: 'Özet', line: F.monthName(P.MONTH) + ' · ' + pName + '’e göre' });
    // ---------- 1. Sonraki adım (setup first, then own costs, then the top action)
    var bar = setupBar(ctx); el.appendChild(bar);
    if (!bar.firstChild) {
      var defaults = model.list.filter(function (s) { return s.cogsSource === 'varsayılan'; }).length, first = acts[0];
      if (defaults > 0) el.appendChild(SP.next({ text: 'Ürün maliyetini gir, kâr kesinleşsin.', label: 'Maliyetlerim', id: 'cogs-hint', onClick: function () { ctx.openInputs(); } }));
      else if (first) el.appendChild(SP.next({ text: first.title, label: 'Aç', href: root.MODULES.href(first.page) || first.link }));
    }
    // ---------- 2. hero: Net kâr + three rings
    var nm = T.netMargin, nmTone = nm >= target - 1e-9 ? 'pos' : (nm >= target - 0.05 ? 'warn' : 'neg');
    var bb = E.buyBoxModule(model).weighted, bbTone = bb >= P.BB_LOST_THRESHOLD ? 'pos' : (bb >= 0.6 ? 'warn' : 'neg');
    var tr = E.targetRows(model), onT = tr.filter(function (r) { return r.target.status === 'hedefte'; }).length;
    var share = tr.length ? onT / tr.length : 0, shTone = share >= 2 / 3 ? 'pos' : (share >= 1 / 3 ? 'warn' : 'neg');
    var dNet = T.net - T0.net;
    var hero = h('div.card.g-full', { id: 'ozet-hero' }, h('div.hero-simple', null,
      h('div.hero-side', null,
        h('div.card-cap', null, 'Net kâr · ' + F.monthOnly(P.MONTH), qm('PNL-13')),
        h('div', { id: 'net-profit' }, C.numeral(F.tl(T.net), '', 44)),
        h('div.hero-meta', null, delta(dNet, F.tlSigned(dNet)), h('span.faint', null, pName + '’e göre')),
        h('a.small', { href: '#/pnl', id: 'hero-pnl' }, 'Kâr-zarar detayı ›')),
      h('div.rings', null,
        ringItem(target > 0 ? Math.min(1, nm / target) : null, nmTone, F.pct(nm), 'Net marj', 'PNL-13', 'hedef ' + F.pct(target, 0)),
        ringItem(bb, bbTone, F.pct(bb), 'Buy box', 'BB-01', null),
        ringItem(share, shTone, onT + '/' + tr.length, 'Hedefte', 'MRJ-04', null))));
    // ---------- 3. marketplace comparison strip (TY / HB picked and the comparison module on)
    var mp = root.MODULES.isEnabled('pazarfiyat') && ctx.platforms().length ? ctx.mp() : null;
    var strip = mp && mp.platforms.length ? SP.strip(ctx, root.MARKETPLACES.strip(mp)) : null;
    if (strip) strip.classList.add('g-half');
    // ---------- 4. Bugün ne yapmalıyım? top 3
    var list = h('div.todo');
    acts.forEach(function (a, i) {
      var href = root.MODULES.href(a.page);
      list.appendChild(h('div.todo-row', { 'data-rule': a.rule },
        h('span.todo-n', null, String(i + 1)),
        h('div.todo-main', null, h('div.todo-t', { title: a.title }, a.title), h('div.todo-sub', null, h('span.pos-text', null, F.tlSigned(a.profitTL) + ' / ay'), qm(a.rule), appliedControl(ctx, a))),
        href ? h('a.btn', { href: href, 'data-action-link': a.id }, 'Aç') : null));
    });
    if (!acts.length) list.appendChild(SP.emptyCta('Bugün acil iş yok.', 'Aksiyon geçmişi', '#/aksiyonlar'));
    var q3 = h('div.card.q-card' + (strip ? '.g-half' : '.g-full'), { 'data-q': '3' },
      h('div.card-cap', null, 'Bugün ne yapmalıyım?', qm('AKS-00'), h('span.right', null, h('a', { href: '#/aksiyonlar' }, 'tümü'))), list);
    el.appendChild(h('div.grid-12.ozet-grid', null, hero, strip, q3));
    // ---------- 5. module tiles (label + one number); pazaryeri modules are covered by the strip
    var enabled = root.MODULES.enabled().filter(function (r) { return !r.hidden && !r.foot; }).map(function (r) { return { id: r.id, label: r.label }; });
    var cards = root.OZET_CARDS.build(model, mp, enabled, ctx.setup(), P).filter(function (c) { return !(strip && c.id && c.id.slice(0, 5) === 'pazar'); });
    var tiles = h('div.mod-tiles', { id: 'ozet-modules' });
    cards.forEach(function (c) {
      var attrs = { href: c.href, class: 'mod-card' + (c.kind === 'skipped' ? ' skipped' : ''), title: c.action || '' };
      if (c.kind === 'skipped') attrs['data-step'] = c.step; else attrs['data-module'] = c.id;
      tiles.appendChild(h('a', attrs, h('div.card-cap', null, c.tone ? h('span', { class: 'dot ' + c.tone }) : null, c.label),
        h('div.mod-val', null, C.numeral(c.value, c.unit, 28))));
    });
    el.appendChild(h('section.section.mod-section', null, h('div.section-head', null, h('h2', null, 'Modüller'), h('span.right', null, h('button.btn.link', { type: 'button', onclick: function () { root.ONBOARDING.panel(ctx, ctx.rerender); } }, 'Aç / kapat'))), tiles));
    if (root.TOUR && root.SETUP.isReturning(ctx.setup())) root.TOUR.maybeStart(ctx);
  }
  root.PAGES = root.PAGES || {};
  root.PAGES.ozet = { render: render, leaksCard: leaksCard, funnelCard: funnelCard };
})(typeof self !== 'undefined' ? self : this);
