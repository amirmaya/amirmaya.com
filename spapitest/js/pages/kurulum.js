/* Kurulum — the 6-step first-run flow (#/kurulum, #/kurulum?step=<id>) over the SETUP state machine (js/core/setup.js).
   Returning users (finishedAt set) get the overview (#setup-overview) with one row per step and "Düzenle"; a step opened from there
   returns to the overview (Maliyetlerim always ends on Özet). While on this route body.setup-mode hides the left nav. */
(function (root) {
  var h = root.DOM.h, S = root.SETUP;
  function ls() { try { return root.localStorage; } catch (e) { return null; } }
  function sess() { try { return root.sessionStorage; } catch (e) { return null; } }
  function L(p) { return root.MARKETPLACES.LABEL[p]; }
  function render(el, ctx, r) {
    var state = S.load(ls()), q = (r && r.query || {}).step;
    var id = q && S.step(q) ? q : null;
    if (!id) {
      if (S.isReturning(state)) return overview(el, ctx, state);
      id = state.step === 'done' ? 'maliyet' : state.step;
    }
    stepScreen(el, ctx, state, id);
  }
  /* pazar: the connection marker lives in sessionStorage (closed tab → gone); the chip follows the LIVE connection, not the
     remembered step, so a returning user sees "Yeniden bağla" here and "Bağlı değil" in Ayarlar for the same platforms (honest state) */
  function connMissing(ctx) {
    var conn = root.MARKETPLACES.loadConn(sess());
    return ctx.platforms().filter(function (p) { return !conn[p]; });
  }
  function statusChip(state, id, ctx) {
    if (!S.applicable(state, id)) return h('span.chip', null, 'Gerekmiyor');
    if (state.skipped[id]) return h('span.chip.warn', null, 'Atlandı');
    if (id === 'pazar' && ctx && S.stepDone(state, id) && connMissing(ctx).length) return h('span.chip.warn', { 'data-reconnect': connMissing(ctx).join(',') }, 'Yeniden bağla');
    if (S.stepDone(state, id)) return h('span.chip.pos', null, 'Tamam');
    return h('span.chip.neg', null, 'Eksik');
  }
  function overview(el, ctx, state) {
    var prog = S.progress(state);
    el.appendChild(h('div.setup-page', { id: 'setup-overview' },
      h('div.card-cap', null, 'Kurulum', h('span.right', null, prog.done + '/' + prog.total + ' tamam')),
      h('h1', { style: 'margin-top:12px' }, 'Kurulumu değiştir'),
      h('p.muted', { style: 'margin-top:8px' }, 'Her adımı tek tek açıp düzeltebilirsin. Atlanan adımlar Özet’te gri satır olarak durur; “Gerekmiyor” olanlar anketteki seçimine göre kapalı.' + (S.applicable(state, 'pazar') && S.stepDone(state, 'pazar') && connMissing(ctx).length ? ' Pazaryeri bağlantısı yalnızca sekme açıkken tutulur; sekmeyi kapattığın için yeniden bağlaman gerekir.' : '')),
      h('div.card.setup-rows', { style: 'margin-top:24px' }, S.STEPS.map(function (s, i) {
        return h('div.setup-row', { 'data-step': s.id }, h('span.setup-n', null, String(i + 1)), h('span.setup-row-t', null, s.label),
          statusChip(state, s.id, ctx), h('a.btn', { href: '#/kurulum?step=' + s.id, 'data-edit': s.id }, 'Düzenle'));
      })),
      h('div.setup-actions', null, h('a.btn.primary', { href: '#/ozet', id: 'setup-home' }, 'Özete dön'))));
  }
  function stepScreen(el, ctx, state, id) {
    var idx = S.IDS.indexOf(id), def = S.step(id), P = ctx.P, wide = id === 'anket' || id === 'pazar';
    var page = h('div.setup-page' + (wide ? '.wide' : ''), { 'data-step': id });
    page.appendChild(h('div.card-cap', null, 'Kurulum · ' + def.label, h('span.right', { id: 'setup-step' }, (idx + 1) + '/' + S.IDS.length)));
    page.appendChild(h('div.setup-dots', { 'aria-hidden': 'true' }, S.STEPS.map(function (s) {
      return h('span', { class: 'setup-dot' + (s.id === id ? ' active' : '') + (S.stepDone(state, s.id) ? ' done' : '') + (S.applicable(state, s.id) ? '' : ' na'), title: s.label });
    })));
    var body = h('div.setup-body'); page.appendChild(body); el.appendChild(page);
    function save() { S.save(ls(), state); }
    function prevId() { for (var j = idx - 1; j >= 0; j--) if (S.applicable(state, S.IDS[j])) return S.IDS[j]; return S.IDS[0]; }
    function goPrev() { ctx.go('#/kurulum?step=' + prevId()); }
    /* after completing / skipping this step: live flow → resume point; finished → Özet; editing a finished setup → overview */
    function goAfter() {
      if (S.isReturning(state)) { ctx.go('#/kurulum'); return; }
      if (state.step === 'done') { S.finish(state, P.TODAY); save(); ctx.go('#/ozet'); return; }
      ctx.go('#/kurulum?step=' + state.step);
    }
    function frame(o) {
      o = o || {};
      var next = h('button.btn.primary', { type: 'button', id: 'setup-next', disabled: !!o.nextDisabled, onclick: o.onNext }, o.nextLabel || 'Devam');
      var foot = h('div.setup-foot', null,
        idx > 0 && o.back !== false ? h('button.btn', { type: 'button', id: 'setup-back', onclick: goPrev }, 'Geri') : null,
        h('span.spacer'), o.hint ? h('span.faint.small', null, o.hint) : null,
        def.skippable ? h('button.btn', { type: 'button', id: 'setup-skip', onclick: o.onSkip }, o.skipLabel || 'Atla') : null, next);
      body.appendChild(foot);
      return next;
    }
    STEP[id](ctx, state, body, { save: save, goAfter: goAfter, goPrev: goPrev, frame: frame, idx: idx });
  }
  var STEP = {};
  // ---------------------------------------------------------------- 1 Hoş geldin
  STEP.welcome = function (ctx, state, body, k) {
    var n = ctx.model.list.length, P = ctx.P;
    body.appendChild(h('h1', null, 'Hoş geldin'));
    body.appendChild(h('div.setup-lines', null,
      h('p', null, 'Amazon hesabını bağlayınca ' + n + ' ürününün kârını, stoğunu ve kutusunu tek ekranda görürsün.'),
      h('p', null, 'Üç soruyla sana uyan modülleri açarım; istediğini sonra kapatırsın.'),
      h('p', null, 'Trendyol veya Hepsiburada’da da satıyorsan fiyat, stok ve kârı yan yana koyarım.')));
    body.appendChild(h('div.setup-actions', null,
      h('button.btn.primary', { type: 'button', id: 'setup-start', onclick: function () {
        if (state.step === 'welcome') S.next(state);
        k.save(); ctx.go('#/kurulum?step=' + (S.isReturning(state) || state.step === 'done' ? 'amazon' : state.step));
      } }, 'Başla'),
      h('button.btn', { type: 'button', id: 'setup-demo', onclick: function () {
        var persona = { answers: { brand: 'both', ship: ['FBA', 'SF', 'MFN'], markets: ['amazon', 'trendyol', 'hepsiburada'] }, skipped: false, overrides: {}, date: P.TODAY };
        root.PERSONAS.save(ls(), persona); root.ONBOARDING.apply(persona);
        root.MARKETPLACES.saveConn(sess(), { trendyol: { id: 'demo', at: P.TODAY }, hepsiburada: { id: 'demo', at: P.TODAY } });
        S.demoFill(state, P.TODAY, n); k.save(); ctx.go('#/ozet');
      } }, 'Örnek satıcı ile dene')));
    body.appendChild(h('p.faint.small', { style: 'margin-top:16px' }, 'Örnek satıcı: kendi markası ve başka markalar, FBA + Seller Flex + kendi kargo, Amazon + Trendyol + Hepsiburada; her adım dolu gelir.'));
  };
  // ---------------------------------------------------------------- 2 Amazon bağla
  STEP.amazon = function (ctx, state, body, k) {
    var n = ctx.model.list.length, P = ctx.P, F = ctx.F;
    function ok() { return !!(state.amazon && state.amazon.connected); }
    function statusText() { return ok() ? 'Bağlandı, ' + F.num(state.amazon.products || n) + ' ürün bulundu' : ''; }
    var status = h('div.setup-status', { id: 'setup-amazon-status', 'data-ok': ok() ? '1' : '0' }, statusText());
    body.appendChild(h('h1', null, 'Amazon hesabını bağla'));
    body.appendChild(h('div.setup-lines', null,
      h('p', null, 'Gerçek üründe bu düğme seni Seller Central’a götürür; sen izin verirsin, panel yalnızca okuma yetkisi alır.'),
      h('p', null, 'Okunanlar: listingler, satış ve trafik raporları, ücretler, stok, buy box teklifleri, reklam raporları. Fiyat ve stok değiştirilmez.'),
      h('p', null, 'Demo’da örnek hesap bağlanır; hiçbir yere istek gitmez.')));
    var btn = h('button.btn.primary', { type: 'button', id: 'setup-authorize', onclick: function () {
      btn.disabled = true; status.textContent = 'Bağlanıyor…'; status.dataset.ok = '0';
      setTimeout(function () {
        state.amazon = { connected: true, at: P.TODAY, products: n }; k.save();
        status.textContent = statusText(); status.dataset.ok = '1'; btn.disabled = false; btn.textContent = 'Yeniden bağla (demo)'; next.disabled = false;
      }, 600);
    } }, ok() ? 'Yeniden bağla (demo)' : 'Authorize (demo)');
    body.appendChild(h('div.setup-actions', null, btn));
    body.appendChild(status);
    var next = k.frame({ nextDisabled: !ok(), hint: ok() ? null : 'önce Amazon’u bağla', onNext: function () { S.complete(state, 'amazon', state.amazon); k.save(); k.goAfter(); } });
  };
  // ---------------------------------------------------------------- 3 Anket (the 3-question survey, same ids as the modal)
  STEP.anket = function (ctx, state, body, k) {
    body.appendChild(root.ONBOARDING.surveyInto(h('div.survey-inline'), { inline: true, onBack: k.idx > 0 ? k.goPrev : null, onDone: function (s) {
      root.ONBOARDING.apply(s);
      var markets = s && !s.skipped && s.answers && s.answers.markets ? s.answers.markets : ['amazon', 'trendyol', 'hepsiburada'];
      S.setNa(state, markets); S.complete(state, 'anket'); k.save(); k.goAfter();
    } }));
  };
  // ---------------------------------------------------------------- 4 Pazaryeri bağla
  STEP.pazar = function (ctx, state, body, k) {
    var MP = root.MARKETPLACES, plats = ctx.platforms();
    function allOn() { var conn = MP.loadConn(sess()); return plats.every(function (p) { return !!conn[p]; }); }
    body.appendChild(h('h1', null, 'Pazaryerini bağla'));
    body.appendChild(h('p.muted', { style: 'margin-top:8px' }, plats.map(L).join(' ve ') + ' mağazanı bağla; aynı ürünler barkodla, barkod yoksa ürün kodunla eşleşir. Bu bir demo: alanlar sahte, girdiğin hiçbir şey saklanmaz ve hiçbir yere gönderilmez.'));
    body.appendChild(root.PAZAR.connWarning());
    body.appendChild(h('div.grid.conn-grid', null, plats.map(function (p) { return root.PAZAR.connCard(ctx, p, function () { next.disabled = !allOn(); }); })));
    var next = k.frame({ nextDisabled: !allOn(), hint: 'bağlamadan geçersen karşılaştırmalar örnek veriyle çalışır',
      onSkip: function () { S.skip(state, 'pazar'); k.save(); k.goAfter(); },
      onNext: function () { S.complete(state, 'pazar'); k.save(); k.goAfter(); } });
  };
  // ---------------------------------------------------------------- 5 Ürün eşleştirme
  STEP.eslestir = function (ctx, state, body, k) {
    var MP = root.MARKETPLACES, mp = ctx.mp();
    body.appendChild(h('h1', null, 'Ürün eşleştirme'));
    body.appendChild(h('p.muted', { style: 'margin-top:8px' }, 'Amazon ürünlerini barkod ve ürün koduyla otomatik eşleştirdim. Eşleşen ürünler fiyat, stok ve kâr karşılaştırmasına girer.'));
    var list = h('div.setup-lines', { id: 'setup-match', style: 'margin-top:24px' });
    mp.platforms.forEach(function (p) {
      list.appendChild(h('p', { 'data-plat': p }, h('span.chip.plat', { 'data-plat': p }, L(p)), ' ', h('b', null, MP.summaryText(mp.match[p]))));
    });
    if (!mp.platforms.length) list.appendChild(h('p', null, 'Bağlı pazaryeri yok; bu adım gerekmiyor.'));
    body.appendChild(list);
    body.appendChild(h('p.muted', { style: 'margin-top:16px' }, 'Eşleşmeyenler Ayarlar → Bağlantılar’da düzeltilir.'));
    k.frame({ skipLabel: 'Sonra düzelt', hint: 'eşleşmeyen ürün karşılaştırmalara girmez',
      onSkip: function () { S.skip(state, 'eslestir'); k.save(); k.goAfter(); },
      onNext: function () { S.complete(state, 'eslestir'); k.save(); k.goAfter(); } });
  };
  // ---------------------------------------------------------------- 6 Maliyetlerim
  STEP.maliyet = function (ctx, state, body, k) {
    var I = root.INPUTS, F = ctx.F, P = ctx.P, draft = I.clone(ctx.inputs), know = null;
    body.appendChild(h('h1', null, 'Maliyetlerim'));
    body.appendChild(h('p.muted', { style: 'margin-top:8px' }, 'Amazon ürün maliyetini bilmez; kârı doğru görmek için sen söylersin. Ürün ürün girişi sonra Maliyetlerim’den yapılır.'));
    var pctIn = h('input', { type: 'number', id: 'setup-cogs-pct', min: 0, max: 95, step: 1, value: Math.round(draft.defaultCogsPct * 100), 'aria-label': 'Ortalama ürün maliyeti %',
      oninput: function () { I.setDefaultCogsPct(draft, (+pctIn.value || 0) / 100); } });
    var pctBox = h('div.setup-q', { id: 'setup-cogs-box', hidden: true }, h('p', null, 'Ortalama ürün maliyeti, KDV hariç satış fiyatının yüzde kaçı?'),
      h('div.row', null, pctIn, h('span.muted', null, '%'), h('span.faint.small', null, 'tüm ürünlere varsayılan olarak uygulanır; ürün ürün sonra değiştirirsin')));
    function pick(v) {
      know = v; pctBox.hidden = v !== true;
      yes.setAttribute('aria-pressed', v === true ? 'true' : 'false'); no.setAttribute('aria-pressed', v === false ? 'true' : 'false');
      yes.classList.toggle('active', v === true); no.classList.toggle('active', v === false);
      if (v === false) I.setDefaultCogsPct(draft, ctx.inputs.defaultCogsPct);
    }
    var yes = h('button.pill', { type: 'button', id: 'setup-cogs-yes', 'aria-pressed': 'false', onclick: function () { pick(true); } }, 'Evet, yüzde olarak söyleyebilirim');
    var no = h('button.pill', { type: 'button', id: 'setup-cogs-no', 'aria-pressed': 'false', onclick: function () { pick(false); } }, 'Hayır, şimdilik varsayılan kalsın');
    body.appendChild(h('div.setup-q', null, h('p', null, 'Ürün maliyetini biliyor musun?'), h('div.pills', null, yes, no), pctBox));
    var tgtTxt = h('b', { id: 'setup-target-txt' }, '%' + F.num(draft.targetMargin * 100, 0));
    var tgt = h('input', { type: 'range', id: 'setup-target', min: 0, max: 50, step: 1, value: Math.round(draft.targetMargin * 100), 'aria-label': 'Hedef net kâr %',
      oninput: function () { I.setRate(draft, 'targetMargin', (+tgt.value || 0) / 100, 0.9); tgtTxt.textContent = '%' + F.num(draft.targetMargin * 100, 0); } });
    body.appendChild(h('div.setup-q', null, h('p', null, 'Her üründen en az yüzde kaç net kâr istiyorsun? ', tgtTxt), tgt,
      h('p.faint.small', null, 'Hedefin altındaki ürünler Özet’te ve Ürün marjı’nda sarı/kırmızı görünür.')));
    k.frame({ nextLabel: 'Kaydet ve paneli aç',
      onSkip: function () { S.skip(state, 'maliyet'); S.finish(state, P.TODAY); k.save(); ctx.go('#/ozet'); },
      onNext: function () { S.complete(state, 'maliyet'); S.finish(state, P.TODAY); k.save(); ctx.go('#/ozet'); ctx.saveInputs(draft); } });
  };
  root.PAGES = root.PAGES || {};
  root.PAGES.kurulum = { render: render };
})(typeof self !== 'undefined' ? self : this);
