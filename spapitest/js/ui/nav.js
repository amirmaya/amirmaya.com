/* Module registry + left nav. Every page is one entry: id (= route and PAGES key), label (nav), title (document title), core.
   core entries are always on; the others are self-contained modules that can be switched off with MODULES.setEnabled(id, false)
   (a later persona survey / toggle step sets these flags; until then every module is on). A disabled module disappears from the
   nav and its route falls back to Özet. hidden: true routes stay reachable but never render in the nav or the Modüller panel;
   foot: true routes sit in the nav's foot block (Rehber · Kurallar · Ayarlar) under the five persona groups.
   guide: one short paragraph per visible route (what to look at first, what to do) — rendered as bullets on the Rehber page.
   v5: line = the one short line under the page title (≤ ~10 words); next = the page's one-line "Sonraki adım" (pages may override). */
(function (root) {
  var h = root.DOM ? root.DOM.h : null;   // absent under node (tests load ROUTES only)
  var ROUTES = [
    { id: 'ozet', label: 'Özet', title: 'Özet', line: 'Bu ay ne oldu, bugün ne yapmalı?', core: true,
      guide: 'Önce Net kâr ve üç halkaya bak: net marj, buy box, hedefteki ürün. Sonra “Bugün ne yapmalıyım?” listesinin ilk satırını aç. Trendyol veya Hepsiburada seçtiysen şerit Amazon ile yan yana fiyat, stok ve kârı gösterir.' },
    { id: 'metrik', label: 'Metrik etkisi', title: 'Metrik etkisi', line: 'Ciro neden değişti, gün gün.', next: { text: 'Farkın kâra etkisini gör.', label: 'Aylık P&L', href: '#/pnl' },
      guide: 'Önce 30 günlük çizgiye ve üstündeki olay işaretlerine bak: deal, fiyat, stok, buy box olayları nerede, ciro orada ne yaptı. Sonra GMS köprüsü: fark adetten mi fiyattan mı geldi; adet farkı trafikten mi dönüşümden mi. Sürücü tablosu her metriğin farkını ve arkasındaki 3 ürünü verir; korelasyon matrisi birlikte hareketi gösterir, neden değil.' },
    { id: 'pnl', label: 'Aylık P&L', title: 'Aylık P&L', line: '₺100 satıştan cebine kalan.', next: { text: 'En çok götüren ürünleri aç.', label: 'Ürün marjı', href: '#/marj' },
      guide: 'Önce ₺100’lük satıştan cebine kalanı oku; hangi satır en çok götürüyorsa ona odaklan. “Nerede para kaybediyorum?” en büyük sızıntıyı ilk sırada verir. Komisyon ve FBA ücreti kategoriye bağlıdır, reklam ve ürün maliyeti senin elindedir. Hesabına yatan tutar ile mutabakat en altta.' },
    { id: 'marj', label: 'Ürün marjı', title: 'Ürün marjı', line: 'Ürün başına bir satıştan kalan.', next: { text: 'Zarardaki ürünlerden başla.', label: 'Zarardakiler', href: '#/marj?f=neg' },
      guide: 'Zararına satılan ürün sayısından başla; her satırda “ne yapmalı” yazar. Varsayılan maliyetli ürünlerde önce kendi maliyetini gir, yoksa marj tahminidir. Hedefe yakın ürünlerde küçük fiyat değişikliği yeter.' },
    { id: 'simulator', label: 'Fiyat simülatörü', title: 'Fiyat simülatörü', line: 'Fiyatı kaydır, kârı anında gör.', next: { text: 'Fiyat tamam; stoğa bak.', label: 'Stok', href: '#/stok' },
      guide: 'Bir ürün seç, fiyatı kaydır: komisyon, birim marj, buy box ve aylık kâr anında değişir. Deal ve kupon marjdan yer, reklam adet getirir; dördünü birlikte dene. Sonuç kural motorundan gelir, tahmin değil varsayım tablosudur.' },
    { id: 'stok', label: 'Stok (FBA)', title: 'Stok (FBA)', line: 'Ne zaman, ne kadar göndermeli?', next: { text: 'Bitmek üzere olanları gönder.', label: 'Gönderim listesi', href: '#/stok?tab=replenish' },
      guide: 'Kırmızı bantlı ürünler 14 gün içinde bitiyor; önce onları gönder. Gönderilecek adet satış hızından hesaplanır. Yaşlanan ve askıdaki stok depolama ücreti yakar; sekmelerde ayrı ayrı listelenir.' },
    { id: 'fbaiz', label: 'FBA stok izi', title: 'FBA stok izi', line: 'Kaybolan adetler ve tazminat.', next: { text: 'Süresi dolan kayıplar için talep aç.', label: 'Tazminat listesi', href: '#/fbaiz#fbz-claims' },
      guide: 'Önce “Tazminat talebi aç” listesine bak: bekleme süresi dolmuş, tazmini gelmemiş kayıp adetler orada. Sonra SKU zaman çizelgesinde kaybın hangi depoda ve ne zaman olduğunu, bulundu mu, tazmin edildi mi gör. Gelen sevkiyatta fark listesi eksik teslim alınan adetleri gösterir.' },
    { id: 'reklam', label: 'Reklam', title: 'Reklam', line: 'Reklam parası nereye gidiyor?', next: { text: 'Boşa gideni kazanan ürüne kaydır.', label: 'Boşa gidenler', href: '#/reklam#ads-waste' },
      guide: 'Boşa giden harcamaya bak: kutusu rakipte, stoğu bitmiş veya listingi bastırılmış ürüne giden bütçe satış getirmez. O bütçeyi kaydırma önerisindeki ürünlere taşı. Reklam verisi Ads API’den gelir ve ayrı yetki ister.' },
    { id: 'buybox', label: 'Buy box & rakipler', title: 'Buy box & rakipler', line: 'Sepete ekle düğmesi kimde?', next: { text: 'Kaybedilen kutuyu fiyatla geri al.', label: 'Simülatör', href: '#/simulator' },
      guide: 'Kutu payı %80’in altındaki ürünlerden başla; rakip tablosunda kim kazanıyor ve hangi fiyatla görürsün. Mağaza adı herkese açık profil sayfasından okunur, bulunamayınca satıcı kimliği kalır. Fiyat savaşı uyarısı varsa Simülatörde dene.' },
    { id: 'kanal', label: 'Kanal & Prime', title: 'Kanal & Prime', line: 'FBA, Seller Flex, MFN ve Prime.', next: { text: 'Prime rozeti satışı artırır; stoğu kontrol et.', label: 'Stok', href: '#/stok' },
      guide: 'Prime payına bak: FBA ve Seller Flex teklifleri Prime rozeti taşır, MFN taşımaz. “Prime’a taşı” listesi MFN’de iyi satan ürünleri gösterir; oradan başla. Dönüşüm farkı Prime ile Prime dışı arasında ölçülür.' },
    { id: 'deal', label: 'Deal & kupon', title: 'Deal & kupon', line: 'Deal ve kuponların durumu.', next: { text: 'Bastırılmış deal’i düzelt.', label: 'Bastırılanlar', href: '#/deal#deal-suppressed' },
      guide: 'Bastırılmış deal varsa gereken fiyat yanında yazar; önce onu düzelt. Biten deal’ler için yenisini planla. Kupon maliyeti marjdan düşer; deal fiyatında zarara dönen ürünler Ürün marjı sayfasında işaretlidir.' },
    { id: 'listing', label: 'Listing & varyasyon', title: 'Listing & varyasyon', line: 'Aramada görünmeyen ve bozuk listingler.', next: { text: 'Kırık beden ailelerine bak.', label: 'Varyasyon', href: '#/varyasyon' },
      guide: 'Bastırılmış listingler aramada görünmez; düzeltme listesini CSV olarak indir ve eksik görsel veya özelliği tamamla. Bozuk varyasyonlarda müşteri bedeni seçemez. Askıdaki stok depoda bekler, satılmaz.' },
    { id: 'varyasyon', label: 'Varyasyon sağlığı', title: 'Varyasyon sağlığı', line: 'Kırık beden aileleri.', next: { text: 'Listeleme hatalarına geç.', label: 'Hatalar', href: '#/hatalar' },
      guide: 'Kırık aile sayısından başla; her aile kartında ebeveyn ve bedenler çiplerle (bağlı, kopuk, yetim, uyumsuz) listelenir. Altındaki tek satır düzeltmeyi uygula: parent_sku ve variation_theme gönder ya da uyuşmayan özelliği düzelt. Etki ₺ etkilenen bedenlerin Kasım satışıdır.' },
    { id: 'hatalar', label: 'Listeleme hataları', title: 'Listeleme hataları', line: 'Para kaybettiren listeleme hataları.', next: { text: 'En pahalı hatadan başla.', label: 'Hata listesi', href: '#/hatalar#hat-rows' },
      guide: 'Komisyon kaybı ₺ en üstte: yanlış ürün tipindeki ürün her satışta fazla komisyon öder, önce onu düzelt. Sonra eksik zorunlu özellikler (filtrede çıkmıyor), görsel ve başlık kuralları, aynı barkodlu çift listingler. Her satırda tek satır düzeltme ve nerede para kaybettirdiği yazar.' },
    { id: 'saglik', label: 'İade & hesap sağlığı', title: 'İade & hesap sağlığı', line: 'İade oranı ve hesap sağlığı.', next: { text: 'Çok iade edilen ürüne bak.', label: 'İadeler', href: '#/saglik#rt-high' },
      guide: 'Hesap durumu ve eşik dışı metriklerden başla; geç gönderim ve iptal kutu payını düşürür. İade oranı yüksek ürünlerde nedenlere bak: beden iadesi listing sorunudur, hasar paketleme sorunudur.' },
    { id: 'aksiyonlar', label: 'Aksiyon geçmişi', title: 'Aksiyon geçmişi', line: 'Uyguladıkların: önce ve sonra.', next: { text: 'Özet’ten yeni bir iş seç.', label: 'Özet', href: '#/ozet' },
      guide: 'Bir aksiyonu uyguladığında “Uygulandı” işaretle: o anki metrik kaydedilir, sonraki veri yenilemesinde sonrasıyla karşılaştırılır. Liste bu tarayıcıda saklanır; SP-API’den gelmez.' },
    { id: 'pazarbaglanti', label: 'Pazaryeri bağlantısı', title: 'Pazaryeri bağlantısı', hidden: true },   // → #/ayarlar?tab=baglantilar
    { id: 'pazarstok', label: 'Pazaryeri stok', title: 'Pazaryeri stok karşılaştırma', line: 'Aynı ürün, her mağazada stok.',
      guide: 'Önce “Amazon’da 0, başka kanalda var” kartlarına bak: o stoğu Amazon’a taşıyabilirsin. Birleşik stok günü üç kanalın stoğunu toplam hıza böler. Eşleşmeyen ürünleri Ayarlar → Bağlantılar’da elle eşleştir.' },
    { id: 'pazarkar', label: 'Pazaryeri kârlılık', title: 'Pazaryeri kârlılık karşılaştırma', line: 'Aynı ürün, her mağazada kâr.',
      guide: 'Aynı ürünün platform başına adet kârını karşılaştır; en kârlı kanal her satırda işaretli. Komisyon ve kargo platforma göre değişir, ürün maliyetin hepsinde aynıdır. Hedef rengi Ürün marjı sayfasıyla aynı mantıkta.' },
    { id: 'pazarfiyat', label: 'Pazaryeri fiyat', title: 'Pazaryeri fiyat karşılaştırma', line: 'Aynı ürün, her mağazada fiyat.',
      guide: 'Bayraklı ürünlerden başla: Amazon fiyatın kendi diğer mağazandan belirgin yüksekse Amazon’un fiyat rekabeti kuralı bunu görür. Fiyatı Simülatörde dene, sonra düzelt. Aynı fiyat ve Amazon en ucuz listeleri sağlıklı taraftır.' },
    { id: 'rehber', label: 'Rehber', title: 'Rehber', line: 'Kısa kullanım rehberi.', next: { text: 'Özet’e dön, ilk işi yap.', label: 'Özet', href: '#/ozet' }, core: true, foot: true,
      guide: 'Paneli nasıl okuyacağını, girdi → çıktı zincirini ve her modülün ne yaptığını anlatır. Takıldığında sık sorulan sorulara bak; turu buradan tekrar başlatabilirsin.' },
    { id: 'kurallar', label: 'Kurallar', title: 'Kurallar', line: 'Her rakamın formülü ve kaynağı.', next: { text: 'Bir rakamın i düğmesi seni buraya getirir.', label: 'Özet', href: '#/ozet' }, core: true, foot: true,
      guide: 'Ekrandaki her rakamın kuralı burada: formül, eşik ve kaynak uç noktası. Bir rakamın yanındaki i düğmesi seni ilgili kurala getirir. Kurallar sabittir, aynı veriyle aynı sonucu verir.' },
    { id: 'ayarlar', label: 'Ayarlar', title: 'Ayarlar', line: 'Bağlantılar, maliyetler, modüller.', next: { text: 'Maliyetini gir, kâr kesinleşsin.', label: 'Maliyet', href: '#/ayarlar?tab=maliyet' }, core: true, foot: true,
      guide: 'Bağlantılar sekmesinde Trendyol ve Hepsiburada bağlantısını ve eşleşme durumunu görürsün; eşleşmeyen ürünleri elle eşleştir. Maliyetlerim ve Modüller de buradan açılır.' },
    { id: 'kurulum', label: 'Kurulum', title: 'Kurulum', core: true, hidden: true }
  ];
  var disabled = {};
  var MODULES = {
    list: function () { return ROUTES.slice(); },
    get: function (id) { return ROUTES.filter(function (r) { return r.id === id; })[0] || null; },
    isEnabled: function (id) { var r = MODULES.get(id); return !!r && (r.core || !disabled[id]); },
    setEnabled: function (id, on) { var r = MODULES.get(id); if (r && !r.core) { if (on) delete disabled[id]; else disabled[id] = true; } },
    enabled: function () { return ROUTES.filter(function (r) { return MODULES.isEnabled(r.id); }); },
    /* href to a module page, or null when the module is switched off (callers then hide the link) */
    href: function (hash) { var id = (hash || '').replace(/^#\/?/, '').split(/[?#]/)[0]; return MODULES.isEnabled(id) ? hash : null; }
  };
  function parseHash(hash) {
    var s = (hash || '').replace(/^#\/?/, '');
    var anchor = null, i = s.indexOf('#');
    if (i >= 0) { anchor = s.slice(i + 1); s = s.slice(0, i); }
    var q = {}, j = s.indexOf('?');
    if (j >= 0) {
      s.slice(j + 1).split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); });
      s = s.slice(0, j);
    }
    var route = MODULES.isEnabled(s) ? s : 'ozet';
    return { route: route, query: q, anchor: anchor, known: route === s };
  }
  /* nav headings: PERSONAS groups in order; fba + sfmfn share one heading */
  var GROUPS = [
    { label: 'Temel', ids: ['temel'] }, { label: 'Marka', ids: ['marka'] }, { label: 'Reseller', ids: ['reseller'] },
    { label: 'FBA–SF', ids: ['fba', 'sfmfn'] }, { label: 'Pazaryeri', ids: ['pazaryeri'] }
  ];
  /* v5: a short primary list (most used pages; the three pazaryeri pages are ONE entry, joined by tabs on the pages) and every
     other enabled module behind "Diğer modüller" (a <details>, open when the active route is inside it). Nothing is removed. */
  var PRIMARY = [
    { id: 'ozet' },
    { id: 'pazarfiyat', label: 'Pazaryeri karşılaştır', also: ['pazarstok', 'pazarkar'] },
    { id: 'pnl' }, { id: 'marj' }, { id: 'stok' }, { id: 'simulator' }
  ];
  var IN_PRIMARY = {}; PRIMARY.forEach(function (p) { IN_PRIMARY[p.id] = true; (p.also || []).forEach(function (x) { IN_PRIMARY[x] = true; }); });
  function item(r, active, label, also) {
    var on = r.id === active || (also || []).indexOf(active) >= 0;
    return h('a', { class: 'nav-item' + (on ? ' active' : ''), href: '#/' + r.id, 'data-route': r.id }, label || r.label);
  }
  function renderNav(el, active) {
    root.DOM.clear(el);
    var cfg = root.PERSONAS.CONFIG.modules, on = MODULES.enabled().filter(function (r) { return !r.hidden; });
    var byId = {}; on.forEach(function (r) { byId[r.id] = r; });
    var prim = h('div.nav-primary');
    PRIMARY.forEach(function (p) {
      var r = byId[p.id] || (p.also || []).map(function (x) { return byId[x]; }).filter(Boolean)[0];
      if (r) prim.appendChild(item(r, active, p.label, [p.id].concat(p.also || [])));
    });
    el.appendChild(prim);
    var rest = on.filter(function (r) { return !r.foot && !IN_PRIMARY[r.id]; });
    if (rest.length) {
      var body = h('div.nav-more-body'), inside = false;
      GROUPS.forEach(function (g) {
        var rs = rest.filter(function (r) { return cfg[r.id] && g.ids.indexOf(cfg[r.id].group) >= 0; });
        if (!rs.length) return;
        body.appendChild(h('div.nav-group-t', null, g.label));
        rs.forEach(function (r) { if (r.id === active) inside = true; body.appendChild(item(r, active)); });
      });
      el.appendChild(h('details.nav-more', { id: 'nav-more', open: inside }, h('summary.nav-more-t', null, 'Diğer modüller', h('span.count', null, String(rest.length))), body));
    }
    el.appendChild(h('div.nav-foot-block', null, on.filter(function (r) { return r.foot; }).map(function (r) { return item(r, active); })));
  }
  var X = { ROUTES: ROUTES, MODULES: MODULES, parseHash: parseHash, renderNav: renderNav, PRIMARY: PRIMARY };
  if (typeof module === 'object' && module.exports) module.exports = X; else { root.MODULES = MODULES; root.NAV = X; }
})(typeof self !== 'undefined' ? self : this);
