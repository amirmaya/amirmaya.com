/* Engine parameters — single source. Kurallar prints these live.
   Values marked örnek/varsayım were accepted by the user on 2026-12-01 ("devam"). */
(function (root) {
  var P = {
    TODAY: '2026-12-01',
    MONTH: '2026-11',          // "bu ay" = son tam ay
    PREV_MONTH: '2026-10',
    DAYS_IN_MONTH: 30,
    // örnek oran — gerçek değer getMyFeesEstimate'ten gelir
    REFERRAL_RATE: { AYAKKABI: 0.15, GIYIM: 0.15, CANTA_AKSESUAR: 0.12 },
    FBA_FEE: { KUCUK: 42, STANDART: 58, BUYUK: 79 },
    DEFAULT_TIER_BY_CATEGORY: { AYAKKABI: 'STANDART', GIYIM: 'KUCUK', CANTA_AKSESUAR: 'KUCUK' }, // FBA'ya taşıma tahmini için
    KDV_RATE: { AYAKKABI: 0.10, GIYIM: 0.10, CANTA_AKSESUAR: 0.20 },
    PRODUCT_TYPE_CATEGORY: {
      SHOES: 'AYAKKABI', BOOT: 'AYAKKABI',
      SHIRT: 'GIYIM', PANTS: 'GIYIM', SHORTS: 'GIYIM', COAT: 'GIYIM', SWEATSHIRT: 'GIYIM', VEST: 'GIYIM'
    },
    DEFAULT_CATEGORY: 'CANTA_AKSESUAR',
    // satıcı girdisi varsayılanları
    DEFAULT_COGS_PCT: 0.45,
    SHIPPING: { MFN: 85, SF: 65 },
    FIXED_MONTHLY: 0,
    // stok
    COVER_RED: 14, COVER_AMBER_LOW: 30, COVER_GREEN_HIGH: 60, TARGET_COVER: 45, ADS_THROTTLE_COVER: 7,
    OOS_HORIZON: 14, RANK_RECOVERY_DAYS: 14, RANK_RECOVERY_SHARE: 0.5,
    CORR_MIN_N: 14,                      // MET-07: minimum pairwise-complete daily changes for a Pearson r
    EXCESS_DAYS: 90,
    // buy box
    BB_LOST_THRESHOLD: 0.80,
    BB_SHARE_WHEN_WON: 0.95,     // simülatör: kaybedilen kutu fiyatla geri alınınca beklenen pay (varsayım)
    BB_SHARE_WHEN_LOST: 0.10,    // simülatör: kazanılan kutu fiyatla kaybedilince kalan pay (varsayım)
    LOST_BB_CONVERSION: 0.25,    // kutu rakipteyken dönüşüm çarpanı
    // kanal
    PRIME_FALLBACK_MULTIPLIER: 2.0, PRIME_MIN_SESSIONS: 500,
    // simülatör talep modeli (varsayım)
    ELASTICITY: 1.5,
    DEAL_BADGE_PRIME: 1.30, DEAL_BADGE_MFN: 1.10, COUPON_BADGE: 1.10,
    COUPON_REDEEM_SHARE: 0.30,   // kendi verisi yoksa
    // deal (varsayım — TR kuralı dokümanda yok)
    DEAL_MIN_DISCOUNT_VS_WAS: 0.15,
    // iade
    REFUND_ADMIN_SHARE: 0.20,
    // reklam
    ADS_LOW_CTR_SHARE: 0.5, ADS_LOW_CTR_MIN_IMPR: 3000,
    ADS_LOW_CVR_SHARE: 0.5, ADS_LOW_CVR_MIN_CLICKS: 100,
    ADS_PRIORITY: ['ADS-04', 'ADS-02', 'ADS-01', 'ADS-03', 'ADS-05', 'ADS-06'],
    // aksiyon listesi
    ACTIONS_ON_LANDING: 8, ACTIONS_MAX_PER_RULE: 2,
    // faz 2 modülleri
    INBOUND_OVERDUE_DAYS: 14,
    STORAGE_FEE_DAY: 7,           // ServiceFeeEvent tarih taşımaz: depolama ücreti ayın bu gününe yazılır (settlement mutabakatı)
    TREND_UP: 1.2, TREND_DOWN: 0.8, MOVER_MIN_V30: 0.3,
    PRICE_WAR_DAYS: 7, PRICE_WAR_MIN_EVENTS: 3, PRICE_WAR_DROP: 0.05,
    DEAL_ENDING_DAYS: 2,
    COUPON_COST_WARN: 0.5,        // kupon maliyeti / kupon öncesi birim marj
    RT_WINDOW_MONTHS: 2, RT_MIN_RETURNS: 8, RT_HIGH_MULT: 2, RT_SIZE_REASONS: ['TOO_SMALL', 'TOO_LARGE'],
    HL_DRIVER_TOP: 10,
    // vergiler — örnek oranlar; satıcı muhasebecisiyle kontrol etmeli (Maliyetlerim’den değiştirilir)
    INVOICE_KDV_RATE: 0.20,       // Amazon ücret, reklam ve kargo faturalarındaki KDV (fatura tutarının içinde kabul edilir, indirilebilir)
    STOPAJ_RATE: 0.01,            // e-ticaret stopajı: pazar yerinin ödemeden kestiği vergi, KDV hariç satış üzerinden
    TAX_NOTE: 'Oranlar örnektir; kendi durumunu muhasebecinle kontrol et.',
    // ürün maliyeti varsayılanları (örnek değer)
    DEFAULT_PACK: { AYAKKABI: 12, GIYIM: 4, CANTA_AKSESUAR: 5 },   // ambalaj ₺ / adet
    // kârlılık hedefi
    TARGET_MARGIN: 0.15,          // net kâr / KDV hariç satış fiyatı
    SB_LOW_ROAS_SHARE: 0.5,       // SB kampanyası verimli SP kovasının ROAS'ının bu payının altındaysa
    // pazaryeri karşılaştırma (Trendyol / Hepsiburada)
    PARITY_FLAG_PCT: 0.05,        // Amazon fiyatı en ucuz kendi kanalının bu kadar üstündeyse bayrak
    PARITY_EQUAL_TOL: 0.01,       // bu farkın altı 'aynı fiyat' sayılır
    PLATFORM_VELOCITY_DAYS: 30,   // platform hızı = son 30 günün satış satırı / 30
    // FEAT-005 — Varyasyon sağlığı, FBA stok izi, Listeleme hataları
    REIMB_ELIGIBLE_DAYS: 60,      // varsayım: kayıp adet bu kadar gün sonra tazminat talebine açılır (Amazon’un bekleme penceresi)
    VISIBILITY_LOSS_SHARE: 0.10,  // varsayım: filtre özelliği (beden, renk, malzeme, cinsiyet) eksik ürünün cirosunun bu payı görünürlük kaybı
    TITLE_MAX_LEN: 200            // başlık en fazla bu kadar karakter (Amazon stil kuralı)
  };
  if (typeof module === 'object' && module.exports) module.exports = P; else root.PARAMS = P;
})(typeof self !== 'undefined' ? self : this);
