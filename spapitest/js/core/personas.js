/* Persona → module mapping (single config). Survey answers pre-select modules; the seller can still toggle any non-core module.
   Q1 brand: 'own' (kendi markam) | 'reseller' (başka markalar) | 'both'.  Q2 ship: subset of ['FBA', 'SF', 'MFN'].
   Q3 markets: subset of ['amazon', 'trendyol', 'hepsiburada'] — 'amazon' is always on; the pazaryeri modules need trendyol or hepsiburada. */
(function (root) {
  var CONFIG = {
    groups: [
      { id: 'temel', label: 'Temel', desc: 'Her satıcı için' },
      { id: 'marka', label: 'Marka', desc: 'Kendi markasını satanlar için' },
      { id: 'reseller', label: 'Reseller', desc: 'Başka markaların ürünlerini satanlar için' },
      { id: 'fba', label: 'FBA', desc: 'Stoğunu Amazon depolarına gönderenler için' },
      { id: 'sfmfn', label: 'SF / MFN', desc: 'Siparişleri kendi gönderenler için' },
      { id: 'pazaryeri', label: 'Pazaryeri karşılaştırma', desc: 'Trendyol veya Hepsiburada’da da satanlar için' }
    ],
    modules: {
      ozet: { group: 'temel', core: true, desc: 'Bu ay ne kazandın, nerede para kaybediyorsun, bugün ne yapmalısın.' },
      pnl: { group: 'temel', core: true, desc: 'Aylık kâr-zarar: komisyon, kargo, FBA, reklam, ürün maliyeti ve net marj.' },
      simulator: { group: 'temel', core: true, desc: 'Fiyat, deal, kupon veya reklam değişince marj, buy box ve aylık kâr.' },
      kurallar: { group: 'temel', core: true, desc: 'Ekrandaki her rakamın ve her nedenin kuralı.' },
      metrik: { group: 'temel', desc: 'Metriklerin 90 günlük hareketi, olay işaretli zaman çizelgesi, GMS köprüsü, sürücü tablosu ve korelasyon.' },
      marj: { group: 'temel', desc: 'Her üründe komisyon ve kargo sonrası adet başı marj.' },
      aksiyonlar: { group: 'temel', desc: 'Uyguladığın aksiyonların önce ve sonra karşılaştırması.' },
      listing: { group: 'marka', desc: 'Bastırılmış listingler, eksik görsel ve özellik, bozuk varyasyonlar.' },
      varyasyon: { group: 'temel', desc: 'Ürün aileleri: kopuk, yetim veya özelliği uyuşmayan bedenler; aile başına tek satır düzeltme ve etki ₺.' },
      hatalar: { group: 'temel', desc: 'Yanlış ürün tipi (fazla komisyon), eksik zorunlu özellik, görsel ve başlık kuralı, çift listing; para kaybı.' },
      reklam: { group: 'marka', desc: 'Sponsored Products harcaması, kutusuz veya stoksuz ürüne giden bütçe, kaydırma fırsatı.' },
      buybox: { group: 'reseller', desc: 'Ürünlerindeki diğer satıcılar, kutuyu kim alıyor, kazanma fiyatı, fiyat savaşı.' },
      deal: { group: 'reseller', desc: 'Deal ve kupon durumu, bastırılan deal için gereken fiyat, kupon maliyeti.' },
      kanal: { group: 'sfmfn', desc: 'FBA, Seller Flex ve MFN karışımı, Prime dönüşümü, Prime’a taşınacak ürünler.' },
      stok: { group: 'fba', desc: 'Stok bitiş tarihi, gönderilecek adet, sevkiyatlar, yaşlanan ve askıdaki stok, depolama ücreti.' },
      fbaiz: { group: 'fba', desc: 'Depodaki iz: gönderildi, teslim alındı, kayboldu, bulundu, tazmin edildi, geri çekildi; tazminat talebi listesi.' },
      saglik: { group: 'sfmfn', desc: 'Geç gönderim, iptal, takip numarası ve iade oranı; hangi ürünler sürüklüyor.' },
      pazarbaglanti: { group: 'pazaryeri', desc: 'Trendyol ve Hepsiburada hesabını bağla (demo); kaç ürünün eşleştiğini gör, kalanını elle eşle.' },
      pazarstok: { group: 'pazaryeri', desc: 'Aynı ürünün Amazon, Trendyol ve Hepsiburada stoğu; bir kanalda 0, diğerinde varsa söyler.' },
      pazarkar: { group: 'pazaryeri', desc: 'Aynı üründe platform başına adet kârı: fiyat, komisyon, kargo, platform bedeli, ürün maliyeti.' },
      pazarfiyat: { group: 'pazaryeri', desc: 'Aynı ürünün üç platformdaki fiyatı; Amazon en ucuz kendi kanalından pahalıysa bayrak.' }
    },
    defaultOn: ['metrik', 'marj', 'aksiyonlar', 'varyasyon', 'hatalar'],
    brand: {
      own: ['listing', 'buybox', 'reklam', 'deal'],          // listing kalitesi, listingdeki diğer satıcılar, reklam
      reseller: ['buybox', 'reklam', 'deal', 'kanal'],       // buy box rakipleri, kutusuz reklam uyarısı, fiyat rekabeti
      both: ['listing', 'buybox', 'reklam', 'deal', 'kanal']
    },
    ship: {
      FBA: ['stok', 'fbaiz'],         // stok bitişi, askıdaki / yaşlanan stok, depolama ücreti + depo hareketleri (kayıp, tazminat, removal)
      SF: ['stok', 'saglik'],         // SF stoğu (Stok özeti altında) + gönderim performansı
      MFN: ['saglik', 'kanal']        // gönderim performansı + Prime’a taşı
    },
    markets: {
      trendyol: ['pazarbaglanti', 'pazarstok', 'pazarkar', 'pazarfiyat'],
      hepsiburada: ['pazarbaglanti', 'pazarstok', 'pazarkar', 'pazarfiyat']
    },
    MARKETS: ['amazon', 'trendyol', 'hepsiburada']
  };
  function coreIds() { return Object.keys(CONFIG.modules).filter(function (k) { return CONFIG.modules[k].core; }); }
  /* answers: {brand, ship[]} or null (survey skipped → everything on) */
  function modulesFor(answers) {
    var on = {};
    if (!answers) { Object.keys(CONFIG.modules).forEach(function (k) { on[k] = true; }); return on; }
    coreIds().concat(CONFIG.defaultOn).forEach(function (k) { on[k] = true; });
    (CONFIG.brand[answers.brand] || []).forEach(function (k) { on[k] = true; });
    (answers.ship || []).forEach(function (c) { (CONFIG.ship[c] || []).forEach(function (k) { on[k] = true; }); });
    (answers.markets || []).forEach(function (c) { (CONFIG.markets[c] || []).forEach(function (k) { on[k] = true; }); });
    return on;
  }
  /* platforms the pazaryeri pages compare against Amazon: the survey's Q3 picks; skipped / unanswered → both */
  function platformsFor(state) {
    var all = CONFIG.MARKETS.filter(function (m) { return m !== 'amazon'; });
    if (!state || state.skipped || !state.answers || !state.answers.markets) return all;
    var picked = state.answers.markets.filter(function (m) { return m !== 'amazon'; });
    return picked.length ? picked : all;
  }
  /* state = {answers|null, skipped, overrides:{id: bool}} → enabled map */
  function enabledFor(state) {
    var on = modulesFor(state && !state.skipped ? state.answers : null);
    Object.keys((state && state.overrides) || {}).forEach(function (k) { if (CONFIG.modules[k] && !CONFIG.modules[k].core) on[k] = !!state.overrides[k]; });
    return on;
  }
  var KEY = 'spdemo.persona.v1';
  function load(storage) { if (!storage) return null; try { return JSON.parse(storage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function save(storage, state) { if (storage) storage.setItem(KEY, JSON.stringify(state)); }
  function clear(storage) { if (storage) storage.removeItem(KEY); }
  var X = { CONFIG: CONFIG, KEY: KEY, modulesFor: modulesFor, enabledFor: enabledFor, platformsFor: platformsFor, coreIds: coreIds, load: load, save: save, clear: clear };
  if (typeof module === 'object' && module.exports) module.exports = X; else root.PERSONAS = X;
})(typeof self !== 'undefined' ? self : this);
