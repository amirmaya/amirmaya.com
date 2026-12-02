/* Rehber — how to read the panel (#nasil), the girdi → çıktı chain from RULES.CAUSAL (#zincir), one paragraph per module from
   PERSONAS.CONFIG desc + ROUTES[].guide (#moduller), FAQ (#sss) and "Turu tekrar başlat" (#rehber-tour). No new rule text:
   the chain and every rule link come from the registry. FAQ is exported (root.REHBER_FAQ / module.exports) for the tests. */
(function (root) {
  var FAQ = [
    { q: 'Veri nereden geliyor?', a: 'Bu demo örnek veriyle çalışır. Her tablo SP-API’nin ilgili uç noktasının yanıt şeklinde üretildi; hangi uç nokta olduğu her kuralın “Kaynak” satırında ve her i düğmesinde yazar. Hiçbir yere istek gitmez.' },
    { q: 'Rakamlar canlı mı?', a: 'Hayır. Aylık rakamlar son tam ayı (Kasım 2026), anlık rakamlar 1 Aralık 2026 tarihli örnek kesiti gösterir. Her sayfanın başındaki tarih çipi hangi dönemi okuduğunu söyler.' },
    { q: 'Maliyetlerimi neden ben giriyorum?', a: 'Ürün maliyetin, kendi kargo ücretin ve sabit giderin Amazon’da yok; SP-API bunları bilmez. Girmezsen ürün maliyeti KDV hariç fiyatın belli bir yüzdesi olarak varsayılır ve kâr “tahmini” kalır. Maliyetlerim panelinden girersin.' },
    { q: 'Buy box nedir?', a: 'Ürün sayfasındaki “Sepete ekle” düğmesinin bağlı olduğu tekliftir; aynı ürünü satan birden çok satıcıdan biri alır. Fiyat, gönderim (Prime) ve satıcı metrikleri belirler. Kutu sende değilse reklam ve trafik rakibe satış yaptırır.' },
    { q: 'Trendyol / Hepsiburada anahtarım saklanıyor mu?', a: 'Hayır. Demo bağlantı ekranı anahtarı ve şifreyi hiç saklamaz; yalnızca satıcı veya mağaza kimliği ile bağlanma tarihi oturum süresince tutulur. Sekmeyi kapatınca silinir.' },
    { q: 'Rakip satıcının adı nasıl bulunuyor?', a: 'SP-API rakipleri yalnızca satıcı kimliğiyle verir. Mağaza adı, Amazon.com.tr’deki herkese açık satıcı profil sayfasından okunur; bu demoda örnek veridir. Profili olmayan rakipte “ad bulunamadı” yazar.', rule: 'BB-07' },
    { q: 'AI ne yapar, ne yapmaz?', a: 'Opsiyoneldir ve kendi anahtarınla çalışır. Ekrandaki rakamları ve kuralları sana anlatır, soru cevaplar. Rakam üretmez, kural değiştirmez; her sayı kural motorundan gelir.' },
    { q: 'Kurulumu nasıl değiştiririm?', a: 'Üstteki “Kurulumu değiştir” düğmesi altı adımın özetini açar; her adımın yanındaki “Düzenle” o adıma götürür. Atladığın adımlar Özet’te gri satır olarak bekler.' },
    { q: 'Modülleri nasıl açıp kapatırım?', a: 'Üstteki “Modüller” düğmesinden. Anketi tekrar yaparsan sana uyan modüller seçilir; tek tek açıp kapatabilirsin. Özet, P&L, Simülatör ve Kurallar her zaman açıktır.' },
    { q: 'Neden koyu görünüm?', a: 'Panel tek bir görünümle gelir: siyah zemin, büyük rakamlar, ince çizgiler. Renk yalnızca puanlanan şeylerde anlam taşır: yeşil sağlıklı, sarı izle, kırmızı aksiyon gerekli; mavi bağlantı ve düğmedir.' },
    { q: 'Metrik etkisi ne gösterir?', a: 'Son 90 günün günlük serisini: ciro, adet, oturum, dönüşüm, buy box, seçki, deal ve reklam. Olay işaretleri hangi gün ne olduğunu, köprü ciro farkının adetten mi fiyattan mı geldiğini, korelasyon matrisi metriklerin birlikte hareketini gösterir; nedensellik değil.', rule: 'MET-03' }
  ];
  var ZONES = [['pos', 'Sağlıklı', 'hedefte veya eşiğin iyi tarafında; bir şey yapman gerekmez'], ['warn', 'İzle', 'hedefe yakın; küçük bir düzeltme yeter'], ['neg', 'Aksiyon gerekli', 'eşiğin kötü tarafında; satırda ne yapman gerektiği yazar']];
  /* 'STK-01…13' → ['STK-01', …, 'STK-13']; plain ids pass through */
  function expandIds(text) {
    return String(text || '').split(', ').map(function (t) { return t.trim(); }).filter(Boolean).reduce(function (out, t) {
      var m = /^([A-Z]+-)(\d+)…(\d+)$/.exec(t);
      if (!m) { out.push(t); return out; }
      for (var i = +m[2]; i <= +m[3]; i++) out.push(m[1] + (i < 10 ? '0' + i : String(i)));
      return out;
    }, []);
  }
  function render(el, ctx) {
    var h = root.DOM.h, U = root.UI, R = ctx.R, F = ctx.F, P = ctx.P, PS = root.PERSONAS.CONFIG.modules, ROUTES = root.NAV.ROUTES;
    U.pageHead(el, { title: 'Rehber', what: 'Paneli nasıl okuyacağın, hangi girdinin hangi çıktıyı değiştirdiği ve her modülün ne yaptığı. Tek sayfa; takıldığında buraya dön.',
      range: F.date(P.TODAY) + ' · anlık', right: h('button.btn', { type: 'button', id: 'rehber-tour', onclick: function () {
        try { root.localStorage.removeItem('spdemo.tour.v1'); } catch (e) {}
        ctx.go('#/ozet');
      } }, 'Turu tekrar başlat') });
    el.appendChild(h('nav.guide-toc', { 'aria-label': 'Rehber bölümleri' }, [['nasil', 'Paneli nasıl okurum'], ['zincir', 'Girdi → çıktı zinciri'], ['moduller', 'Modül modül'], ['sss', 'Sık sorulanlar']].map(function (t) {
      return h('a.chip', { href: '#/rehber#' + t[0] }, t[1]);
    })));
    // ---------- #nasil
    var nasil = h('section.section.guide-sec', { id: 'nasil' }, h('div.section-head', null, h('h2', null, 'Paneli nasıl okurum')));
    nasil.appendChild(h('div.card', null,
      h('div.card-cap', null, 'Renkler yalnızca puanlanan şeylerde'),
      h('ul.guide-list', null, ZONES.map(function (z) { return h('li', null, h('span', { class: 'chip ' + z[0] }, z[1]), h('span', null, z[2] + '.')); })),
      h('p.faint.small', null, 'Mavi renk yalnızca bağlantı ve aksiyon düğmelerindedir; bir durumu anlatmaz.')));
    nasil.appendChild(h('div.card', null,
      h('div.card-cap', null, 'Her rakamın yanındaki i'),
      h('p', null, 'Rakamın yanındaki yuvarlak ', U.info('PNL-13'), ' düğmesi o rakamın ne olduğunu, hangi SP-API uç noktasından geldiğini ve eşiğini bir cümleyle söyler; “Kuralın tamamı” bağlantısı formülün yazdığı ',
        h('a', { href: '#/kurallar' }, 'Kurallar'), ' sayfasına götürür. Klavyeyle: Tab ile düğmeye gel, Enter aç, Esc kapat.'),
      h('p', null, '“Örnek veri” etiketi bu demoda her kaynağın önünde durur: rakam gerçek bir hesaptan değil, dokümandaki yanıt şeklinde üretilmiş örnek veriden gelir.')));
    nasil.appendChild(h('div.card', null,
      h('div.card-cap', null, 'Tarih çipi'),
      h('p', null, 'Her sayfanın başındaki çip hangi dönemi okuduğunu söyler: ', h('span.range-chip', null, F.monthName(P.MONTH) + ' · son tam ay'), ' aylık rakamlar için, ',
        h('span.range-chip', null, F.date(P.TODAY) + ' · anlık'), ' stok, listing ve pazaryeri gibi anlık kesitler için. Özet son tam ayı bir önceki ayla karşılaştırır.')));
    el.appendChild(nasil);
    // ---------- #zincir (RULES.CAUSAL, no new text)
    var zincir = h('section.section.guide-sec', { id: 'zincir' }, h('div.section-head', null, h('h2', null, 'Girdi → çıktı zinciri'), h('span.meta', null, 'ciro bir çıktıdır; sen yalnızca girdileri değiştirebilirsin')));
    zincir.appendChild(h('div.card', null, R.CAUSAL.map(function (c) {
      var ids = String(c.kural).split(', ');
      return h('div.causal-row', null,
        h('div', null, h('span.k', null, 'Girdi'), c.girdi),
        h('div', null, h('span.k', null, 'Mekanizma'), c.mekanizma),
        h('div', null, h('span.k', null, 'Çıktı'), c.cikti),
        h('div.rules', null, h('span.k', null, 'Kural'), ids.map(function (t) {
          var first = expandIds(t)[0], r = R.rule(first);
          return h('a', { href: '#/kurallar#' + first, title: r ? r.title : first }, t);
        })));
    })));
    el.appendChild(zincir);
    // ---------- #moduller (nav order; desc from PERSONAS, guide from ROUTES)
    var mods = h('section.section.guide-sec', { id: 'moduller' }, h('div.section-head', null, h('h2', null, 'Modül modül'), h('span.meta', null, 'önce neye bakarsın, sonra ne yaparsın')));
    var card = h('div.card');
    ROUTES.filter(function (r) { return !r.hidden; }).forEach(function (r) {
      var cfg = PS[r.id], on = root.MODULES.isEnabled(r.id);
      card.appendChild(h('div.guide-mod', { 'data-module': r.id },
        h('div.t', null, on ? h('a', { href: '#/' + r.id }, r.label) : h('span', null, r.label), on ? null : h('span.chip', null, 'şu an kapalı')),
        h('div', null, cfg && cfg.desc ? h('p.d', null, cfg.desc) : null, h('p', null, r.guide || ''))));
    });
    mods.appendChild(card);
    el.appendChild(mods);
    // ---------- #sss
    var sss = h('section.section.guide-sec', { id: 'sss' }, h('div.section-head', null, h('h2', null, 'Sık sorulanlar')));
    sss.appendChild(h('div.card', null, h('dl.guide-faq', null, FAQ.map(function (f) {
      return [h('dt', null, f.q), h('dd', null, f.a, f.rule ? [' ', h('a', { href: '#/kurallar#' + f.rule }, 'Kural ' + f.rule)] : null)];
    }))));
    el.appendChild(sss);
  }
  var X = { FAQ: FAQ, expandIds: expandIds };
  if (typeof module === 'object' && module.exports) module.exports = X;
  else { root.REHBER_FAQ = FAQ; root.REHBER = X; root.PAGES = root.PAGES || {}; root.PAGES.rehber = { render: render }; }
})(typeof self !== 'undefined' ? self : this);
