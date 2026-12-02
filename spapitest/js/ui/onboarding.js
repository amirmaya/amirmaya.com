/* The 3-question survey (markalar, gönderim, pazaryerleri) — drawn inline as Kurulum step 3 (surveyInto) or as a modal (survey, from the
   Modüller panel) — and the "Modüller" panel. State in localStorage via PERSONAS. */
(function (root) {
  var h = root.DOM.h, PS = root.PERSONAS, openEl = null;
  var Q1 = [
    { id: 'own', t: 'Kendi markam', d: 'Markanın sahibisin; listingi sen yönetiyorsun.' },
    { id: 'reseller', t: 'Başka markalar', d: 'Reseller: başka markaların ürünlerini satıyorsun.' },
    { id: 'both', t: 'İkisi de', d: 'Hem kendi markan hem başka markalar.' }
  ];
  var Q2 = [
    { id: 'FBA', t: 'FBA', d: 'Stoğu Amazon deposuna gönderiyorsun, siparişi Amazon gönderiyor.' },
    { id: 'SF', t: 'Seller Flex', d: 'Kendi deponda Prime rozetiyle sen gönderiyorsun.' },
    { id: 'MFN', t: 'Kendi kargom (MFN)', d: 'Kendi kargonla gönderiyorsun, Prime rozeti yok.' }
  ];
  var Q3 = [
    { id: 'amazon', t: 'Amazon', d: 'Bu panelin ana verisi. Her zaman açık.', fixed: true },
    { id: 'trendyol', t: 'Trendyol', d: 'Aynı ürünlerin Trendyol fiyatı, stoğu ve komisyonu karşılaştırılır.' },
    { id: 'hepsiburada', t: 'Hepsiburada', d: 'Aynı ürünlerin Hepsiburada fiyatı, stoğu ve komisyonu karşılaştırılır.' }
  ];
  var STEPS = 3;
  var BRAND_TXT = { own: 'Kendi markam', reseller: 'Başka markalar', both: 'Kendi markam ve başka markalar' };
  var MARKET_TXT = { amazon: 'Amazon', trendyol: 'Trendyol', hepsiburada: 'Hepsiburada' };
  var SHIP_TXT = { FBA: 'FBA', SF: 'Seller Flex', MFN: 'MFN' };
  function storage() { try { return root.localStorage; } catch (e) { return null; } }
  function close() { if (openEl) { openEl.forEach(function (e) { e.remove(); }); openEl = null; } document.removeEventListener('keydown', onKey); }
  function onKey(e) { if (e.key === 'Escape' && openEl && openEl.closable) close(); }
  function summary(state) {
    if (!state || state.skipped || !state.answers) return 'Anket atlandı: bütün modüller açık.';
    var mk = (state.answers.markets || ['amazon']).map(function (c) { return MARKET_TXT[c]; }).join(', ');
    return BRAND_TXT[state.answers.brand] + ' · ' + state.answers.ship.map(function (c) { return SHIP_TXT[c]; }).join(', ') + ' · ' + mk;
  }
  /* apply state to the module registry; returns enabled map */
  function apply(state) {
    var on = PS.enabledFor(state);
    root.MODULES.list().forEach(function (r) { root.MODULES.setEnabled(r.id, !!on[r.id]); });
    var stok = root.MODULES.get('stok');
    if (stok) stok.label = stok.title = (state && !state.skipped && state.answers && state.answers.ship.indexOf('FBA') < 0) ? 'Stok' : 'Stok (FBA)';
    return on;
  }
  /* draws the 3 sub-steps into `box` (box gets id="survey"; same ids inside: #survey-step, .opt-card[data-opt], #survey-back, #survey-next,
     #survey-done, #survey-skip). opts: { onDone(state), onBack() (inline only: a Geri on sub-step 1 that leaves the survey), inline } */
  function surveyInto(box, opts) {
    opts = opts || {};
    var ans = { brand: null, ship: [], markets: ['amazon'] }, step = 1;
    box.id = 'survey';
    function finish(state) { PS.save(storage(), state); opts.onDone(state); }
    function skip() { finish({ answers: null, skipped: true, overrides: {}, date: root.PARAMS.TODAY }); }
    function card(o, selected, onClick, multi) {
      return h('button', { type: 'button', class: 'opt-card' + (selected ? ' selected' : '') + (o.fixed ? ' fixed' : ''), 'aria-pressed': selected ? 'true' : 'false', 'data-opt': o.id,
        'aria-disabled': o.fixed ? 'true' : null, onclick: o.fixed ? null : onClick },
        h('span.opt-check', { 'aria-hidden': 'true', class: multi ? 'multi' : '' }), h('span.opt-t', null, o.t), h('span.opt-d', null, o.d), o.fixed ? h('span.chip.small', null, 'her zaman açık') : null);
    }
    function finishAll() {
      finish({ answers: { brand: ans.brand, ship: ['FBA', 'SF', 'MFN'].filter(function (c) { return ans.ship.indexOf(c) >= 0; }),
        markets: ['amazon', 'trendyol', 'hepsiburada'].filter(function (c) { return ans.markets.indexOf(c) >= 0; }) }, skipped: false, overrides: {}, date: root.PARAMS.TODAY });
    }
    function draw() {
      root.DOM.clear(box);
      box.appendChild(h('div.survey-top', null, h('span.survey-step', { id: 'survey-step' }, step + '/' + STEPS), h('span.spacer'),
        h('button.btn.link', { type: 'button', id: 'survey-skip', onclick: skip }, 'Atla, hepsini göster')));
      if (step === 1) {
        box.appendChild(h('h1', null, 'Sattığın markalar'));
        box.appendChild(h('p.muted', null, 'Panel yalnızca işine yarayan modülleri gösterir. Sonradan Modüller’den değiştirebilirsin.'));
        box.appendChild(h('div.opt-grid', null, Q1.map(function (o) {
          return card(o, ans.brand === o.id, function () { ans.brand = o.id; step = 2; draw(); });
        })));
        if (opts.onBack) box.appendChild(h('div.survey-foot', null, h('button.btn', { type: 'button', id: 'setup-back', onclick: opts.onBack }, 'Geri'), h('span.spacer'),
          h('span.faint.small', null, 'bir marka seçince devam eder')));
      } else if (step === 2) {
        box.appendChild(h('h1', null, 'Nasıl gönderiyorsun?'));
        box.appendChild(h('p.muted', null, 'Birden fazla seçebilirsin.'));
        box.appendChild(h('div.opt-grid', null, Q2.map(function (o) {
          var sel = ans.ship.indexOf(o.id) >= 0;
          return card(o, sel, function () { if (sel) ans.ship = ans.ship.filter(function (x) { return x !== o.id; }); else ans.ship.push(o.id); draw(); }, true);
        })));
        var next = h('button.btn.primary', { type: 'button', id: 'survey-next', disabled: !ans.ship.length, onclick: function () { step = 3; draw(); } }, 'Devam');
        box.appendChild(h('div.survey-foot', null, h('button.btn', { type: 'button', id: 'survey-back', onclick: function () { step = 1; draw(); } }, 'Geri'), h('span.spacer'),
          ans.ship.length ? null : h('span.faint.small', null, 'en az birini seç'), next));
      } else {
        box.appendChild(h('h1', null, 'Hangi pazaryerlerinde satıyorsun?'));
        box.appendChild(h('p.muted', null, 'Amazon her zaman açık. Trendyol veya Hepsiburada’yı seçersen aynı ürünlerin fiyatını, stoğunu ve kârını yan yana görürsün.'));
        box.appendChild(h('div.opt-grid', null, Q3.map(function (o) {
          var sel = ans.markets.indexOf(o.id) >= 0;
          return card(o, sel, function () { if (sel) ans.markets = ans.markets.filter(function (x) { return x !== o.id; }); else ans.markets.push(o.id); draw(); }, true);
        })));
        var done = h('button.btn.primary', { type: 'button', id: 'survey-done', onclick: finishAll }, opts.inline ? 'Devam' : 'Paneli aç');
        box.appendChild(h('div.survey-foot', null, h('button.btn', { type: 'button', id: 'survey-back', onclick: function () { step = 2; draw(); } }, 'Geri'), h('span.spacer'),
          h('span.faint.small', null, ans.markets.length > 1 ? 'Pazaryeri karşılaştırma modülleri açılır' : 'Yalnızca Amazon: pazaryeri modülleri kapalı kalır'), done));
      }
    }
    draw();
    return box;
  }
  /* modal wrapper (Modüller → "Anketi tekrar yap") */
  function survey(onDone) {
    close();
    var box = h('div.survey', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Kısa anket' });
    var back = h('div.backdrop.survey-backdrop');
    surveyInto(box, { onDone: function (state) { close(); onDone(state); } });
    document.body.appendChild(back); document.body.appendChild(box);
    openEl = [back, box]; openEl.closable = false;
  }
  function panel(ctx, rerender) {
    close();
    var st = storage(), state = PS.load(st) || { answers: null, skipped: true, overrides: {} };
    var body = h('div.drawer-body');
    function draw() {
      root.DOM.clear(body);
      var on = PS.enabledFor(state), base = PS.modulesFor(state.skipped ? null : state.answers);
      PS.CONFIG.groups.forEach(function (g) {
        var ids = root.MODULES.list().filter(function (r) { return !r.hidden; }).map(function (r) { return r.id; }).filter(function (id) { return PS.CONFIG.modules[id] && PS.CONFIG.modules[id].group === g.id; });
        if (!ids.length) return;
        body.appendChild(h('div.mod-group', { 'data-group': g.id }, h('div.mod-group-head', null, h('span.mod-group-t', null, g.label), h('span.faint.small', null, g.desc)),
          ids.map(function (id) {
            var m = PS.CONFIG.modules[id], r = root.MODULES.get(id), isOn = !!on[id];
            var sw = h('button', { type: 'button', role: 'switch', class: 'switch' + (isOn ? ' on' : ''), 'aria-checked': isOn ? 'true' : 'false', 'aria-label': r.label,
              'data-module': id, disabled: m.core ? true : null, onclick: function () {
                state.overrides = state.overrides || {};
                if (!isOn === !!base[id]) delete state.overrides[id]; else state.overrides[id] = !isOn;
                PS.save(st, state); apply(state); draw(); rerender();
              } }, h('span.knob'));
            return h('div.mod-row', null, h('div', null, h('div.mod-t', null, r.label, m.core ? h('span.faint.small', { style: 'font-weight:400;margin-left:8px' }, 'her zaman açık') : null),
              h('div.mod-d', null, m.desc)), sw);
          })));
      });
    }
    draw();
    var drawer = h('aside.drawer', { role: 'dialog', 'aria-label': 'Modüller', id: 'modules-panel' },
      h('div.drawer-head', null, h('div.row', null, h('h1', null, 'Modüller'), h('span.spacer'), h('button.btn', { type: 'button', onclick: close }, 'Kapat')),
        h('p.muted.small', { style: 'margin-top:8px' }, 'Kapalı modüller menüden kalkar; buradan yeniden açabilirsin.'),
        h('div.info', { style: 'margin:12px 0 0' }, h('span.dot.accent'), h('span', { id: 'persona-summary' }, 'Senin seçimin: ' + summary(state)))),
      body,
      h('div.drawer-foot', null, h('button.btn', { type: 'button', id: 'survey-rerun', onclick: function () {
        close(); survey(function (s) { apply(s); rerender(); });
      } }, 'Anketi tekrar yap')));
    var back = h('div.backdrop', { onclick: close });
    document.body.appendChild(back); document.body.appendChild(drawer);
    openEl = [back, drawer]; openEl.closable = true;
    document.addEventListener('keydown', onKey);
  }
  root.ONBOARDING = { survey: survey, surveyInto: surveyInto, panel: panel, apply: apply, close: close, summary: summary, storage: storage };
})(typeof self !== 'undefined' ? self : this);
