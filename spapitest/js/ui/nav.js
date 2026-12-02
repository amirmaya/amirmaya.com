/* Module registry + left nav. Every page is one entry: id (= route and PAGES key), label (nav), title (document title), core.
   core entries are always on; the others are self-contained modules that can be switched off with MODULES.setEnabled(id, false)
   (a later persona survey / toggle step sets these flags; until then every module is on). A disabled module disappears from the
   nav and its route falls back to Özet. hidden: true routes stay reachable but never render in the nav or the Modüller panel;
   foot: true routes sit in the nav's foot block (Rehber · Kurallar · Ayarlar) under the five persona groups.
   guide: one short paragraph per visible route (what to look at first, what to do) — rendered on the Rehber page. */
(function (root) {
  var h = root.DOM ? root.DOM.h : null;   // absent under node (tests load ROUTES only)
  var ROUTES = [
    { id: 'ozet', label: 'Özet', title: 'Özet', core: true,
      guide: 'Önce üç halkaya bak: net marj hedefin neresinde, kutu kimde, kaç ürün hedefte. Sonra “Nerede para kaybediyorum?” listesinin ilk satırını aç; en büyük sızıntı oradadır. Her modül kartı kendi sayfasına gider.' },
    { id: 'metrik', label: 'Metrik etkisi', title: 'Metrik etkisi',
      guide: 'Önce 30 günlük çizgiye ve üstündeki olay işaretlerine bak: deal, fiyat, stok, buy box olayları nerede, ciro orada ne yaptı. Sonra GMS köprüsü: fark adetten mi fiyattan mı geldi; adet farkı trafikten mi dönüşümden mi. Sürücü tablosu her metriğin farkını ve arkasındaki 3 ürünü verir; korelasyon matrisi birlikte hareketi gösterir, neden değil.' },
    { id: 'pnl', label: 'Aylık P&L', title: 'Aylık P&L',
      guide: 'Önce ₺100’lük satıştan cebine kalanı oku; hangi satır en çok götürüyorsa ona odaklan. Komisyon ve FBA ücreti kategoriye bağlıdır, reklam ve ürün maliyeti senin elindedir. Hesabına yatan tutar ile mutabakat en altta.' },
    { id: 'marj', label: 'Ürün marjı', title: 'Ürün marjı',
      guide: 'Zararına satılan ürün sayısından başla; her satırda “ne yapmalı” yazar. Varsayılan maliyetli ürünlerde önce kendi maliyetini gir, yoksa marj tahminidir. Hedefe yakın ürünlerde küçük fiyat değişikliği yeter.' },
    { id: 'simulator', label: 'Fiyat simülatörü', title: 'Fiyat simülatörü',
      guide: 'Bir ürün seç, fiyatı kaydır: komisyon, birim marj, buy box ve aylık kâr anında değişir. Deal ve kupon marjdan yer, reklam adet getirir; dördünü birlikte dene. Sonuç kural motorundan gelir, tahmin değil varsayım tablosudur.' },
    { id: 'stok', label: 'Stok (FBA)', title: 'Stok (FBA)',
      guide: 'Kırmızı bantlı ürünler 14 gün içinde bitiyor; önce onları gönder. Gönderilecek adet satış hızından hesaplanır. Yaşlanan ve askıdaki stok depolama ücreti yakar; sekmelerde ayrı ayrı listelenir.' },
    { id: 'fbaiz', label: 'FBA stok izi', title: 'FBA stok izi',
      guide: 'Önce “Tazminat talebi aç” listesine bak: bekleme süresi dolmuş, tazmini gelmemiş kayıp adetler orada. Sonra SKU zaman çizelgesinde kaybın hangi depoda ve ne zaman olduğunu, bulundu mu, tazmin edildi mi gör. Gelen sevkiyatta fark listesi eksik teslim alınan adetleri gösterir.' },
    { id: 'reklam', label: 'Reklam', title: 'Reklam',
      guide: 'Boşa giden harcamaya bak: kutusu rakipte, stoğu bitmiş veya listingi bastırılmış ürüne giden bütçe satış getirmez. O bütçeyi kaydırma önerisindeki ürünlere taşı. Reklam verisi Ads API’den gelir ve ayrı yetki ister.' },
    { id: 'buybox', label: 'Buy box & rakipler', title: 'Buy box & rakipler',
      guide: 'Kutu payı %80’in altındaki ürünlerden başla; rakip tablosunda kim kazanıyor ve hangi fiyatla görürsün. Mağaza adı herkese açık profil sayfasından okunur, bulunamayınca satıcı kimliği kalır. Fiyat savaşı uyarısı varsa Simülatörde dene.' },
    { id: 'kanal', label: 'Kanal & Prime', title: 'Kanal & Prime',
      guide: 'Prime payına bak: FBA ve Seller Flex teklifleri Prime rozeti taşır, MFN taşımaz. “Prime’a taşı” listesi MFN’de iyi satan ürünleri gösterir; oradan başla. Dönüşüm farkı Prime ile Prime dışı arasında ölçülür.' },
    { id: 'deal', label: 'Deal & kupon', title: 'Deal & kupon',
      guide: 'Bastırılmış deal varsa gereken fiyat yanında yazar; önce onu düzelt. Biten deal’ler için yenisini planla. Kupon maliyeti marjdan düşer; deal fiyatında zarara dönen ürünler Ürün marjı sayfasında işaretlidir.' },
    { id: 'listing', label: 'Listing & varyasyon', title: 'Listing & varyasyon',
      guide: 'Bastırılmış listingler aramada görünmez; düzeltme listesini CSV olarak indir ve eksik görsel veya özelliği tamamla. Bozuk varyasyonlarda müşteri bedeni seçemez. Askıdaki stok depoda bekler, satılmaz.' },
    { id: 'varyasyon', label: 'Varyasyon sağlığı', title: 'Varyasyon sağlığı',
      guide: 'Kırık aile sayısından başla; her aile kartında ebeveyn ve bedenler çiplerle (bağlı, kopuk, yetim, uyumsuz) listelenir. Altındaki tek satır düzeltmeyi uygula: parent_sku ve variation_theme gönder ya da uyuşmayan özelliği düzelt. Etki ₺ etkilenen bedenlerin Kasım satışıdır.' },
    { id: 'hatalar', label: 'Listeleme hataları', title: 'Listeleme hataları',
      guide: 'Komisyon kaybı ₺ en üstte: yanlış ürün tipindeki ürün her satışta fazla komisyon öder, önce onu düzelt. Sonra eksik zorunlu özellikler (filtrede çıkmıyor), görsel ve başlık kuralları, aynı barkodlu çift listingler. Her satırda tek satır düzeltme ve nerede para kaybettirdiği yazar.' },
    { id: 'saglik', label: 'İade & hesap sağlığı', title: 'İade & hesap sağlığı',
      guide: 'Hesap durumu ve eşik dışı metriklerden başla; geç gönderim ve iptal kutu payını düşürür. İade oranı yüksek ürünlerde nedenlere bak: beden iadesi listing sorunudur, hasar paketleme sorunudur.' },
    { id: 'aksiyonlar', label: 'Aksiyon geçmişi', title: 'Aksiyon geçmişi',
      guide: 'Bir aksiyonu uyguladığında “Uygulandı” işaretle: o anki metrik kaydedilir, sonraki veri yenilemesinde sonrasıyla karşılaştırılır. Liste bu tarayıcıda saklanır; SP-API’den gelmez.' },
    { id: 'pazarbaglanti', label: 'Pazaryeri bağlantısı', title: 'Pazaryeri bağlantısı', hidden: true },   // → #/ayarlar?tab=baglantilar
    { id: 'pazarstok', label: 'Pazaryeri stok', title: 'Pazaryeri stok karşılaştırma',
      guide: 'Önce “Amazon’da 0, başka kanalda var” kartlarına bak: o stoğu Amazon’a taşıyabilirsin. Birleşik stok günü üç kanalın stoğunu toplam hıza böler. Eşleşmeyen ürünleri Ayarlar → Bağlantılar’da elle eşleştir.' },
    { id: 'pazarkar', label: 'Pazaryeri kârlılık', title: 'Pazaryeri kârlılık karşılaştırma',
      guide: 'Aynı ürünün platform başına adet kârını karşılaştır; en kârlı kanal her satırda işaretli. Komisyon ve kargo platforma göre değişir, ürün maliyetin hepsinde aynıdır. Hedef rengi Ürün marjı sayfasıyla aynı mantıkta.' },
    { id: 'pazarfiyat', label: 'Pazaryeri fiyat', title: 'Pazaryeri fiyat karşılaştırma',
      guide: 'Bayraklı ürünlerden başla: Amazon fiyatın kendi diğer mağazandan belirgin yüksekse Amazon’un fiyat rekabeti kuralı bunu görür. Fiyatı Simülatörde dene, sonra düzelt. Aynı fiyat ve Amazon en ucuz listeleri sağlıklı taraftır.' },
    { id: 'rehber', label: 'Rehber', title: 'Rehber', core: true, foot: true,
      guide: 'Paneli nasıl okuyacağını, girdi → çıktı zincirini ve her modülün ne yaptığını anlatır. Takıldığında sık sorulan sorulara bak; turu buradan tekrar başlatabilirsin.' },
    { id: 'kurallar', label: 'Kurallar', title: 'Kurallar', core: true, foot: true,
      guide: 'Ekrandaki her rakamın kuralı burada: formül, eşik ve kaynak uç noktası. Bir rakamın yanındaki i düğmesi seni ilgili kurala getirir. Kurallar sabittir, aynı veriyle aynı sonucu verir.' },
    { id: 'ayarlar', label: 'Ayarlar', title: 'Ayarlar', core: true, foot: true,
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
  function item(r, active) { return h('a', { class: 'nav-item' + (r.id === active ? ' active' : ''), href: '#/' + r.id, 'data-route': r.id }, r.label); }
  function renderNav(el, active) {
    root.DOM.clear(el);
    var cfg = root.PERSONAS.CONFIG.modules, on = MODULES.enabled().filter(function (r) { return !r.hidden; });
    GROUPS.forEach(function (g) {
      var rs = on.filter(function (r) { return !r.foot && cfg[r.id] && g.ids.indexOf(cfg[r.id].group) >= 0; });
      if (!rs.length) return;
      el.appendChild(h('div.nav-group-t', null, g.label));
      rs.forEach(function (r) { el.appendChild(item(r, active)); });
    });
    el.appendChild(h('div.nav-foot-block', null, on.filter(function (r) { return r.foot; }).map(function (r) { return item(r, active); })));
    el.appendChild(h('div.nav-foot', null, 'Örnek veri. Rakamları kural motoru üretir; her “i” rakamın kuralını açıklar.'));
  }
  var X = { ROUTES: ROUTES, MODULES: MODULES, parseHash: parseHash, renderNav: renderNav };
  if (typeof module === 'object' && module.exports) module.exports = X; else { root.MODULES = MODULES; root.NAV = X; }
})(typeof self !== 'undefined' ? self : this);
