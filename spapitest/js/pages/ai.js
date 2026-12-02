/* Opsiyonel AI paneli — additive only. Without a key it answers from the rule engine; with a pasted key (sessionStorage only)
   it sends ONLY engine outputs to the chosen provider and asks for an explanation that cites rule IDs and adds no new numbers.
   This file holds the app's only network call, made only when the seller supplies a key and asks. */
(function (root) {
  var h = root.DOM.h, openEl = null, SKEY = 'spdemo.ai.v1';
  var PROVIDERS = {
    anthropic: { label: 'Anthropic', model: 'claude-sonnet-4-5' },
    openai: { label: 'OpenAI', model: 'gpt-4o-mini' },
    gemini: { label: 'Google Gemini', model: 'gemini-1.5-flash' }
  };
  var TOPICS = [
    { re: /reklam|ads|acos|roas|tıklama/i, rules: /^ADS-/ }, { re: /stok|fba|bit|replenish|sevkiyat|depo/i, rules: /^STK-/ },
    { re: /kutu|buy ?box|rakip|fiyat/i, rules: /^(BB-|MRJ-)/ }, { re: /prime|mfn|kanal|flex|sf\b/i, rules: /^CH-/ },
    { re: /deal|kupon|indirim/i, rules: /^(DL-|MRJ-03)/ }, { re: /listing|bastır|varyasyon|görsel/i, rules: /^LST-/ },
    { re: /iade|sağlık|geç|odr/i, rules: /^(RT-|HL-)/ }, { re: /zarar|marj|kâr|kar\b/i, rules: /^(MRJ-|BB-05)/ }
  ];
  function close() { if (openEl) { openEl.forEach(function (e) { e.remove(); }); openEl = null; } }
  function engineFacts(ctx) {
    var F = ctx.F, E = ctx.E, P = ctx.P, m = ctx.model, p = E.pnl(m, P.MONTH).totals;
    return { netProfit: F.tl(p.net), netMargin: F.pct(p.netMargin), leaks: E.leaks(m).map(function (b) { return { label: b.label, tl: F.tl(b.tl), rules: b.ruleIds }; }),
      actions: E.actions(m).slice(0, 25).map(function (a) { return { rule: a.rule, title: a.title, chain: a.chain.join(' → '), profit: F.tlSigned(a.profitTL) }; }) };
  }
  function engineAnswer(ctx, q) {
    var acts = ctx.E.actions(ctx.model), topic = TOPICS.filter(function (t) { return t.re.test(q); });
    var pick = topic.length ? acts.filter(function (a) { return topic.some(function (t) { return t.rules.test(a.rule); }); }) : acts;
    return pick.slice(0, 5);
  }
  function callProvider(cfg, facts, q) {
    var sys = 'Sen bir Amazon satıcı danışmanısın. Yalnızca verilen motor çıktısını yorumla. Yeni rakam üretme, hesap yapma; kullandığın her bilgiyi kural kimliğiyle (ör. ADS-01) göster. Türkçe, kısa yaz.';
    var user = 'Motor çıktısı (JSON):\n' + JSON.stringify(facts) + '\n\nSoru: ' + q;
    var url, opts;
    if (cfg.provider === 'anthropic') {
      url = 'https://api.anthropic.com/v1/messages';
      opts = { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': cfg.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: cfg.model, max_tokens: 800, system: sys, messages: [{ role: 'user', content: user }] }) };
    } else if (cfg.provider === 'openai') {
      url = 'https://api.openai.com/v1/chat/completions';
      opts = { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + cfg.key },
        body: JSON.stringify({ model: cfg.model, messages: [{ role: 'system', content: sys }, { role: 'user', content: user }] }) };
    } else {
      url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(cfg.model) + ':generateContent';
      opts = { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': cfg.key },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents: [{ role: 'user', parts: [{ text: user }] }] }) };
    }
    return root.fetch(url, opts).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) {
      if (cfg.provider === 'anthropic') return j.content.map(function (c) { return c.text || ''; }).join('');
      if (cfg.provider === 'openai') return j.choices[0].message.content;
      return j.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join('');
    });
  }
  function open(ctx) {
    close();
    var F = ctx.F, ss = null;
    try { ss = root.sessionStorage; } catch (e) { ss = null; }
    var saved = {};
    try { saved = JSON.parse((ss && ss.getItem(SKEY)) || '{}'); } catch (e) { saved = {}; }
    var prov = h('select', { id: 'ai-provider', 'aria-label': 'Sağlayıcı' }, Object.keys(PROVIDERS).map(function (k) { return h('option', { value: k, selected: saved.provider === k }, PROVIDERS[k].label); }));
    var model = h('input', { type: 'text', id: 'ai-model', value: saved.model || PROVIDERS[saved.provider || 'anthropic'].model, 'aria-label': 'Model' });
    prov.addEventListener('change', function () { model.value = PROVIDERS[prov.value].model; });
    var key = h('input', { type: 'password', id: 'ai-key', placeholder: 'boş bırakırsan motor cevaplar', autocomplete: 'off', 'aria-label': 'API anahtarı', value: saved.key || '' });
    var q = h('textarea.ai-q', { id: 'ai-question', placeholder: 'Örn. Reklamda nerede para kaybediyorum?' });
    var out = h('div.ai-answer', { id: 'ai-answer' });
    function ask() {
      var text = q.value.trim() || 'Bugün ne yapmalıyım?';
      root.DOM.clear(out);
      var cfg = { provider: prov.value, model: model.value.trim(), key: key.value.trim() };
      if (ss) { if (cfg.key) ss.setItem(SKEY, JSON.stringify(cfg)); else ss.removeItem(SKEY); }
      var items = engineAnswer(ctx, text);
      out.appendChild(h('div.faint.small', { style: 'margin-bottom:8px' }, 'Motorun cevabı (kurallardan, AI yok):'));
      items.forEach(function (a) {
        out.appendChild(h('div.ai-item', { 'data-rule': a.rule }, h('div', { style: 'font-weight:600' }, a.title),
          root.DOM.chain(a.chain), h('div.small', { style: 'margin-top:4px' }, h('a', { href: '#/kurallar#' + a.rule, onclick: close }, a.rule), ' · kâr etkisi ' + F.tlSigned(a.profitTL) + ' / ay')));
      });
      if (!items.length) out.appendChild(root.UI.empty('Bu soruya uyan aksiyon yok.', 'Başka kelimeyle sor.'));
      if (!cfg.key) return;
      var box = h('div.ai-item', null, h('div.faint.small', null, PROVIDERS[cfg.provider].label + ' yorumu (rakam üretmez, motorun rakamlarını yorumlar):'), h('div.ai-text', null, 'Yanıt bekleniyor…'));
      out.insertBefore(box, out.firstChild);
      callProvider(cfg, engineFacts(ctx), text).then(function (t) { box.lastChild.textContent = t; })
        .catch(function (e) { box.lastChild.textContent = 'Çağrı başarısız (' + e.message + '). Anahtarı ve modeli kontrol et; motorun cevabı aşağıda.'; });
    }
    var drawer = h('aside.drawer', { role: 'dialog', 'aria-label': 'Opsiyonel AI paneli', id: 'ai-drawer' },
      h('div.drawer-head', null, h('div.row', null, h('h1', null, 'Opsiyonel: kendi AI’nla sor'), h('span.spacer'), h('button.btn', { type: 'button', onclick: close }, 'Kapat')),
        h('div.info', { style: 'margin:12px 0 0' }, h('span.dot.accent'), h('span', null, 'Rakamları motor üretir; AI yalnızca yorumlar.'))),
      h('div.drawer-body', null,
        h('div.field', null, h('label', { htmlFor: 'ai-provider' }, 'Sağlayıcı'), prov),
        h('div.field', null, h('label', { htmlFor: 'ai-model' }, 'Model'), model),
        h('div.field', null, h('label', { htmlFor: 'ai-key' }, 'API anahtarı', h('small', null, 'İsteğe bağlı. Yalnızca bu sekmede (sessionStorage) tutulur, sekme kapanınca silinir.')), key),
        h('p.muted.small', { style: 'margin:12px 0 8px' }, 'Anahtar girersen soru ve motorun çıktısı (aksiyonlar, kayıplar, net kâr) doğrudan seçtiğin sağlayıcıya gider. Satıcı ve müşteri kişisel verisi gönderilmez.'),
        q, h('div', { style: 'margin-top:12px' }, h('button.btn.primary', { type: 'button', id: 'ai-ask', onclick: ask }, 'Sor')), out));
    var back = h('div.backdrop', { onclick: close });
    document.body.appendChild(back); document.body.appendChild(drawer);
    openEl = [back, drawer];
    q.focus();
  }
  root.AI_DRAWER = { open: open, close: close, engineAnswer: engineAnswer };
})(typeof self !== 'undefined' ? self : this);
