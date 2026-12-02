/* Coach-mark tour: 5 steps over Özet. #tour.tour-spot sits on the target's rect (box-shadow darkens the rest), .tour-card carries
   title · text · n/5 · İleri/Bitti (#tour-next) · Geç (#tour-skip). Starts once for a returning user (localStorage spdemo.tour.v1
   absent); Geç/Bitti/leaving Özet write { done: true, at }. Rehber's "Turu tekrar başlat" removes the key and goes to Özet. */
(function (root) {
  var KEY = 'spdemo.tour.v1';
  var STEPS = [
    { target: '#ozet-hero .ring', title: 'Üç halka: kâr, kutu, hedef', text: 'Net marj hedefin neresinde, buy box kaç oturumda sende, kaç ürün hedefte. Yeşil sağlıklı, sarı izle, kırmızı aksiyon gerekli.' },
    { target: '#ozet-hero .info-btn', title: 'Her rakamın yanındaki i', text: 'Bu düğme rakamın ne olduğunu, hangi SP-API uç noktasından geldiğini ve eşiğini söyler; “Kuralın tamamı” formüle götürür.' },
    { target: '[data-q="2"]', title: 'Nerede para kaybediyorum?', text: 'Aylık kâr etkisine göre sıralı sızıntı listesi. İlk satır en büyük kayıptır; bağlantısı ilgili modüle gider.' },
    { target: '#ozet-modules', title: 'Her modül bir satır', text: 'Açık her modülün tek rakamı ve ilk aksiyonu burada. Satıra tıkla, sayfası açılır. Gri satırlar atladığın kurulum adımlarıdır.' },
    { target: '#open-setup', title: 'Kurulumu değiştir ve Rehber', text: 'Bağlantı, anket ve maliyet adımlarını buradan yeniden açarsın. Üstteki Rehber bağlantısı paneli nasıl okuyacağını anlatır.' }
  ];
  function storage() { try { return root.localStorage; } catch (e) { return null; } }
  function shouldStart() { var s = storage(); if (!s) return false; try { return !s.getItem(KEY); } catch (e) { return false; } }
  function markDone() { var s = storage(); if (s) try { s.setItem(KEY, JSON.stringify({ done: true, at: new Date().toISOString() })); } catch (e) {} }
  var active = null;
  function start(ctx) {
    if (active) active.close(false);
    var h = root.DOM.h, i = 0, target = null;
    var stepEl = h('span.tour-step', { id: 'tour-step' }), titleEl = h('div.tour-title'), textEl = h('div.tour-text');
    var next = h('button.btn.primary', { type: 'button', id: 'tour-next' }, 'İleri');
    var skip = h('button.btn', { type: 'button', id: 'tour-skip' }, 'Geç');
    var card = h('div.tour-card', { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'tour-title' },
      h('div.tour-head', null, titleEl, stepEl), textEl, h('div.tour-actions', null, skip, next));
    titleEl.id = 'tour-title';
    var spot = h('div.tour-spot', { id: 'tour' }, card);
    function place() {
      var r = target ? target.getBoundingClientRect() : null, pad = 6, W = root.innerWidth, H = root.innerHeight;
      if (!r || (!r.width && !r.height)) { r = { left: W / 2 - 160, top: H / 2 - 40, width: 320, height: 80, bottom: H / 2 + 40 }; }
      spot.style.left = (r.left - pad) + 'px'; spot.style.top = (r.top - pad) + 'px';
      spot.style.width = (r.width + 2 * pad) + 'px'; spot.style.height = (r.height + 2 * pad) + 'px';
      // card: fixed, below the target when it fits, above when not, inside (top-left) when the target is taller than the viewport
      var cw = Math.min(320, W - 32), ch = card.offsetHeight || 160, top, left = Math.max(16, Math.min(r.left, W - cw - 16));
      if (r.top + r.height + 12 + ch <= H - 16) top = r.top + r.height + 12;
      else if (r.top - 12 - ch >= 16) top = r.top - 12 - ch;
      else { top = Math.max(16, Math.min(r.top + 24, H - ch - 16)); left = Math.max(16, Math.min(r.left + 24, W - cw - 16)); }
      card.style.top = top + 'px'; card.style.left = left + 'px';
    }
    function show(n) {
      i = n; var st = STEPS[i];
      target = document.querySelector(st.target);
      titleEl.textContent = st.title; textEl.textContent = st.text; stepEl.textContent = (i + 1) + '/' + STEPS.length;
      next.textContent = i === STEPS.length - 1 ? 'Bitti' : 'İleri';
      if (target && target.scrollIntoView) {
        var tall = target.getBoundingClientRect().height > root.innerHeight * 0.6, hdr = document.querySelector('.app-header');
        target.scrollIntoView({ block: tall ? 'start' : 'center', inline: 'nearest' });
        if (tall) root.scrollBy(0, -((hdr ? hdr.offsetHeight : 0) + 16));
      }
      place(); root.requestAnimationFrame(place);
      next.focus();
    }
    function close(done) {
      if (done) markDone();
      spot.remove(); active = null;
      root.removeEventListener('resize', place); root.removeEventListener('scroll', place, true); root.removeEventListener('hashchange', onHash);
    }
    function onHash() { if (root.NAV.parseHash(location.hash).route !== 'ozet') close(true); }
    next.addEventListener('click', function () { if (i === STEPS.length - 1) close(true); else show(i + 1); });
    skip.addEventListener('click', function () { close(true); });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(true); return; }
      if (e.key !== 'Tab') return;
      var f = [skip, next], first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    document.body.appendChild(spot);
    root.addEventListener('resize', place); root.addEventListener('scroll', place, true); root.addEventListener('hashchange', onHash);
    active = { close: close };
    show(0);
    return active;
  }
  /* called at the end of the Özet render; never during #/kurulum (Özet does not render there) */
  function maybeStart(ctx) { if (shouldStart() && !active) start(ctx); }
  root.TOUR = { KEY: KEY, STEPS: STEPS, shouldStart: shouldStart, start: start, maybeStart: maybeStart };
})(typeof self !== 'undefined' ? self : this);
