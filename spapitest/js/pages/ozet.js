/* Özet — setup bar → hero (Net kâr numeral + period switch + GMS timeline with event markers + three score rings) →
   "Nerede para kaybediyorum?" / "Bugün ne yapmalıyım?" → module rows → Ciro zinciri. Waterfall and settlement live on #/pnl.
   Module rows come from the pure OZET_CARDS builder (js/core/ozetcards.js); the timeline from METRICS (js/core/metrics.js). */
(function (root) {
  var h = root.DOM.h, qm = root.DOM.qm, delta = root.DOM.delta, C = root.CHART, MT = root.METRICS, TL = root.TIMELINE;
  var heroN = 30;   // hero timeline window (7/14/30/90), page-local
  function ringItem(progress, tone, center, label, ruleId, sub) {
    return h('div.ring-item', null, C.ring(progress, { size: 92, stroke: 9, color: tone, center: center }),
      h('div.ring-txt', null, h('div.ring-cap', null, label, qm(ruleId)), sub ? h('div.ring-sub', null, sub) : null));
  }
  function appliedControl(ctx, a) {
    var S = root.ACTION_STORE, box = h('span', { class: 'applied-ctl', 'data-applied': a.id });
    function draw() {
      root.DOM.clear(box);
      if (S.has(a.id)) box.append(h('span.applied', null, 'Uygulandı · ', h('a', { href: '#/aksiyonlar' }, 'geçmişte gör')));
      else box.append(h('button.btn.link', { type: 'button', onclick: function () { S.mark(ctx, a); draw(); } }, 'Uygulandı olarak işaretle'));
    }
    draw();
    return box;
  }
  /* #setup-bar: "Kurulum X/6 tamam" + meter + a link per missing step; empty (CSS-hidden) once every step is done */
  function setupBar(ctx) {
    var S = root.SETUP, state = ctx.setup(), prog = S.progress(state), bar = h('div', { id: 'setup-bar' });
    if (prog.done >= prog.total) return bar;
    bar.appendChild(h('div.info.setup-info', null, h('span.dot.warn'),
      h('span', { id: 'setup-bar-text' }, 'Kurulum ' + prog.done + '/' + prog.total + ' tamam'), C.meter(prog.pct),
      h('span.setup-missing', null, 'Eksik: ', prog.missing.map(function (id, i) {
        return [i ? ' · ' : null, h('a', { href: '#/kurulum?step=' + id, 'data-missing': id }, S.step(id).label)];
      })), h('span.spacer'), h('a', { href: '#/kurulum' }, 'Kurulumu değiştir')));
    return bar;
  }
  function render(el, ctx) {
    var F = ctx.F, E = ctx.E, P = ctx.P, model = ctx.model;
    var cur = E.pnl(model, P.MONTH), prev = E.pnl(model, P.PREV_MONTH), T = cur.totals, T0 = prev.totals;
    var pName = F.monthOnly(P.PREV_MONTH), target = model.inputs.targetMargin;
    var leaks = E.leaks(model), total = leaks.reduce(function (t, b) { return t + b.tl; }, 0), maxL = leaks.length ? leaks[0].tl : 1;
    var acts = E.topActions(model), alerts = E.healthAlerts(model);

    el.appendChild(h('div.page-head', null, h('div.row', null, h('span.range-chip', null, F.monthName(P.MONTH) + ' · son tam ay'), h('span.faint.small', null, pName + ' ile karşılaştırma'))));
    el.appendChild(setupBar(ctx));
    var defaults = model.list.filter(function (s) { return s.cogsSource === 'varsayılan'; }).length;
    if (defaults > 0) {
      el.appendChild(h('div.info', null, h('span.dot'),
        h('span', null, 'Ürün maliyeti ' + defaults + ' SKU’da varsayılan: KDV hariç fiyatın ' + F.pct(ctx.inputs.defaultCogsPct, 0) + '’i. Kendi maliyetini girersen kâr kesinleşir.'),
        h('span.spacer'), h('button.btn.link', { type: 'button', id: 'cogs-hint', onclick: function () { ctx.openInputs(); } }, 'Maliyetlerimi gir')));
    }

    // ---------- hero: Net kâr numeral + period switch, GMS timeline with events (MET-08), three score rings
    var nm = T.netMargin, nmTone = nm >= target - 1e-9 ? 'pos' : (nm >= target - 0.05 ? 'warn' : 'neg');
    var bb = E.buyBoxModule(model).weighted, bbTone = bb >= P.BB_LOST_THRESHOLD ? 'pos' : (bb >= 0.6 ? 'warn' : 'neg');
    var tr = E.targetRows(model), onT = tr.filter(function (r) { return r.target.status === 'hedefte'; }).length, lossT = tr.filter(function (r) { return r.target.status === 'zararda'; }).length;
    var share = tr.length ? onT / tr.length : 0, shTone = share >= 2 / 3 ? 'pos' : (share >= 1 / 3 ? 'warn' : 'neg');
    var dNet = T.net - T0.net, first = acts[0] || null, firstHref = first ? (root.MODULES.href(first.page) || first.link) : null;
    var hero = h('div.card.g-full', { id: 'ozet-hero' });
    function buildHero() {
      root.DOM.clear(hero);
      var A = MT.analyze(model, heroN), S = MT.series(model), rg = A.ranges, TT = A.totals;
      hero.appendChild(h('div.hero-top', null,
        h('div.hero-side', null,
          h('div.card-cap', null, 'Net kâr · ' + F.monthOnly(P.MONTH), qm('PNL-13')),
          h('div', { id: 'net-profit' }, C.numeral(F.tl(T.net), '', 44)),
          h('div.hero-meta', null, delta(dNet, F.tlSigned(dNet) + ' ' + pName + '’e göre')),
          h('div.first-job', null, 'Bugün ilk iş: ', first ? h('a', { href: firstHref, 'data-first-action': first.id }, first.title) : 'aksiyon yok')),
        h('div.hero-ctl', null, h('div.card-cap', null, 'Net sipariş (GMS) · günlük', qm('MET-08'), h('a.small', { href: '#/metrik', style: 'margin-left:8px;letter-spacing:0;font-weight:500' }, 'Metrik etkisi')),
          h('div.pills.tight', { id: 'ozet-period', style: 'margin-top:8px;justify-content:flex-end' }, MT.WINDOWS.map(function (n) {
            return h('button', { type: 'button', class: 'pill' + (n === heroN ? ' active' : ''), 'data-n': String(n), onclick: function () { heroN = n; buildHero(); } }, n + ' gün');
          })))));
      hero.appendChild(TL.chart({ hero: true, width: 1080, panelH: 190, days: A.days, prevDays: rg.prevDays ? A.prevDays : null,
        series: [{ id: 'gms', label: 'GMS', values: MT.daily(S, 'gms', rg.cur), prev: rg.prevDays ? MT.daily(S, 'gms', rg.prev) : null, fmt: function (v) { return F.tlShort(v); } }],
        events: A.events, ariaLabel: 'Son ' + rg.n + ' gün günlük net sipariş; kesikli çizgi önceki dönem; eksendeki işaretler olaylar. Ok tuşlarıyla gez.' }));
      hero.appendChild(h('div.hero-stats', null, [['gms', 'GMS · son ' + rg.n + ' gün', function (v) { return F.tlShort(v); }], ['units', 'Adet', function (v) { return F.num(v, 0); }], ['gv', 'Oturum', function (v) { return F.num(v, 0); }], ['cvr', 'Dönüşüm', function (v) { return '%' + F.num(v, 1); }]].map(function (x) {
        var t = TT[x[0]];
        return h('div.hero-stat', { 'data-metric': x[0] }, h('div.k', null, x[1]), h('div.v', null, t.cur === null ? '—' : x[2](t.cur), t.pct !== null ? delta(t.pct, F.pctSigned(t.pct)) : h('span.faint.small', null, 'önceki dönem yok')));
      })));
      hero.appendChild(h('div.rings', null,
        ringItem(target > 0 ? Math.min(1, nm / target) : null, nmTone, F.pct(nm), 'Net marj', 'PNL-13', 'hedef ' + F.pct(target, 0)),
        ringItem(bb, bbTone, F.pct(bb), 'Buy box payı', 'BB-01', 'oturum ağırlıklı'),
        ringItem(share, shTone, onT + '/' + tr.length, 'Hedefte ürün', 'MRJ-04', lossT ? lossT + ' ürün zararda' : 'zararda ürün yok')));
    }
    buildHero();
    // ---------- 2. Nerede para kaybediyorum?
    var q2 = h('div.card.g-half.q-card.scrolls', { 'data-q': '2' },
      h('div.card-cap', null, 'Nerede para kaybediyorum?', qm('LEAK-01'), h('span.right', null, 'tahmini ' + F.tl(total) + ' / ay')),
      h('div.leaks', null, leaks.map(function (b, i) {
        return h('div.leak', { 'data-leak': b.id }, h('div.rank', null, String(i + 1)),
          h('div', null, h('div.t', null, b.label, b.adsApi ? h('span.chip.ads', null, 'Ads API') : null), h('div.d', null, b.detail), C.meter(b.tl / maxL)),
          h('div.v', null, F.tl(b.tl), h('small', null, '/ ay · ', root.MODULES.href(b.page) ? [h('a', { href: b.page, 'data-leak-link': b.id }, 'detay'), ' · '] : null,
            h('a', { href: '#/kurallar#' + b.ruleIds[b.ruleIds.length - 1] }, 'nasıl hesaplandı'))));
      })));

    // ---------- 3. Bugün ne yapmalıyım?
    var list = h('div.actions');
    acts.forEach(function (a) {
      list.appendChild(h('div.action', { 'data-rule': a.rule },
        h('div', null, h('div.t', null, h('span.chip.lever', null, a.lever), ' ', a.title), root.DOM.chain(a.chain),
          h('div.links', null, a.simulator && root.MODULES.isEnabled('simulator') ? h('a', { href: a.link }, 'Simülatörde dene') : null,
            root.MODULES.href(a.page) ? h('a', { href: a.page, 'data-action-link': a.id }, 'Detayı gör') : null,
            h('a', { href: '#/kurallar#' + a.rule, class: 'faint' }, 'Kural ' + a.rule), a.adsApi ? h('span.chip.ads', null, 'Ads API · ayrı yetki') : null,
            appliedControl(ctx, a))),
        h('div.impact', null, h('div.big', null, F.tlSigned(a.profitTL)), h('div.lbl', null, 'kâr etkisi / ay'),
          h('div.nat', null, a.naturalLabel + ': ' + (a.naturalIsPrice ? F.tl(a.naturalTL) : F.tl(Math.abs(a.naturalTL)))))));
    });
    alerts.forEach(function (a) {
      list.appendChild(h('div.action', { 'data-rule': a.rule },
        h('div', null, h('div.t', null, h('span.chip.lever', null, a.lever), ' ', h('span.dot.warn', { style: 'margin-right:6px' }), a.title), root.DOM.chain(a.chain),
          h('div.links', null, root.MODULES.href(a.page) ? h('a', { href: a.page }, 'Detayı gör') : null, h('a', { href: a.link, class: 'faint' }, 'Kural ' + a.rule))),
        h('div.impact', null, h('div.lbl', null, 'risk uyarısı'), h('div.nat', null, '₺ etkisi hesaplanmadı'))));
    });
    var q3 = h('div.card.g-half.q-card.scrolls', { 'data-q': '3' },
      h('div.card-cap', null, 'Bugün ne yapmalıyım?', qm('AKS-00'), h('span.right', null, 'aylık kâr etkisine göre sıralı')),
      list,
      h('p.faint.small', { style: 'margin-top:16px' }, 'Toplam ' + E.actions(model).length + ' aksiyon bulundu; burada en yüksek kâr etkili ' + acts.length + ' tanesi var. Her aksiyon bir kuraldan gelir, AI kullanılmaz.'));
    el.appendChild(h('div.grid-12.ozet-grid', null, hero, q2, q3));

    // ---------- Modüller: one dense row per enabled non-core module, grouped (+ grey rows for skipped setup steps first)
    var enabled = root.MODULES.enabled().filter(function (r) { return !r.hidden && !r.foot; }).map(function (r) { return { id: r.id, label: r.label }; });
    var anyPazar = enabled.some(function (r) { return r.id.slice(0, 5) === 'pazar'; });
    var mp = anyPazar ? ctx.mp() : null;
    var setupState = ctx.setup();
    var cards = root.OZET_CARDS.build(model, mp, enabled, setupState, P);
    var GL = { kurulum: 'Kurulum' }; root.PERSONAS.CONFIG.groups.forEach(function (g) { GL[g.id] = g.label; });
    var sec = h('section.section', null, h('div.section-head', null, h('h2', null, 'Modüller'), h('span.meta', null, 'her satır bir modülün en önemli rakamı; satıra tıkla')));
    var list = h('div.mod-list', { id: 'ozet-modules' }), lastGroup = null;
    cards.forEach(function (c) {
      if (c.group !== lastGroup) { list.appendChild(h('div.mod-group-cap', null, GL[c.group] || c.group || 'Diğer')); lastGroup = c.group; }
      var attrs = { href: c.href, class: 'mod-card' + (c.kind === 'skipped' ? ' skipped' : '') };
      if (c.kind === 'skipped') attrs['data-step'] = c.step; else attrs['data-module'] = c.id;
      list.appendChild(h('a', attrs,
        h('div.card-cap', null, c.label, c.ruleId ? qm(c.ruleId) : null),
        h('div.mod-val', null, c.tone ? h('span', { class: 'dot ' + c.tone }) : null, C.numeral(c.value, c.unit, 28)),
        h('div.mod-action', null, c.action), h('span.mod-arrow', { 'aria-hidden': 'true' }, '›')));
    });
    sec.appendChild(list);
    el.appendChild(sec);
    // ---------- Ciro zinciri (FUN-01)
    var fu = E.funnel(model);
    var steps = fu.steps.map(function (st, i) {
      var v = st.key === 'conversion' ? F.pct(st.value, 2) : (st.key === 'gms' ? F.tlShort(st.value) : F.num(st.value));
      var d = st.pp ? delta(st.delta, F.ppSigned(st.delta)) : delta(st.delta, F.pctSigned(st.delta));
      return h('div.funnel-step', null, i ? h('span.arrow', { 'aria-hidden': 'true' }, '›') : null,
        h('div.k', null, st.label, st.adsApi ? h('span.chip.ads', null, 'Ads API · ayrı yetki') : null),
        h('div.v', null, v), h('div', null, d, h('span.faint.small', { style: 'margin-left:6px' }, pName + '’e göre')));
    });
    var conv = fu.steps[2], sess = fu.steps[1];
    var note = conv.delta < 0
      ? 'Oturum ' + F.pct(Math.abs(sess.delta)) + (sess.delta >= 0 ? ' arttı' : ' azaldı') + ', dönüşüm ' + F.num(Math.abs(conv.delta) * 100, 1) + ' puan düştü: trafik geliyor, sayfa daha az satıyor. Kutu kaybı ve stok bitişi dönüşümü aşağı çekiyor (yukarıdaki kartlarda).'
      : 'Oturum ve dönüşüm birlikte arttı.';
    var fsec = h('section.section', null, h('div.section-head', null, h('h2', null, 'Ciro zinciri'), h('span.meta', null, 'ciro = trafik × dönüşüm × fiyat; sen yalnızca girdileri değiştirebilirsin'), h('span.right', null, qm('FUN-01'))));
    fsec.appendChild(h('div.card.g-full', null, h('div.funnel', null, steps), h('div.funnel-note', null, note)));
    el.appendChild(fsec);
    // first Özet visit of a returning user: the 5-step coach-mark tour (spdemo.tour.v1); never during Kurulum (Özet does not render there)
    if (root.TOUR && root.SETUP.isReturning(ctx.setup())) root.TOUR.maybeStart(ctx);
  }
  root.PAGES = root.PAGES || {};
  root.PAGES.ozet = { render: render };
})(typeof self !== 'undefined' ? self : this);
