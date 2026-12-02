/* Rule registry — every number and reason on screen points to one of these. Kurallar page renders it. */
(function (root) {
  var D = 'https://developer-docs.amazon/sp-api/';
  var SRC = {
    FIN: { name: 'Finances API v0 · listFinancialEvents', doc: D + 'reference/listfinancialevents' },
    SET: { name: 'GET_V2_SETTLEMENT_REPORT_DATA_FLAT_FILE_V2', doc: D + 'docs/report-type-values-settlement' },
    FEES: { name: 'Product Fees API v0 · getMyFeesEstimates', doc: D + 'reference/getmyfeesestimates' },
    FBAFEE: { name: 'GET_FBA_ESTIMATED_FBA_FEES_TXT_DATA', doc: D + 'docs/report-type-values-fba' },
    ST: { name: 'GET_SALES_AND_TRAFFIC_REPORT', doc: D + 'docs/report-type-values-analytics' },
    ADS: { name: 'Amazon Ads API v3 · spAdvertisedProduct (ayrı yetki)', doc: 'https://advertising.amazon.com/API/docs/en-us/guides/reporting/v3/report-types/advertised-product' },
    SB: { name: 'Amazon Ads API v3 · sbCampaigns (Sponsored Brands, ayrı yetki)', doc: 'https://advertising.amazon.com/API/docs/en-us/guides/reporting/v3/report-types/campaign' },
    TAX: { name: 'Vergi oranı (Maliyetlerim, muhasebecine sor)', doc: '' },
    OFFERS: { name: 'Product Pricing v0 · getItemOffersBatch', doc: D + 'reference/getitemoffersbatch' },
    SP_PROFILE: { name: 'Amazon.com.tr satıcı profili (herkese açık sayfa, API değil)', doc: 'https://www.amazon.com.tr/sp?seller=<SellerId>' },
    FOEP: { name: 'Product Pricing v2022-05-01 · getFeaturedOfferExpectedPriceBatch', doc: D + 'reference/getfeaturedofferexpectedpricebatch' },
    CS: { name: 'Product Pricing v2022-05-01 · getCompetitiveSummary (referencePrices)', doc: D + 'reference/getcompetitivesummary' },
    INV: { name: 'FBA Inventory API v1 · getInventorySummaries', doc: D + 'reference/getinventorysummaries' },
    PLAN: { name: 'GET_FBA_INVENTORY_PLANNING_DATA', doc: D + 'docs/report-type-values-fba' },
    INB: { name: 'Fulfillment Inbound v2024-03-20 · getShipment / listShipmentItems', doc: D + 'docs/fulfillment-inbound-api' },
    INB0: { name: 'Fulfillment Inbound v0 · getShipmentItemsByShipmentId', doc: D + 'reference/getshipmentitemsbyshipmentid' },
    LST: { name: 'Listings Items v2021-08-01 · searchListingsItems', doc: D + 'reference/searchlistingsitems' },
    PROMO: { name: 'Promotions API v2025-12-01 · searchPromotions', doc: D + 'reference/searchpromotions' },
    RET: { name: 'GET_FBA_FULFILLMENT_CUSTOMER_RETURNS_DATA', doc: D + 'docs/report-type-values-fba' },
    RETM: { name: 'GET_FLAT_FILE_RETURNS_DATA_BY_RETURN_DATE', doc: D + 'docs/report-type-values-returns' },
    PERF: { name: 'GET_V2_SELLER_PERFORMANCE_REPORT', doc: D + 'docs/report-type-values-performance' },
    STRAND: { name: 'GET_STRANDED_INVENTORY_UI_DATA', doc: D + 'docs/report-type-values-fba' },
    REMOVAL: { name: 'GET_FBA_FULFILLMENT_REMOVAL_ORDER_DETAIL_DATA', doc: D + 'docs/report-type-values-fba' },
    LEDGER: { name: 'GET_LEDGER_SUMMARY_VIEW_DATA', doc: D + 'docs/report-type-values-fba' },
    REIMB: { name: 'GET_FBA_REIMBURSEMENTS_DATA', doc: D + 'docs/report-type-values-fba' },
    STOR: { name: 'GET_FBA_STORAGE_FEE_CHARGES_DATA', doc: D + 'docs/report-type-values-fba' },
    LTSF: { name: 'GET_FBA_FULFILLMENT_LONGTERM_STORAGE_FEE_CHARGES_DATA', doc: D + 'docs/report-type-values-fba' },
    PPERF: { name: 'GET_PROMOTION_PERFORMANCE_REPORT', doc: D + 'docs/report-type-values-performance' },
    CPERF: { name: 'GET_COUPON_PERFORMANCE_REPORT', doc: D + 'docs/report-type-values-performance' },
    NOTIF: { name: 'Notifications API v1 (ANY_OFFER_CHANGED, PRICING_HEALTH, LISTINGS_ITEM_ISSUES_CHANGE)', doc: D + 'docs/notification-type-values' },
    INPUT: { name: 'Satıcı girdisi (Amazon bu bilgiyi bilmez)', doc: '' },
    ALL: { name: 'GET_MERCHANT_LISTINGS_ALL_DATA (All Listings: product-id, product-id-type)', doc: D + 'docs/report-type-values-inventory' },
    CAT: { name: 'Catalog Items API 2022-04-01 · getCatalogItem (attributes, relationships, images)', doc: D + 'reference/getcatalogitem' },
    LEDGERD: { name: 'GET_LEDGER_DETAIL_VIEW_DATA', doc: D + 'docs/report-type-values-fba' },
    ADJ: { name: 'GET_FBA_FULFILLMENT_INVENTORY_ADJUSTMENTS_DATA', doc: D + 'docs/report-type-values-fba' },
    LSTD: { name: 'Listings Items v2021-08-01 · getListingsItem (attributes, issues, productTypes)', doc: D + 'reference/getlistingsitem' },
    PTD: { name: 'Product Type Definitions API · getDefinitionsProductType', doc: D + 'reference/getdefinitionsproducttype' },
    TY_INV: { name: 'Trendyol · products/approved/inventory-and-price (barcode, stockCode, salePrice, quantity)', doc: 'https://developers.trendyol.com/reference/filterapprovedproductsinventoryandprice' },
    TY_SET: { name: 'Trendyol · finance/che/settlements?transactionType=Sale (commissionRate, commissionAmount, sellerRevenue)', doc: 'https://developers.trendyol.com/reference/getsettlements' },
    TY_CARGO: { name: 'Trendyol · finance/che/cargo-invoice/{serial}/items (amount, desi)', doc: 'https://developers.trendyol.com/reference/getcargoinvoiceitems' },
    HB_PROD: { name: 'Hepsiburada · products/all-products-of-merchant (barcode ↔ hbSku ↔ merchantSku)', doc: 'https://developers.hepsiburada.com/tr/reference/getallproductsbymerchantid' },
    HB_LST: { name: 'Hepsiburada · listings/merchantid (price, availableStock, pricings[].finalPrice)', doc: 'https://developers.hepsiburada.com/tr/reference/getlistings' },
    HB_COM: { name: 'Hepsiburada · commissions/merchantid?skuList= (alan adları örnek)', doc: 'https://developers.hepsiburada.com/tr/reference/getcommissions' },
    HB_TX: { name: 'Hepsiburada · transactions/merchantid (Payment, Commission, DeliveryProcessingFee, ShipmentCostSharingExpense, ProcessingFeeExpense)', doc: 'https://developers.hepsiburada.com/tr/reference/gettransactions' },
    ENGINE: { name: 'Bu uygulamanın kural motoru', doc: '' }
  };
  function pc(x) { return '%' + String(Math.round(x * 1000) / 10).replace('.', ','); }
  function tl(x) { return '₺' + x; }
  var R = [];
  function add(id, module, title, chain, formula, threshold, sources, note, badges) {
    R.push({ id: id, module: module, title: title, chain: { girdi: chain[0], mekanizma: chain[1], cikti: chain[2] }, formula: formula,
      threshold: threshold, sources: sources.map(function (k) { return SRC[k]; }), note: note || '', badges: badges || [] });
  }
  // ---------------- P&L
  add('PNL-01', 'Aylık P&L', 'Ürün satışı', ['Gönderilen siparişler', 'Amazon her gönderimde ürün bedelini Principal olarak kaydeder', 'Ayın brüt satışı (KDV dahil)'],
    'Σ ShipmentEvent.ShipmentItemList.ItemChargeList[ChargeType = Principal], PostedDate ay içinde', function () { return 'Dönem: takvim ayı (PostedDate)'; }, ['FIN'],
    'Finances son 48 saati içermeyebilir; deal günlerinde Principal deal fiyatıdır.');
  add('PNL-02', 'Aylık P&L', 'İadeler', ['Müşteri iadeleri', 'Amazon iade edilen ürün bedelini geri öder', 'Satıştan düşülen tutar'],
    'Σ RefundEvent.ShipmentItemAdjustmentList.ItemChargeAdjustmentList[Principal]', function () { return '—'; }, ['FIN']);
  add('PNL-03', 'Aylık P&L', 'Amazon komisyonu ve efektif oran', ['Satış fiyatı, kategori', 'Her satıştan kategori oranında komisyon; iadede komisyonun bir kısmı geri döner', 'Komisyon ₺ ve efektif komisyon %'],
    'Σ ItemFeeList[Commission] + Σ RefundEvent.ItemFeeAdjustmentList[Commission, RefundCommission]; efektif % = |komisyon| / ürün satışı',
    function (P) { return 'Örnek oranlar: ayakkabı ' + pc(P.REFERRAL_RATE.AYAKKABI) + ', giyim ' + pc(P.REFERRAL_RATE.GIYIM) + ', çanta-aksesuar ' + pc(P.REFERRAL_RATE.CANTA_AKSESUAR); },
    ['FIN', 'FEES'], 'Gerçek oran getMyFeesEstimate ve Finances’tan gelir; buradaki oranlar örnek orandır. FeeType adları dokümanda enum değil (örnek değer).', ['örnek oran', 'UNVERIFIED']);
  add('PNL-04', 'Aylık P&L', 'FBA gönderim ücreti', ['FBA ile gönderilen adet, boyut sınıfı', 'Amazon her FBA adedi için gönderim ücreti keser', 'FBA ücreti ₺'],
    'Σ ItemFeeList[FBAPerUnitFulfillmentFee]', function (P) { return 'Örnek ücret: küçük ' + tl(P.FBA_FEE.KUCUK) + ', standart ' + tl(P.FBA_FEE.STANDART) + ', büyük ' + tl(P.FBA_FEE.BUYUK) + ' / adet'; },
    ['FIN', 'FBAFEE'], '', ['örnek oran']);
  add('PNL-05', 'Aylık P&L', 'Depolama ve uzun süreli depolama', ['FBA depodaki adet ve yaşı', 'Aylık depolama + 181 günü geçen stok için ek ücret', 'Depolama ₺'],
    'Σ ServiceFeeEvent.FeeList[FBAStorageFee, FBALongTermStorageFee]', function () { return '—'; }, ['FIN', 'PLAN'], 'FeeType adları örnek değer.', ['UNVERIFIED']);
  add('PNL-06', 'Aylık P&L', 'Inbound / yerleştirme ücreti', ['FBA’ya gönderilen sevkiyatlar', 'Amazon taşıma/yerleştirme ücreti keser', 'Inbound ₺'],
    'Σ ServiceFeeEvent.FeeList[FBAInboundTransportationFee]', function () { return '—'; }, ['FIN'], 'FeeType adı örnek değer.', ['UNVERIFIED']);
  add('PNL-07', 'Aylık P&L', 'Reklam', ['Sponsored Products harcaması', 'Ads API raporu harcamayı ürün bazında verir; Finances aynı tutarı fatura olarak kaydeder', 'Reklam ₺ ve satışa oranı'],
    'Σ spAdvertisedProduct.cost + Σ sbCampaigns.cost (ay) = Σ ProductAdsPaymentEvent.baseValue; reklam % = reklam / ürün satışı', function () { return '—'; }, ['ADS', 'SB', 'FIN'],
    'Ads API, SP-API’den ayrı yetkilendirme ister (Login with Amazon + profil). Ürün bazı kırılım Ads API’den gelir.', ['Ads API']);
  add('PNL-08', 'Aylık P&L', 'Deal ve kupon maliyeti', ['Kupon ve deal’ler', 'Kupon indirimi siparişte PromotionList olarak düşer; deal ve kupon ücretleri ayrıca kesilir', 'İndirim ₺ + ücret ₺'],
    'Kupon indirimi = Σ PromotionList.PromotionAmount; ücretler = Σ SellerDealPaymentEvent.totalAmount + Σ CouponPaymentEvent.TotalAmount', function () { return '—'; }, ['FIN', 'PROMO'],
    'Deal günlerinde indirim zaten Principal’ın içindedir (deal fiyatı), ayrıca düşülmez.');
  add('PNL-09', 'Aylık P&L', 'Kendi kargon (MFN/SF)', ['MFN ve SF sipariş sayısı', 'Bu siparişleri sen gönderirsin; kargo bedeli sende', 'Kargo ₺'],
    'MFN sipariş sayısı × MFN kargo ₺ + SF sipariş sayısı × SF kargo ₺ (sipariş = ShipmentEvent)',
    function (P) { return 'Varsayılan: MFN ' + tl(P.SHIPPING.MFN) + ', SF ' + tl(P.SHIPPING.SF) + ' / sipariş'; }, ['FIN', 'INPUT'], 'Amazon bu bilgiyi bilmez, sen gir. FBA siparişlerinde kargo FBA ücretinin içindedir.', ['girdi']);
  add('PNL-10', 'Aylık P&L', 'Ürün maliyeti', ['Gönderilen ve satılabilir dönmeyen adet', 'Her satılan ürünün sana maliyeti: alış veya üretim, ambalaj, diğer', 'Ürün maliyeti ₺'],
    'Σ (gönderilen adet − satılabilir iade adedi) × ürün maliyeti(SKU); ürün maliyeti = alış/üretim + ambalaj + diğer (KDV hariç, adet başına)', function (P) { return 'Girilmeyen üründe alış = KDV hariç fiyatın ' + pc(P.DEFAULT_COGS_PCT) + '’i (örnek değer); ambalaj örnek: ayakkabı ' + tl(P.DEFAULT_PACK.AYAKKABI) + ', giyim ' + tl(P.DEFAULT_PACK.GIYIM) + ', aksesuar ' + tl(P.DEFAULT_PACK.CANTA_AKSESUAR); },
    ['FIN', 'RET', 'INPUT'], 'Amazon bu bilgiyi bilmez, sen gir.', ['girdi']);
  add('PNL-11', 'Aylık P&L', 'FBA tazminatı', ['Kaybolan/hasarlı FBA stoğu', 'Amazon tazminatı ödeme olarak kaydeder', 'Tazminat ₺ (+)'],
    'Σ AdjustmentEvent[AdjustmentType = FBAInventoryReimbursement].AdjustmentAmount', function () { return '—'; }, ['FIN']);
  add('PNL-12', 'Aylık P&L', 'KDV (satış içinden)', ['Satış fiyatı KDV dahil', 'Satış fiyatının içindeki KDV devlete gider', 'KDV hariç net satış'],
    '(ürün satışı + iadeler + kupon indirimi) × k / (1 + k), k = kategori KDV oranı',
    function (P) { return 'Ayakkabı ' + pc(P.KDV_RATE.AYAKKABI) + ', giyim ' + pc(P.KDV_RATE.GIYIM) + ', çanta-aksesuar ' + pc(P.KDV_RATE.CANTA_AKSESUAR); }, ['FIN'],
    'Principal KDV dahil kabul edilir; komisyon KDV dahil fiyattan hesaplanır.', ['varsayım']);
  add('PNL-13', 'Aylık P&L', 'Net kâr ve net marj', ['Tüm satırlar + sabit gider', 'Satıştan KDV, Amazon ücretleri, reklam, kargo, COGS ve sabit gider düşülür', 'Net kâr ₺, net marj %'],
    'Net kâr = satış + iade + kupon indirimi − KDV + faturalardaki KDV + tazminat − (komisyon + FBA + depolama + inbound + reklam + deal/kupon ücreti + kargo + ürün maliyeti + stopaj + sabit gider); net marj = net kâr / KDV hariç net satış; ay farkı = Kasım − Ekim',
    function (P) { return 'Sabit gider varsayılanı ' + tl(P.FIXED_MONTHLY) + ' (Maliyetlerim’den girilir)'; }, ['FIN', 'ADS', 'INPUT']);
  add('PNL-14', 'Aylık P&L', 'Hesabına yatan (settlement)', ['Amazon’un ödeme dönemleri', 'Amazon her dönemin satış, ücret ve iadelerini netleştirip banka hesabına yatırır', 'Ay içinde yatan ₺'],
    'Σ total-amount, deposit-date ay içinde olan settlement satırları (her settlement-id’nin özet satırı); dönem = settlement-start-date – settlement-end-date',
    function (P) { return 'Ödeme dönemi yaklaşık 14 gün; mutabakatta depolama ücreti ayın ' + P.STORAGE_FEE_DAY + '’sine, inbound ücreti sevkiyatın gönderim gününe yazılır'; }, ['SET', 'FIN'],
    'Mutabakat: her dönem için Finances olaylarının (ürün bedeli, ücretler, iadeler, servis ücretleri, tazminat, reklam, deal/kupon) aynı tarih aralığındaki toplamı settlement total-amount ile karşılaştırılır; ay içinde yatan = Finances ayı − önceki aydan ödenen günler + henüz yatmayan günler. Yatan tutar kâr değildir: COGS, kendi kargon ve sabit giderler Amazon’un hesabında yoktur; reklam faturası ödemeden düşülebilir; dönem sonu ile yatış arasında gecikme olur, o yüzden Finances ayı ile birebir tutmaz.');
  // ---------------- margin
  add('MRJ-01', 'Ürün marjı', 'Birim marj (adet başına)', ['Fiyat, komisyon, gönderim, COGS, reklam, iade', 'Fiyattan her kalem düşülür', 'Adet başına net marj ₺ ve %'],
    'fiyat − KDV − komisyon(fiyat) − (FBA ücreti | kendi kargo) − ürün maliyeti − reklam/adet − beklenen kupon − iade karşılığı − stopaj + faturalardaki KDV; stopaj = stopaj oranı × KDV hariç fiyat; faturalardaki KDV = fatura KDV payı × (komisyon + FBA/kargo + iade karşılığı); reklam/adet = SKU Kasım reklamı / Kasım adedi; beklenen kupon = kupon ₺ × kupon kullanım oranı; iade karşılığı = iade oranı × (gönderim + iade komisyonu payı × komisyon); marj % = marj / KDV hariç fiyat',
    function (P) { return 'İade komisyonu payı ' + pc(P.REFUND_ADMIN_SHARE) + '; kupon kullanım oranı SKU’nun Kasım verisi, yoksa ' + pc(P.COUPON_REDEEM_SHARE); },
    ['FEES', 'FBAFEE', 'ST', 'ADS', 'RET', 'RETM', 'INPUT'], 'Kargo ücretinde sipariş başına 1 adet varsayılır (MFN/SF siparişleri tek kalemdir).', ['varsayım']);
  add('MRJ-02', 'Ürün marjı', 'Zararına satılan ürün', ['Birim marj', 'Marj eksiyse her satış zarar yazar', 'Aylık zarar ₺'],
    'MRJ-01 < 0 (liste fiyatında); aylık zarar = Kasım adedi × birim marj', function () { return 'Marj < ₺0'; }, ['FEES', 'ST', 'INPUT']);
  add('MRJ-03', 'Ürün marjı', 'Deal fiyatında zarar', ['Deal indirimi', 'Deal fiyatı marjı eksiye çevirir', 'Deal süresince zarar ₺'],
    'MRJ-01 deal fiyatında < 0 ve liste fiyatında ≥ 0; aylık zarar = simülatör adet/ay × deal fiyatında birim marj', function () { return '—'; }, ['PROMO', 'FEES', 'INPUT']);
  // ---------------- simulator
  add('SIM-01', 'Fiyat simülatörü', 'Bu fiyatta komisyon', ['Yeni fiyat', 'getMyFeesEstimate fiyat değişince komisyonu yeniden hesaplar', 'Komisyon ₺'],
    'komisyon(p) = oran × müşteri fiyatı; oran = mevcut ReferralFee / mevcut fiyat (getMyFeesEstimates yanıtından)', function () { return '—'; }, ['FEES'],
    'Canlıda her fiyat için getMyFeesEstimate çağrılır (1 istek/sn); demoda oran sabit kabul edilir.', ['örnek oran']);
  add('SIM-02', 'Fiyat simülatörü', 'Müşteri fiyatı, deal ve kupon', ['Liste fiyatı, deal %, kupon ₺', 'Deal fiyatı müşteri fiyatıdır; kupon sepette düşer', 'Müşteri fiyatı ve marj'],
    'müşteri fiyatı = p × (1 − deal %) (deal uygunsa; değilse p); kupon ₺ × kullanım oranı marjdan düşer, komisyonu değiştirmez', function () { return '—'; }, ['PROMO'],
    'Kuponun komisyonu değiştirmediği varsayımdır.', ['varsayım']);
  add('SIM-03', 'Fiyat simülatörü', 'Buy box (öne çıkan teklif) kazanır mı', ['Müşteri fiyatı', 'Amazon fiyatı, gönderimi ve satıcı metriklerini karşılaştırır; FOEP bu fiyat eşiğini verir', 'Kazanır / kaybeder, fark ₺'],
    'müşteri fiyatı ≤ FOEP featuredOfferExpectedPrice → kazanır; NO_COMPETING_OFFER → kazanır; aksi kaybeder, fark = müşteri fiyatı − FOEP', function () { return '—'; }, ['FOEP'],
    'FOEP promosyon öncesi liste fiyatını döndürür; demo deal fiyatını da aynı eşikle karşılaştırır.', ['varsayım']);
  add('SIM-04', 'Fiyat simülatörü', 'Deal uygunluğu', ['Deal fiyatı', 'Deal fiyatı referans fiyatın yeterince altında ve son 30 günün en düşük fiyatından düşük değilse deal bastırılır', 'Uygun / uygun değil, gereken fiyat'],
    'maks. deal fiyatı = min(WasPrice × (1 − indirim eşiği), son 30 gün en düşük satış fiyatı); son 30 gün en düşük = günlük Σ Principal / Σ adet’in en küçüğü (Kasım); uygun ⇔ deal fiyatı ≤ maks.',
    function (P) { return 'İndirim eşiği ' + pc(P.DEAL_MIN_DISCOUNT_VS_WAS); }, ['CS', 'FIN', 'PROMO'], 'TR için resmi kural dokümanda yok; varsayım.', ['varsayım']);
  add('SIM-05', 'Fiyat simülatörü', 'Tahmini adet / hafta', ['Fiyat, kutu, deal ve kupon rozeti, ek reklam', 'Kutu sendeyken fiyat düşünce dönüşüm artar; rozetler dönüşümü artırır; ek reklam tıklama getirir', 'Adet / hafta'],
    'adet/hafta = oturum/hafta × c_kazan × rozet çarpanı × (kutu payı × (müşteri fiyatı / mevcut müşteri fiyatı)^−E + kayıp çarpanı × (1 − kutu payı)) + ek reklam / TBM × reklam dönüşümü × 7/30 (kutu rakipteyse ek reklam adedi 0); c_kazan = Kasım adedi / (oturum × (kutu payı + kayıp çarpanı × (1 − kutu payı))); kutu durumu değişirse kutu payı kazanınca en az P1, kaybedince en çok P2',
    function (P) { return 'E = ' + String(P.ELASTICITY).replace('.', ',') + '; kayıp çarpanı ' + String(P.LOST_BB_CONVERSION).replace('.', ',') + '; deal rozeti Prime ×' + String(P.DEAL_BADGE_PRIME).replace('.', ',') + ', MFN ×' + String(P.DEAL_BADGE_MFN).replace('.', ',') + '; kupon ×' + String(P.COUPON_BADGE).replace('.', ',') + '; P1 = ' + pc(P.BB_SHARE_WHEN_WON) + ', P2 = ' + pc(P.BB_SHARE_WHEN_LOST); },
    ['ST', 'FOEP', 'ADS'], 'Talep modeli bir varsayımdır; satıcının kendi Kasım oturum ve dönüşüm verisinden kalibre edilir.', ['varsayım']);
  add('SIM-06', 'Fiyat simülatörü', 'Aylık kâr', ['Adet ve birim marj', 'Adet × marj, ek reklam bütçesi düşülür', 'Aylık kâr ₺ ve mevcut duruma fark'],
    'aylık kâr = adet/hafta × 30/7 × birim marj (MRJ-01) − ek reklam bütçesi; mevcut reklamın adet başına sabit kaldığı varsayılır', function () { return '—'; }, ['ENGINE'], '', ['varsayım']);
  add('SIM-07', 'Fiyat simülatörü', 'Başa baş fiyat', ['Maliyet kalemleri', 'Marj fiyatla doğrusal değişir; sıfır noktası bulunur', 'Başa baş liste fiyatı ₺'],
    'MRJ-01’in aynı fonksiyonu p = 0 ve p = 1000’de hesaplanır; p* = −m(0) × 1000 / (m(1000) − m(0))', function () { return '—'; }, ['ENGINE']);
  add('SIM-08', 'Fiyat simülatörü', 'Kutuyu kazanma fiyatı', ['Rakip teklifler', 'Amazon’un öne çıkan teklif için beklediği fiyat', 'Kazanma fiyatı ₺'],
    'getFeaturedOfferExpectedPriceBatch.featuredOfferExpectedPrice.listingPrice (resultStatus = VALID_FOEP); deal varsa liste fiyatı karşılığı = FOEP / (1 − deal %)', function () { return '—'; }, ['FOEP']);
  add('SIM-09', 'Fiyat simülatörü', 'Satış durduysa (stok yok, bastırılmış, askıda)', ['Stok 0, listing bastırılmış veya stranded', 'Satılabilir teklif yokken ürün aramada görünmez, trafik ve satış sıfırdır', 'Şu an 0 adet, ₺0 kâr; tahmin düzeltme sonrası için'],
    'şimdiki adet = 0, şimdiki aylık kâr = ₺0; tahmin = SIM-05 ile, oturum/hafta = Kasım oturumu × 7 / satılabilir gün; satılabilir gün = ay başından durma tarihine kadar; durma tarihi: bastırılmışsa listing lastUpdatedDate, stranded ise date-stranded, stok 0 ise Kasım’daki son ShipmentEvent gününün ertesi; farklar düzeltme sonrası mevcut ayara göredir',
    function () { return 'Stok = 0 veya issues[].enforcements SUPPRESSED veya stranded raporunda'; }, ['INV', 'LST', 'FIN', 'ST'],
    'Durma öncesi hızın düzeltmeden sonra geri geleceği varsayılır; arama sıralaması toparlanma süresi (STK-10) bu tahmine dahil değildir.', ['varsayım']);
  // ---------------- landing
  add('FUN-01', 'Özet', 'Huni: gösterim → oturum → dönüşüm → adet → ciro', ['Reklam, oturum, fiyat, kutu, stok', 'Ciro = trafik × dönüşüm × ortalama fiyat; her adım bir öncekinden beslenir', 'Zincirin nerede sızdığı'],
    'gösterim = Σ Ads impressions; oturum = Σ sessions; dönüşüm = Σ unitsOrdered / Σ sessions; adet = Σ unitsOrdered; ciro = Σ orderedProductSales; değişim = Kasım / Ekim − 1 (dönüşümde puan farkı)',
    function () { return 'Kasım ile Ekim karşılaştırılır'; }, ['ST', 'ADS'], 'Gösterim Ads API’den gelir (ayrı yetki); oturum Sales & Traffic’ten.', ['Ads API']);
  add('LEAK-01', 'Özet', 'Nerede para kaybediyorum', ['Tüm modüller', 'Her kayıp türü kendi kuralıyla ₺/ay hesaplanır ve büyükten küçüğe sıralanır', 'Kayıp listesi ₺/ay'],
    'Kovalar: zararına satış (MRJ-02), boşa reklam (ADS-01…06), stok bitişinde kaçacak kâr (STK-10), buy box kaybı (BB-05), fazla ve yaşlanan stok ücreti (STK-04/05), iade maliyeti (RT-04)', function () { return '—'; }, ['ENGINE']);
  add('AKS-00', 'Özet', 'Bugün ne yapmalıyım (sıralama)', ['Tüm aksiyon kuralları', 'Her aksiyon tek ölçüye çevrilir: tahmini aylık kâr etkisi', 'Sıralı aksiyon listesi'],
    'Ciro tipi etki (kaçan satış, geri kazanılan adet) SKU’nun mevcut birim marjıyla kâra çevrilir (eksi marj 0 sayılır); maliyet tipi etki (boşa reklam, depolama, eksik adet) 1:1; fiyat/deal aksiyonları simülatörün kâr farkıyla; sıralama kâr etkisine göre; ana sayfada kural başına en çok P1 aksiyon ve SKU başına bir aksiyon',
    function (P) { return 'Ana sayfada ' + P.ACTIONS_ON_LANDING + ' aksiyon, P1 = ' + P.ACTIONS_MAX_PER_RULE; }, ['ENGINE']);
  // ---------------- stock (landing needs)
  add('STK-01', 'Stok', 'Stok günü (cover)', ['FBA satılabilir stok, 30 günlük satış', 'Mevcut hızla stok kaç gün yeter', 'Stok günü'],
    'cover = fulfillableQuantity / (units-shipped-t30 / 30); hız 0 ise “—”', function () { return '—'; }, ['INV', 'PLAN']);
  add('STK-02', 'Stok', 'Gönderilecek adet', ['Hız, stok, yoldaki', 'Hedef stok gününe tamamla', 'Önerilen adet'],
    'ceil(max(0, hedef gün × hız30 − fulfillable − inbound_total)); inbound_total = inboundWorking + inboundShipped + inboundReceiving', function (P) { return 'Hedef ' + P.TARGET_COVER + ' gün'; }, ['INV', 'PLAN']);
  add('STK-03', 'Stok', 'Stok bitiş riski', ['Stok günü', 'Satan üründe stok azsa yakında satış durur', 'Risk bayrağı'],
    'hız30 > 0 ve cover < eşik', function (P) { return 'Eşik ' + P.COVER_RED + ' gün'; }, ['INV', 'PLAN']);
  add('STK-04', 'Stok', 'Fazla stok', ['Stok, 90 günlük satış', '90 günden fazla stok depolama ücreti yakar', 'Fazla adet'],
    'excess = max(0, fulfillable − 90 × hız30); raporun kendi estimated-excess-quantity değeri yanında gösterilir', function (P) { return P.EXCESS_DAYS + ' gün'; }, ['PLAN']);
  add('STK-05', 'Stok', 'Fazla ve yaşlanan stok ücreti', ['Fazla ve 181+ gün stok', 'Depolama ve uzun süreli ücret aylık işler', 'Aylık ücret ₺'],
    'aylık = estimated-storage-cost-next-month × excess / fulfillable + Σ estimated-ais-* (181+ gün); geçmiş ay ücretleri depolama ve uzun süreli depolama raporlarından', function () { return '—'; }, ['PLAN', 'STOR', 'LTSF'],
    'Planlama raporunda uzun süreli ücret AIS sütunları olarak geçer; TR sütun alt kümesi UNVERIFIED.', ['UNVERIFIED']);
  add('STK-07', 'Stok', 'Eksik teslim alınan adet (tazminat adayı)', ['Gönderilen vs teslim alınan', 'Kapanan sevkiyatta eksik adet varsa tazminat talep edilebilir', 'Eksik adet ve maliyeti'],
    'CLOSED sevkiyatta QuantityShipped − QuantityReceived > 0; ₺ = eksik × COGS', function () { return '—'; }, ['INB', 'INB0', 'INPUT'],
    'Teslim alınan adet v2024’te yok; v0 getShipmentItemsByShipmentId (deprecated değil) kullanılır.');
  add('STK-09', 'Stok', 'Stok bitiş tarihi (yoldakiyle ve yoldakisiz)', ['Stok, hız, yoldaki sevkiyat', 'Yoldaki adet varış gününden önce girerse stok uzar', '“Stok X gün yeter; yoldaki N adet D gün sonra girerse Y gün yeter”'],
    'bitiş = bugün + cover; yoldakiyle = (fulfillable + varış tarihi bilinen yoldaki adet) / hız30; D = selectedDeliveryWindow.endDate − bugün (RECEIVING için 2 gün); gecikmiş sevkiyatın varışı belirsiz sayılır',
    function () { return '—'; }, ['INV', 'INB'], 'v2024’te gönderim tarihi alanı yok; vekil readyToShipWindow.start (UNVERIFIED).', ['UNVERIFIED']);
  add('STK-10', 'Stok', 'Stoksuzluk maliyeti ve toparlanma riski', ['Stok günü, ilk varış', 'Stok bitince satış durur; sıralama düşer ve stok gelince haftalarca toparlanır', 'Kaçacak ciro ve kâr'],
    'stoksuz gün = cover < ufuk ise max(0, min(ufuk, ilk varış günü) − cover); kayıp adet = hız30 × stoksuz gün; toparlanma = stoksuz gün > 0 ise pay × toparlanma günü × hız30; ciro = (kayıp + toparlanma) × fiyat; kâr = adet × birim marj',
    function (P) { return 'Ufuk ' + P.OOS_HORIZON + ' gün; toparlanma ' + P.RANK_RECOVERY_DAYS + ' gün, pay ' + pc(P.RANK_RECOVERY_SHARE) + ' (satış 14 günde doğrusal geri gelir)'; },
    ['INV', 'PLAN', 'INB'], 'Yoldaki sevkiyat stok bitmeden girerse kayıp yazılmaz. Kayıp sıfırsa nedeni yazılır: stok ufuktan uzun yetiyorsa “14 günden önce bitmiyor”, ilk varış stok bitmeden geliyorsa “sevkiyat yetişiyor”.', ['varsayım']);
  add('STK-13', 'Stok', 'Yaşlanan stok aksiyonu', ['181+ gün stok', 'Uzun süreli ücret her ay işler', 'İndirim, removal veya yenilemeyi durdur; kurtarılan ₺'],
    'kurtarılan/ay = Σ estimated-ais-* + estimated-storage-cost-next-month × (181+ adet / fulfillable); hız > 0 ise indirim, hız = 0 ise removal', function () { return '181 gün'; }, ['PLAN']);
  // ---------------- ads
  var adsChain = ['Reklam harcaması + kutu/stok/Prime/listing', 'Reklam gösterim satın alır; kutu, stok ve sayfa satışa çevirir', 'Boşa giden ₺ ve kaydırma fırsatı'];
  add('ADS-01', 'Reklam', 'Kutu rakipteyken reklam', adsChain, 'buyBoxPercentage < eşik; boşa = maliyet × (1 − kutu payı)', function (P) { return 'Kutu < ' + pc(P.BB_LOST_THRESHOLD); }, ['ADS', 'ST'],
    'Tıklama rakibin teklifine satışa gider, bedelini sen ödersin. Aksiyon: reklamı durdur veya kazanma fiyatına in.', ['Ads API']);
  add('ADS-02', 'Reklam', 'Stoğu bitmek üzere / bitmiş ürüne reklam', adsChain, 'stok = 0 veya cover < eşik; boşa = maliyet × (30 − min(30, cover)) / 30', function (P) { return 'Cover < ' + P.ADS_THROTTLE_COVER + ' gün'; }, ['ADS', 'INV', 'PLAN'],
    'Boş sayfaya tıklama ya da son stoğu reklamla eritmek. Aksiyon: sevkiyat girene kadar kıs.', ['Ads API']);
  add('ADS-03', 'Reklam', 'MFN (Prime rozetsiz) ürüne reklam', adsChain, 'kanal = MFN; boşa = maliyet × (1 − 1 / Prime çarpanı)', function () { return 'Prime çarpanı CH-03’ten'; }, ['ADS', 'OFFERS'],
    'Prime filtresinde görünmez, dönüşüm düşük. Aksiyon: önce FBA/SF’ye taşı.', ['Ads API']);
  add('ADS-04', 'Reklam', 'Bastırılmış listinge reklam', adsChain, 'listing issue enforcement ∈ LISTING_SUPPRESSED / SEARCH_SUPPRESSED / CATALOG_ITEM_REMOVED veya stranded; boşa = maliyet', function () { return '—'; }, ['ADS', 'LST'],
    'Reklam gösterilmez ya da satamaz. Aksiyon: listingi düzelt.', ['Ads API']);
  add('ADS-05', 'Reklam', 'Çok gösterim, az tıklama', adsChain, 'gösterim ≥ eşik ve CTR < pay × hesap medyan CTR; boşa ₺ = 0 (tıklama başı ödenir), kayıp = kaçan tıklama = gösterim × (medyan CTR − CTR)',
    function (P) { return 'Gösterim ≥ ' + P.ADS_LOW_CTR_MIN_IMPR + ', pay ' + pc(P.ADS_LOW_CTR_SHARE); }, ['ADS'], 'Görsel, başlık veya fiyat ilgi çekmiyor. Aksiyon: görsel/başlığı düzelt.', ['Ads API']);
  add('ADS-06', 'Reklam', 'Çok tıklama, az satış', adsChain, 'tıklama ≥ eşik ve reklam dönüşümü (unitsSoldClicks7d / clicks) < pay × hesap medyanı; boşa = maliyet × (1 − dönüşüm / medyan)',
    function (P) { return 'Tıklama ≥ ' + P.ADS_LOW_CVR_MIN_CLICKS + ', pay ' + pc(P.ADS_LOW_CVR_SHARE); }, ['ADS'], 'Sayfa satmıyor (fiyat, kutu, yorum, beden). Aksiyon: reklamı büyütme, sayfayı düzelt.', ['Ads API']);
  add('ADS-07', 'Reklam', 'Verimli kova (bütçeyi buraya kaydır)', adsChain, 'kutu ≥ eşik ve Prime ve cover ≥ 30 ve reklam dönüşümü ≥ medyan; kaydırma fırsatı (satır başına) = boşa ₺ × verimli kova ROAS; ≈ adet = kaydırma ₺ / verimli kova ortalama satış fiyatı (Σ sales7d / Σ unitsSoldClicks7d)',
    function (P) { return 'Kutu ≥ ' + pc(P.BB_LOST_THRESHOLD) + ', cover ≥ ' + P.COVER_AMBER_LOW + ' gün'; }, ['ADS', 'ST', 'INV'],
    'Bir satır öncelik sırasıyla tek kurala atanır: bastırılmış > stok < 7 gün > kutu rakipte > MFN > düşük CTR > düşük dönüşüm.', ['Ads API']);
  // ---------------- buy box / channel / deal / listing / returns / health (landing needs)
  add('BB-01', 'Buy box', 'Buy box payı', ['Fiyat, gönderim, satıcı metrikleri', 'Öne çıkan teklif (Sepete ekle) kimdeyse satışı o alır', 'Kutu %'],
    'Sales & Traffic trafficByAsin.buyBoxPercentage (Kasım)', function (P) { return 'Kayıp: < ' + pc(P.BB_LOST_THRESHOLD); }, ['ST', 'OFFERS']);
  add('BB-05', 'Buy box', 'Kutu kaybından kaçan adet ve geri alma', ['Kutu payı, dönüşüm', 'Kutu sendeyken dönüşüm c_kazan; değilken çok düşük', 'Kaçan adet, kâr; kazanma fiyatında kâr farkı'],
    'kaçan adet = oturum × (c_kazan − mevcut dönüşüm); kayıp kâr = kaçan adet × birim marj; aksiyon kâr etkisi = simülatörde fiyat = kazanma fiyatı iken aylık kâr − mevcut aylık kâr',
    function (P) { return 'Kayıp çarpanı ' + String(P.LOST_BB_CONVERSION).replace('.', ','); }, ['ST', 'FOEP', 'OFFERS']);
  add('CH-03', 'Kanal & Prime', 'Prime dönüşüm çarpanı', ['FBA/SF (Prime) ve MFN oturumları', 'Prime rozeti dönüşümü artırır', 'Prime / MFN dönüşüm oranı'],
    'çarpan = (Σ Prime adet / Σ Prime oturum) / (Σ MFN adet / Σ MFN oturum), iki grupta da yeterli oturum varsa; yoksa yedek çarpan', function (P) { return 'En az ' + P.PRIME_MIN_SESSIONS + ' oturum; yedek ×' + String(P.PRIME_FALLBACK_MULTIPLIER).replace('.', ','); },
    ['ST', 'OFFERS'], 'Kanal: FBA = FBA envanteri + IsFulfilledByAmazon; SF = PrimeInformation.IsPrime ve IsFulfilledByAmazon değil (çıkarım, UNVERIFIED); diğerleri MFN.', ['UNVERIFIED']);
  add('CH-04', 'Kanal & Prime', 'Prime’a taşı (FBA/SF)', ['MFN ürün', 'Prime rozeti filtre trafiği ve dönüşüm getirir', 'Ek adet ve kâr'],
    'MFN ve hız30 > 0; ek adet = Kasım adedi × (çarpan − 1); kâr etkisi = (adet + ek) × FBA ile birim marj − adet × mevcut birim marj', function () { return '—'; }, ['ST', 'OFFERS', 'FBAFEE']);
  add('DL-02', 'Deal & kupon', 'Bastırılan deal ve gereken fiyat', ['Deal fiyatı', 'Maks. deal fiyatının üstündeki deal görünmez', 'Gereken deal fiyatı'],
    'Promotions item issue severity = ERROR; gereken fiyat = SIM-04 maks. deal fiyatı; kâr etkisi = simülatörde gereken indirimle aylık kâr farkı × deal gün / 30', function () { return '—'; }, ['PROMO', 'CS', 'FIN'],
    'Issue kodları örnek kod.', ['varsayım']);
  add('LST-02', 'Listing', 'Bastırılmış listing, stok bekliyor', ['Listing issue', 'Bastırılan listing aramada görünmez, satılamaz', 'Bekleyen stok ₺ ve kaçan kâr'],
    'enforcement action ∈ LISTING_SUPPRESSED…; bekleyen = stok × fiyat; kâr etkisi = Ekim aylık adedi × birim marj', function () { return '—'; }, ['LST', 'INV', 'ST']);
  add('RT-04', 'İade', 'İade maliyeti', ['İade adedi', 'İadede gönderim ücreti geri gelmez, komisyonun bir kısmı kesilir, satılamaz ürün kaybolur', 'İade maliyeti ₺'],
    'Σ iade × (gönderim ücreti + iade komisyonu payı × komisyon) + Σ satılamaz iade × COGS', function (P) { return 'İade komisyonu payı ' + pc(P.REFUND_ADMIN_SHARE); }, ['RET', 'RETM', 'FIN', 'INPUT'],
    'Reason kodları örnek kod (dokümanda enum yok).', ['UNVERIFIED']);
  add('HL-01', 'Hesap sağlığı', 'Metrik eşik üstünde', ['Geç gönderim, iptal, takip', 'Kötü metrik buy box payını düşürür, hesabı riske atar', 'Uyarı'],
    'Seller Performance v2 metriğinde status = BAD (rapordaki targetValue / targetCondition ile)', function () { return 'Rapordaki eşik (geç gönderim < %4)'; }, ['PERF'],
    'Sipariş bazlı liste Restricted rol ister; demo kanal düzeyinde kalır.');

  // ================================================================== PHASE 2 rules
  add('PNL-15', 'Aylık P&L', 'Kategori bazında efektif komisyon', ['Kategori, satış', 'Her kategorinin kendi komisyon oranı var; iade komisyonu geri dönüşü oranı düşürür', 'Kategori başına efektif %'],
    'kategori efektif % = Σ |komisyon| (Commission + RefundCommission) / Σ ürün satışı, SKU kategorisi Listings productType’tan', function (P) { return 'Kart oranları: ayakkabı ' + pc(P.REFERRAL_RATE.AYAKKABI) + ', giyim ' + pc(P.REFERRAL_RATE.GIYIM) + ', çanta-aksesuar ' + pc(P.REFERRAL_RATE.CANTA_AKSESUAR); },
    ['FIN', 'LST'], 'Kart oranı ile efektif oran farkı iadelerden gelir.', ['örnek oran']);
  add('STK-06', 'Stok', 'Gecikmiş sevkiyat', ['Gönderilen sevkiyat', 'Yolda 14 günü geçen sevkiyat kaybolmuş veya depoda bekliyor olabilir', 'Gecikme bayrağı'],
    'durum SHIPPED / IN_TRANSIT / DELIVERED / CHECKED_IN ve bugün − gönderim günü > eşik; gönderim günü = readyToShipWindow.start (vekil)', function (P) { return P.INBOUND_OVERDUE_DAYS + ' gün'; }, ['INB'],
    'v2024’te gönderim tarihi alanı yok; vekil readyToShipWindow.start.', ['UNVERIFIED']);
  add('STK-08', 'Stok', 'Stok günü bandı', ['Stok günü', 'Az stok satışı keser, çok stok depolama ücreti yakar', 'Kırmızı / sarı / yeşil'],
    'kırmızı: cover < 14; sarı: 14–30; yeşil: 30–60; sarı (fazla): > 60; hız 0 ise “—”', function (P) { return 'Kırmızı < ' + P.COVER_RED + ', sarı ' + P.COVER_RED + '–' + P.COVER_AMBER_LOW + ', yeşil ' + P.COVER_AMBER_LOW + '–' + P.COVER_GREEN_HIGH + ', sarı > ' + P.COVER_GREEN_HIGH + ' gün'; }, ['INV', 'PLAN']);
  add('STK-11', 'Stok', 'Satış hızı, trend ve sell-through', ['Son 7/30/60/90 gün gönderim', 'Son 7 günün hızı 30 günden belirgin farklıysa ürün hızlanıyor veya yavaşlıyor', 'Hız, trend oku, sell-through %'],
    'hız_N = units-shipped-tN / N; trend ↑ hız7 > hız30 × üst eşik, ↓ hız7 < hız30 × alt eşik (hız30 ≥ en az hız); sell-through = 30 gün satış / (30 gün satış + fulfillable); raporun sell-through değeri yanında',
    function (P) { return 'Üst ×' + String(P.TREND_UP).replace('.', ',') + ', alt ×' + String(P.TREND_DOWN).replace('.', ',') + ', en az hız ' + String(P.MOVER_MIN_V30).replace('.', ',') + ' adet/gün'; }, ['PLAN', 'ST']);
  add('STK-12', 'Stok', 'Ölü stok', ['Stok, satış', '30 günde hiç satmayan ve 90 günden yaşlı stok sadece ücret yazar', 'Ölü stok bayrağı'],
    'hız30 = 0 ve fulfillable > 0 ve 91+ gün yaşlı adet > 0', function () { return '90 gün'; }, ['PLAN']);
  add('STK-14', 'Stok', 'Askıdaki stok (stranded)', ['FBA stoğu, aktif teklif yok', 'Teklif yoksa depodaki ürün satılamaz, ücret yazmaya devam eder', 'Askıdaki ₺'],
    'askıdaki ₺ = fulfillable-qty × your-price (GET_STRANDED_INVENTORY_UI_DATA); gün = bugün − date-stranded', function () { return '—'; }, ['STRAND'],
    'Date-to-take-auto-removal geçince Amazon stoğu geri gönderir veya imha eder.');
  add('STK-15', 'Stok', 'Satılamaz ve ayrılmış stok', ['FBA stok kırılımı', 'Ayrılmış adet satılmış veya transferde; satılamaz adet hasarlı/kusurlu', 'Adet ve neden'],
    'reservedQuantity{pendingCustomerOrder, pendingTransshipment, fcProcessing}; unfulfillableQuantity{customerDamaged, warehouseDamaged, distributorDamaged, carrierDamaged, defective, expired}', function () { return '—'; }, ['INV'],
    'Depo hasarı ve kargo hasarı için tazminat Amazon’dan gelir (PNL-11).');
  add('STK-16', 'Stok', 'Giden ve hareketler', ['Removal, iade, ledger', 'Depodan çıkan ve depoya dönen her adet ledger’da görünür', 'Ay hareket özeti, FBA iade oranı'],
    'Ledger (MONTHLY, SELLABLE) sütun toplamları; removal = GET_FBA_FULFILLMENT_REMOVAL_ORDER_DETAIL_DATA; FBA iade oranı = Kasım iade adedi / Kasım FBA adet; satılabilir = detailed-disposition SELLABLE', function () { return '—'; }, ['LEDGER', 'REMOVAL', 'RET', 'REIMB']);
  add('ADS-08', 'Reklam', 'Reklam zinciri ve ROAS', adsChain, 'CTR = clicks / impressions; reklam dönüşümü = unitsSoldClicks7d / clicks; sayfa dönüşümü = unitsOrdered / sessions (S&T); ROAS = sales7d / cost; reklam % = Σ cost / Σ orderedProductSales',
    function () { return 'Kasım, 7 günlük atıf'; }, ['ADS', 'ST'], 'Reklam tıklaması ve oturum ayrı kaynaklardır: tıklama Ads API, oturum SP-API.', ['Ads API']);
  add('BB-02', 'Buy box', 'En çok çakıştığın satıcılar', ['Rakip teklifler', 'Aynı ASIN’de teklifi olan satıcı rakibindir; çok ASIN’de çakışan rakip fiyat baskısı kurar', 'Rakip başına ASIN sayısı, kazandığı ASIN'],
    'getItemOffersBatch Offers[] (MyOffer = false): SellerId başına çakışan ASIN sayısı, IsBuyBoxWinner = true olan ASIN sayısı; kanal: IsFulfilledByAmazon → FBA, PrimeInformation.IsPrime → SF (Prime), aksi MFN; puan: SellerFeedbackRating.SellerPositiveFeedbackRating',
    function () { return '—'; }, ['OFFERS'], 'Mağaza adı SP-API’de yok; BB-07 ile herkese açık profil sayfasından okunur (örnek veri). SF çıkarımı UNVERIFIED.', ['UNVERIFIED']);
  add('BB-07', 'Buy box', 'Rakip adını nasıl buluyoruz', ['Teklifteki SellerId', 'Amazon’un herkese açık satıcı profili sayfası mağaza adını gösterir; uygulama dışında okunur ve tarihle saklanır', 'Mağaza adı'],
    'ad = /sp?seller=<SellerId> sayfasının başlığı; SellerId → ad eşlemesi önbellekte (fetchedAt); eşleme yoksa SellerId gösterilir',
    function () { return 'Önbellek tarihli; bu demo canlı çağrı yapmaz'; }, ['OFFERS', 'SP_PROFILE'],
    'Sayfa robots.txt ile botlara kapalı ve kullanım koşulları otomatik erişimi yasaklar; elle veya tek seferlik, önbellekli bir okuma önerilir. SP-API yalnızca SellerId verir.', ['manuel']);
  add('BB-03', 'Buy box', 'Kim kazanıyor, ne kadar ucuz', ['Kazanan teklif', 'Kutuyu kim aldıysa o fiyat + gönderim avantajı', 'Kazanan fiyat ile senin fiyatın farkı ₺'],
    'fark = senin landed fiyatın (deal varsa deal fiyatı) − kazananın ListingPrice + Shipping', function () { return '—'; }, ['OFFERS']);
  add('BB-04', 'Buy box', 'Fiyat savaşı', ['ANY_OFFER_CHANGED olayları', 'Rakipler art arda fiyat kırıyorsa kutu fiyatı başa baş noktasına iner', 'Uyarı + başa baş fiyatı'],
    'son N günde aynı ASIN için ≥ K olay, her olayda BuyBoxPrices.LandedPrice düşüyor ve toplam düşüş ≥ eşik; PRICING_HEALTH olayları ayrıca listelenir',
    function (P) { return P.PRICE_WAR_DAYS + ' gün, en az ' + P.PRICE_WAR_MIN_EVENTS + ' olay, düşüş ≥ ' + pc(P.PRICE_WAR_DROP); }, ['NOTIF'], 'ANY_OFFER_CHANGED’ın TR kapsamı UNVERIFIED.', ['UNVERIFIED']);
  add('BB-06', 'Buy box', 'Kutuyu geri alma kolu', ['Fiyat, kanal, teklif durumu', 'Fiyat FOEP üstündeyse fiyat; fiyat yetiyor ama kazanan Prime’lıysa kanal; teklif uygun değilse teklif', 'Önerilen kol'],
    'FOEP ≠ VALID_FOEP → teklifi düzelt; landed > FOEP → fiyatı FOEP’e çek (kazanan Prime’lı ve sen MFN ise “FBA/SF’ye taşı veya fiyatı düşür”); landed ≤ FOEP ve kazanan Prime’lı, sen MFN → FBA/SF; aksi gönderim hızı ve hesap metrikleri',
    function () { return '—'; }, ['FOEP', 'OFFERS', 'PERF']);
  add('CH-01', 'Kanal & Prime', 'Kanal karışımı', ['SKU kanalı', 'FBA ve SF Prime rozeti taşır, MFN taşımaz', 'SKU, adet, ciro payı'],
    'kanal: FBA = FBA envanteri + IsFulfilledByAmazon; SF = PrimeInformation.IsPrime ve IsFulfilledByAmazon değil; aksi MFN; pay = kanal toplamı / genel toplam (Kasım S&T)', function () { return '—'; }, ['ST', 'OFFERS', 'INV'],
    'SF çıkarımı UNVERIFIED.', ['UNVERIFIED']);
  add('CH-02', 'Kanal & Prime', 'Prime payı ve Prime / MFN dönüşüm', ['Prime grubu (FBA + SF), MFN', 'Prime rozeti filtre trafiği ve güven getirir', 'Prime payı, iki grubun dönüşümü'],
    'Prime payı = (FBA + SF) adet veya ciro / toplam; dönüşüm = Σ adet / Σ oturum (oturum ağırlıklı)', function () { return '—'; }, ['ST']);
  add('CH-05', 'Kanal & Prime', 'MFN ürünle deal', ['Deal, kanal', 'Deal rozeti ve Prime’a özel indirim Prime rozetli tekliflerde güçlüdür', '“Deal etkisi düşük, Prime’a taşı”'],
    'kanal = MFN ve RUNNING/UPCOMING DEAL içinde', function (P) { return 'Deal rozeti çarpanı MFN ×' + String(P.DEAL_BADGE_MFN).replace('.', ',') + ', Prime ×' + String(P.DEAL_BADGE_PRIME).replace('.', ','); }, ['PROMO', 'OFFERS'], 'Prime Exclusive Discount yalnızca Prime rozetli teklifte açılır.', ['varsayım']);
  add('DL-01', 'Deal & kupon', 'Deal durumu', ['Promotions durumu ve issue', 'Hata olan deal görünmez; bitmesine az kalan deal planlama ister', 'Canlı / yaklaşan / bastırılmış / bitiyor'],
    'canlı = RUNNING ve ERROR yok; yaklaşan = UPCOMING ve ERROR yok; bastırılmış = FAILED veya bir item’da ERROR; bitiyor = canlı ve endDate − bugün ≤ eşik', function (P) { return 'Bitiyor: ≤ ' + P.DEAL_ENDING_DAYS + ' gün'; }, ['PROMO']);
  add('DL-03', 'Deal & kupon', 'Deal fiyatında birim marj', ['Deal fiyatı', 'Deal fiyatı komisyonu ve marjı birlikte düşürür', 'Deal marjı ₺ ve %'],
    'MRJ-01 müşteri fiyatı = deal fiyatı (FIXED_PRICE benefit.price) ile; komisyon deal fiyatından', function () { return '—'; }, ['PROMO', 'FEES', 'INPUT']);
  add('DL-04', 'Deal & kupon', 'Kupon maliyeti ve getirisi', ['Kupon kullanımı', 'Her kullanımda indirim + kullanım ücreti marjdan çıkar', 'Kupon maliyeti, satış / maliyet, adet başına maliyet'],
    'maliyet = budgetSpent (= totalDiscount + ücret); satış / maliyet = sales / budgetSpent; adet başına = budgetSpent / redemptions; kupon öncesi marj = SKU’ların kuponsuz MRJ-01 ortalaması; kırmızı: adet başına ≥ marj; sarı: ≥ eşik × marj',
    function (P) { return 'Sarı eşik ' + pc(P.COUPON_COST_WARN) + ' marj'; }, ['CPERF', 'FIN']);
  add('DL-05', 'Deal & kupon', 'Fiyat artışı rozeti siler', ['Liste fiyatı, referans fiyat', 'Fiyat referansın (WasPrice) üstüne çıkınca indirim hesabı bozulur, rozet görünmez', '“Deal rozeti kaybolur” uyarısı'],
    'liste fiyatı > WasPrice (getCompetitiveSummary referencePrices)', function () { return '—'; }, ['CS', 'LST'], 'TR kuralı dokümanda yok.', ['varsayım']);
  add('DL-06', 'Deal & kupon', 'Deal performansı ve ücreti', ['Deal raporu, ücret', 'Görüntülenme satışa ne kadar dönüyor, ücret neydi', 'Görüntülenme, adet, ciro, ücret'],
    'GET_PROMOTION_PERFORMANCE_REPORT glanceViews, unitsSold, revenue; dönüşüm = unitsSold / glanceViews; ücret = Σ SellerDealPaymentEvent.totalAmount (dealId)', function () { return '—'; }, ['PPERF', 'FIN']);
  add('LST-01', 'Listing', 'Bastırılmış listing nedeni', ['Listings issues', 'Issue kategorisi ve enforcement aksiyonu neden görünmediğini söyler', 'Kategori, mesaj, eksik özellik'],
    'issues[] severity = ERROR ve enforcements.actions ∈ LISTING_SUPPRESSED / SEARCH_SUPPRESSED / CATALOG_ITEM_REMOVED; kategori = categories[] (LISTING hariç ilk); gün = bugün − lastUpdatedDate',
    function () { return '—'; }, ['LST', 'NOTIF'], 'Gün, listing’in son güncellemesinden sayılır (vekil).', ['UNVERIFIED']);
  add('LST-03', 'Listing', 'Bozuk varyasyon ailesi', ['relationships (VARIATION, parentSkus)', 'Bedenler tek ana ürün altında değilse müşteri bedeni seçemez, yorumlar bölünür, sıralama zayıflar', 'Bozuk aile ve etkilenen SKU'],
    'aynı model (itemName’den beden çıkarılınca) birden fazla parentSkus altında → bölünmüş; bedenli SKU’nun parentSkus’u yok → ana ürünsüz (ayakkabı ve giyim)', function () { return '—'; }, ['LST']);
  add('LST-04', 'Listing', 'Düzeltme listesi (CSV)', ['Bastırılmış, askıda, bozuk varyasyon', 'Tek dosyada sku, asin, sorun kodu, mesaj, özellik', 'İndirilebilir liste'],
    'satırlar: LST-01 (issue code), STK-14 (STRANDED), LST-03 (VARIATION, parent_sku)', function () { return '—'; }, ['LST', 'STRAND']);
  add('RT-01', 'İade', 'İade oranı', ['İade ve satış adedi', 'Çok iade edilen ürün sıralamada ve buy box’ta geriler', 'SKU ve hesap iade oranı'],
    'iade oranı = Kasım iade adedi (FBA: return-date, MFN/SF: Return request date) / Kasım unitsOrdered', function () { return '—'; }, ['RET', 'RETM', 'ST']);
  add('RT-02', 'İade', 'İade nedenleri ve beden payı', ['İade nedeni', 'Beden kaynaklı iade, beden tablosu ile önlenebilir', 'Neden payı, beden payı'],
    'neden payı = neden adedi / toplam iade; beden payı = (TOO_SMALL + TOO_LARGE) / toplam', function (P) { return 'Beden nedenleri: ' + P.RT_SIZE_REASONS.join(', '); }, ['RET', 'RETM'],
    'Reason kodları örnek kod (dokümanda enum yok).', ['UNVERIFIED']);
  add('RT-03', 'İade', 'Yüksek iadeli ürün', ['SKU iade oranı', 'Hesap ortalamasının çok üstündeki iade sayfa veya ürün sorunudur', 'Bayrak ve düzeltme önerisi'],
    'son N ay iade ≥ en az adet ve oran ≥ çarpan × hesap ortalaması (aynı pencere); beden payı ≥ %50 → beden tablosu, aksi açıklama/görsel',
    function (P) { return P.RT_WINDOW_MONTHS + ' ay, en az ' + P.RT_MIN_RETURNS + ' iade, ×' + P.RT_HIGH_MULT + ' ortalama'; }, ['RET', 'RETM', 'ST']);
  add('HL-02', 'Hesap sağlığı', 'Metriği hangi ürünler sürüklüyor', ['MFN ve SF siparişleri', 'Geç gönderim satıcı gönderimli siparişlerden gelir; en çok sipariş alan SKU’lar en çok etkiler', 'SKU başına sipariş ve pay'],
    'Kasım ShipmentEvent’lerinden MFN/SF SKU başına sipariş sayısı; pay = SKU sipariş / toplam satıcı gönderimli sipariş', function (P) { return 'İlk ' + P.HL_DRIVER_TOP + ' SKU'; }, ['FIN', 'PERF'],
    'Hangi siparişin geç kaldığı (ship-by tarihleri) Restricted rol ister; demo SKU düzeyinde kalır.');
  add('AKS-01', 'Özet', 'Aksiyon öncesi / sonrası', ['Uygulanan aksiyon', 'Aksiyonun etkilemesi beklenen metrik uygulama anında kaydedilir, sonra yeniden ölçülür', 'Önce, sonra, fark'],
    'önce = işaretleme anındaki metrik (STK-10: stok günü, BB-05: buy box %, CH-04: dönüşüm %, MRJ-02/03: birim marj, LST-02: bekleyen stok, STK-13: 181+ adet, ADS: boşa reklam ₺, DL-02: gereken deal fiyatı, STK-07: eksik adet ₺); sonra = sonraki veri yenilemesinde aynı metrik',
    function () { return '—'; }, ['ENGINE'], 'Aksiyon kaydı uygulama içidir (tarayıcıda localStorage), SP-API’den gelmez.');

  // ================================================================== taxes, profit target, easy P&L, Sponsored Brands
  add('PNL-16', 'Aylık P&L', 'Faturalardaki KDV (indirilebilir)', ['Amazon ücret, reklam ve kargo faturaları', 'Bu faturaların içindeki KDV’yi, devlete ödeyeceğin satış KDV’sinden düşersin', 'Geri kazanılan KDV ₺ (+)'],
    'fatura KDV payı = oran / (1 + oran); indirilebilir = pay × (komisyon + FBA ücreti + depolama + inbound + deal/kupon ücreti + kendi kargon) + Σ ProductAdsPaymentEvent.taxValue',
    function (P) { return 'Fatura KDV oranı ' + pc(P.INVOICE_KDV_RATE) + ' (Maliyetlerim’den değişir). ' + P.TAX_NOTE; }, ['FIN', 'INPUT', 'TAX'],
    'Bir cümleyle: Amazon’a ve kargoya ödediğin faturaların içinde KDV var; bu KDV’yi devlete ödeyeceğin KDV’den düşersin. Ücretlerin KDV dahil geldiği varsayılır; muhasebecinle kontrol et.', ['varsayım']);
  add('PNL-17', 'Aylık P&L', 'E-ticaret stopajı', ['Hesabına yatan satış', 'Pazar yeri ödemeni yaparken KDV hariç satışın bir yüzdesini vergi olarak keser', 'Stopaj ₺'],
    'stopaj = stopaj oranı × KDV hariç net satış (ürün satışı + iade + kupon − KDV)', function (P) { return 'Varsayılan ' + pc(P.STOPAJ_RATE) + ' (Maliyetlerim’den değişir). ' + P.TAX_NOTE; }, ['FIN', 'TAX'],
    'Bir cümleyle: Amazon ödemeni yaparken satışının küçük bir yüzdesini vergi olarak keser; bu tutar yıllık gelir vergisinden düşülür, yani kaybolmaz ama o ay cebine girmez.', ['varsayım']);
  add('PNL-18', 'Aylık P&L', '₺100’lük satıştan cebine kalan', ['Ayın bütün satırları', 'Her kesinti ürün satışına bölünür ve ₺100 ile çarpılır', 'Her ₺100 satıştan kalan ₺'],
    'satır / ürün satışı × 100; satırlar: iade ve kupon, KDV (satıştaki − faturalardaki), komisyon, kargo ve FBA ücreti, depolama ve diğer Amazon ücretleri (tazminat düşülmüş), reklam, ürün maliyeti, stopaj, sabit gider; cebine kalan = satış + Σ satır (net kâr)',
    function () { return 'Satış = ₺100'; }, ['FIN', 'ADS', 'SB', 'INPUT', 'TAX'], 'Satırların toplamı satışa eşittir: ₺100 = cebine kalan + bütün kesintiler.');
  add('PNL-19', 'Aylık P&L', 'KDV (satış içinden), bir cümleyle', ['Satış fiyatı', 'Satış fiyatının içindeki KDV devlete gider, senin gelirin değil', 'KDV hariç satış'],
    'ürün KDV oranı = ürün için girdiğin oran, yoksa kategori oranı; KDV = fiyat × oran / (1 + oran)', function (P) { return 'Kategori: ayakkabı ' + pc(P.KDV_RATE.AYAKKABI) + ', giyim ' + pc(P.KDV_RATE.GIYIM) + ', aksesuar ' + pc(P.KDV_RATE.CANTA_AKSESUAR) + '. ' + P.TAX_NOTE; },
    ['INPUT', 'TAX'], 'Ürün başına oran Maliyetlerim’deki tabloda değiştirilebilir.', ['varsayım']);
  add('MRJ-04', 'Ürün marjı', 'Kârlılık hedefi durumu', ['Hedef net kâr %', 'Her ürünün birim marjı hedefle karşılaştırılır', 'Hedefte / hedefe yakın / zararda'],
    'net kâr % = birim marj (MRJ-01) / KDV hariç fiyat; hedefte: ≥ hedef; hedefe yakın: 0 ile hedef arası; zararda: birim marj < 0',
    function (P) { return 'Varsayılan hedef ' + pc(P.TARGET_MARGIN) + ' (Maliyetlerim veya Ürün marjı sayfasından değişir)'; }, ['ENGINE', 'INPUT']);
  add('MRJ-05', 'Ürün marjı', 'Hedef fiyat', ['Hedef, maliyetler', 'Marj fiyatla doğrusal değişir; hedef marjı veren fiyat bulunur', 'Hedef fiyat ₺'],
    'g(p) = birim marj(p) − hedef × KDV hariç fiyat(p); g doğrusal → p* = −g(0) × 1000 / (g(1000) − g(0)); düzeltme: p* kazanma fiyatının (FOEP) üstündeyse ve maliyetle çözülebiliyorsa “maliyet düşmeli”, aksi “fiyat p* olmalı”',
    function () { return 'Simülatörde “Hedef fiyatı bul”'; }, ['ENGINE', 'FOEP']);
  add('MRJ-06', 'Ürün marjı', 'Hedef maliyet', ['Hedef, fiyat', 'Ürün maliyeti marjdan bire bir düşer', 'Olması gereken en yüksek maliyet ₺'],
    'hedef maliyet = mevcut maliyet − (hedef × KDV hariç fiyat − birim marj); ≤ 0 ise maliyetle çözülmez', function () { return '—'; }, ['ENGINE', 'INPUT']);
  add('ADS-09', 'Reklam', 'Sponsored Brands', ['Marka reklamı (Brand Registry)', 'Marka araması ve kategori sayfasında logo ve ürünlerle görünür; yeni müşteri getirir', 'Harcama, satış, ROAS, markaya yeni müşteri payı'],
    'sbCampaigns kampanya düzeyinde: ROAS = sales / cost; markaya yeni = newToBrandPurchases / purchases; zayıf: ROAS < pay × verimli SP kovasının ROAS’ı',
    function (P) { return 'Pay ' + pc(P.SB_LOW_ROAS_SHARE); }, ['SB'], 'Yalnızca marka sahibine açık; ürün kırılımı yok, kampanya düzeyinde. v3 SB raporu önizlemede.', ['Ads API']);
  // ================================================================== pazaryeri karşılaştırma (Trendyol / Hepsiburada)
  add('PZR-01', 'Pazaryeri', 'Ürün eşleştirme (barkod, sonra SKU)', ['Amazon barkodu ve SKU’su; Trendyol barcode/stockCode; Hepsiburada barcode/merchantSku', 'Aynı ürün üç platformda farklı kimlik taşır; barkod (EAN) ortak anahtardır, yoksa senin verdiğin ürün kodu', 'Eşleşen ürün, eşleşmeyenler'],
    '1) Amazon product-id (product-id-type 4 = EAN, 3 = UPC) = Trendyol barcode = Hepsiburada katalog barcode → hbSku; 2) yoksa Amazon seller-sku = Trendyol stockCode = Hepsiburada merchantSku; 3) yoksa elle eşleştirme; her platform ürünü en çok bir Amazon ürününe bağlanır',
    function () { return 'Önce barkod, sonra SKU, sonra elle. Eşleşmeyen ürün karşılaştırmalara girmez.'; }, ['ALL', 'TY_INV', 'HB_PROD', 'HB_LST'],
    'Bir cümleyle: aynı ürünü üç yerde tanımak için barkoduna bakarız; barkod yoksa senin ürün koduna. Barkodsuz Amazon ürünü (product-id-type 1 = ASIN) yalnızca kodla eşleşir.');
  add('PZR-02', 'Pazaryeri', 'Fiyat paritesi bayrağı', ['Amazon fiyatı, Trendyol salePrice, Hepsiburada price veya kampanya finalPrice', 'Aynı ürün başka kanalında daha ucuzsa müşteri ve Amazon’un fiyat rekabeti kuralı bunu görür', 'Bayrak: Amazon %X pahalı'],
    'fark = (Amazon fiyatı − en ucuz diğer kanal fiyatı) / en ucuz diğer kanal fiyatı; bayrak: fark > eşik; Hepsiburada’da bugün geçerli pricings[].finalPrice varsa o fiyat alınır',
    function (P) { return 'Eşik ' + pc(P.PARITY_FLAG_PCT) + '; ±' + pc(P.PARITY_EQUAL_TOL) + ' içi “aynı fiyat”'; }, ['LST', 'TY_INV', 'HB_LST'],
    'Bir cümleyle: Amazon’daki fiyatın, kendi diğer mağazandaki fiyattan belirgin yüksekse işaretleriz; fiyatı Simülatörde denersin.', ['varsayım']);
  add('PZR-03', 'Pazaryeri', 'En ucuz kanal', ['Üç platformun fiyatı', 'En düşük fiyatlı kanal bulunur', 'En ucuz kanal ve fark'],
    'en ucuz = min(Amazon, Trendyol, Hepsiburada); eşleşmeyen platform karşılaştırmaya girmez', function () { return '—'; }, ['LST', 'TY_INV', 'HB_LST']);
  add('PZR-04', 'Pazaryeri', 'Birleşik stok günü', ['Her platformdaki stok ve günlük satış hızı', 'Toplam stok, toplam hıza bölünür: ürünün bütün kanallarda kaç gün daha satılabileceği', 'Birleşik stok günü'],
    'birleşik stok günü = (Amazon stok + Trendyol quantity + Hepsiburada availableStock) / (Amazon günlük hız + Trendyol hız + Hepsiburada hız); hız = PZR-09; toplam hız 0 ise “—”',
    function (P) { return 'Renk eşikleri Stok sayfasıyla aynı: < ' + P.COVER_RED + ' gün kırmızı, < ' + P.COVER_AMBER_LOW + ' sarı'; }, ['INV', 'TY_INV', 'HB_LST', 'TY_SET', 'HB_TX'],
    'Bir cümleyle: üç depodaki stoğu toplar, üç kanaldaki satış hızına böleriz.');
  add('PZR-05', 'Pazaryeri', 'Bir kanalda 0, diğerinde var', ['Platform başına stok ve hız', 'Bir kanalda stok bittiyse satış durur; aynı ürün başka kanalında duruyorsa oradan taşınabilir', 'Kart: “Amazon’da 0, Trendyol’da 40”'],
    'Amazon stok = 0 ve bir platformda stok > 0 → “Amazon’da 0, <platform>’da N” (en çok stoğu olan platform); platform stok = 0, Amazon stok > 0 ve platform hızı > 0 → “<platform>’da 0, Amazon’da N”',
    function () { return 'Stok 0 ve karşı kanalda > 0'; }, ['INV', 'LST', 'TY_INV', 'HB_LST'], 'Bir cümleyle: bir yerde bitmiş, başka yerde bekliyor; taşımayı düşün.');
  add('PZR-06', 'Pazaryeri', 'Platform başına birim kâr', ['Platform fiyatı, komisyon oranı, kargo, platform bedeli, ürün maliyeti', 'Aynı ürün her platformda farklı komisyon ve kargo öder; aynı maliyetle kıyaslanır', 'Adet başı kâr ve hedef durumu'],
    'birim kâr = fiyat − KDV − komisyon (oran × fiyat) − platform bedeli − kargo − ürün maliyeti (Maliyetlerim) − stopaj (oran × KDV hariç fiyat); kâr % = birim kâr / KDV hariç fiyat; durum MRJ-04 ile aynı (hedefte / hedefe yakın / zararda)',
    function (P) { return 'Hedef Maliyetlerim’deki oran (varsayılan ' + pc(P.TARGET_MARGIN) + ')'; }, ['FEES', 'TY_SET', 'TY_CARGO', 'HB_COM', 'HB_TX', 'INPUT'],
    'Ürün marjı sayfasındaki MRJ-01’den farkı: reklam, iade karşılığı, kupon ve fatura KDV’si burada üç platformda da yok (Trendyol/Hepsiburada API’si reklam ve iade verisini bu biçimde vermez). Üç kanal aynı formülle hesaplanır.');
  add('PZR-07', 'Pazaryeri', 'Trendyol komisyon oranı (satıştan türetilir)', ['Son satışların Sale satırları', 'Trendyol satış öncesi oran vermez; her satılan adedin satırında commissionRate yazar', 'Ürün başına komisyon oranı'],
    'oran = ortalama(commissionRate) o barkodun Sale satırlarında; satır yoksa mağaza ortalaması (“tahmini”). Hepsiburada: komisyon servisinden satış öncesi oran',
    function () { return 'Son 30 gün'; }, ['TY_SET', 'HB_COM'], 'Yeni ürünlerde satış yoksa oran tahminidir; Kurallar bunu “tahmini” yazar.', ['örnek oran']);
  add('PZR-08', 'Pazaryeri', 'Kargo ve platform bedeli (kayıtlardan)', ['Trendyol kargo faturası kalemleri; Hepsiburada muhasebe kayıtları', 'Platform kargo ve işlem bedelini sipariş başına keser; adet başına ortalaması alınır', 'Adet başı kargo ₺, platform bedeli ₺'],
    'Trendyol kargo = ortalama(cargo-invoice amount) ürünün siparişlerinde (orderNumber ile Sale satırına bağlanır); Hepsiburada kargo = (DeliveryProcessingFee + ShipmentCostSharingExpense) / Payment satırı; platform bedeli = ProcessingFeeExpense / Payment satırı; Trendyol platform hizmet bedeli fatura düzeyinde gelir, adede dağıtılmaz (0)',
    function () { return 'Kayıt yoksa mağaza ortalaması (“tahmini”)'; }, ['TY_CARGO', 'TY_SET', 'HB_TX'], 'Hepsiburada muhasebe alan adları kılavuzdan; OpenAPI şeması yayınlanmamış.', ['UNVERIFIED']);
  add('PZR-09', 'Pazaryeri', 'Platform satış hızı', ['Trendyol Sale satırları, Hepsiburada Payment satırları', 'Her satılan adet bir kayıt düşer; son 30 günün kaydı güne bölünür', 'Adet / gün'],
    'Trendyol hız = Sale satırı sayısı / 30; Hepsiburada hız = Payment satırı sayısı / 30; Amazon hızı Stok sayfasındaki v30 ile aynı',
    function (P) { return P.PLATFORM_VELOCITY_DAYS + ' gün'; }, ['TY_SET', 'HB_TX', 'PLAN']);
  // ---------------- Varyasyon sağlığı (FEAT-005)
  add('VAR-01', 'Varyasyon', 'Aile ve kırık aile tanımı', ['Katalog ilişkileri (parentAsins / childAsins)', 'Bir ebeveyn ve çocukları bir ailedir; kopuk veya yetim çocuk, çocuksuz ebeveyn, özellik uyumsuzluğu ya da bölünmüş aile aileyi kırık yapar', 'N aile kırık / M aile'],
    'aile = Catalog Items relationships: childAsins taşıyan her ebeveyn ASIN; çocuk = parentAsins bu ebeveyni gösteren SKU; kırık = VAR-02, VAR-03 veya VAR-04’ten en az biri',
    function () { return 'Kırık: kopuk / yetim çocuk, çocuksuz ebeveyn, özellik uyumsuzluğu veya bölünmüş aile'; }, ['CAT', 'LST'],
    'Bölünmüş ailede ikinci ebeveyn ayrı aile sayılmaz; çocukları ana ailede “kopuk” görünür.');
  add('VAR-02', 'Varyasyon', 'Kopuk ve yetim çocuk, çocuksuz ebeveyn', ['parentAsins, variationTheme', 'Ebeveyne bağlı olmayan beden ürün sayfasında seçilemez; müşteri onu ayrı aramada bulmak zorunda kalır, yorumlar birikmez', 'Kopuk / yetim çocuk listesi, çocuksuz ebeveyn'],
    'yetim = bedenli SKU (itemName’de beden var) ve relationships’te parentAsins yok; kopuk = aynı model adının çocuğu başka ebeveyn altında; çocuksuz = childAsins boş',
    function () { return 'Bedenli ürünler (ayakkabı, giyim); aksesuar aile kontrolüne girmez'; }, ['CAT', 'LST']);
  add('VAR-03', 'Varyasyon', 'Özellik uyumsuzluğu (beden, renk, başlık, marka)', ['attributes: size_name, color_name, brand, item_name; variationTheme', 'Çocuğun bedeni başlığıyla, markası ve teması ebeveynle uyuşmazsa beden seçici yanlış gösterir ve aile sayfası güveni kırar', 'SKU, alan, beklenen, bulunan'],
    'size_name ≠ başlıktaki beden; brand ≠ ebeveyn brand; variationTheme.theme ≠ ebeveyn teması; item_name (beden çıkarılınca) ≠ ebeveyn item_name',
    function () { return 'Her alan için birebir eşitlik'; }, ['CAT']);
  add('VAR-04', 'Varyasyon', 'Bölünmüş aile', ['Aynı model adı, birden fazla ebeveyn', 'Bedenler iki ayrı sayfada: yorumlar, sıralama ve reklam bölünür', 'Ana ebeveyn + kopuk çocuklar'],
    'LST-03 ile aynı test: itemName’den beden çıkarılınca aynı model birden fazla parentAsins altında → en çok çocuğu olan ebeveyn ana aile, diğerleri kopuk', function () { return '—'; }, ['CAT', 'LST'],
    'Listing & varyasyon sayfasındaki LST-03 ile aynı aileleri bulur; burada çözüm adımı ve etki eklenir.');
  add('VAR-05', 'Varyasyon', 'Etki tahmini', ['Etkilenen çocukların Kasım satışı', 'Kopuk, yetim veya uyumsuz çocuğun satışı ortak ürün sayfasından yararlanamaz; bu satış risk altındadır', 'Aile ve toplam etki ₺'],
    'etki = Σ etkilenen çocuk (kopuk + yetim + uyumsuz) için unitsOrdered × fiyat (Kasım); çocuksuz ebeveynde 0', function () { return 'Etkilenen çocuğun tüm Kasım satışı sayılır (varsayım)'; }, ['CAT', 'ST'],
    'Gerçek kayıp bunun bir kısmıdır; sıralama hemen değil haftalar içinde kaybedilir.', ['varsayım']);
  // ---------------- FBA stok izi (FEAT-005)
  add('FBZ-01', 'FBA stok izi', 'Zaman çizelgesi', ['Ledger detayı, düzeltmeler, tazminat, removal, gelen sevkiyat', 'Her adet için olaylar tarih sırasına dizilir: gönderildi → teslim alındı → kayboldu / hasar → bulundu / tazmin → removal → geri gönderildi', 'SKU başına zaman çizelgesi'],
    'olaylar: Fulfillment Inbound (gönderildi, teslim alındı), GET_LEDGER_DETAIL_VIEW_DATA Receipts, GET_FBA_FULFILLMENT_INVENTORY_ADJUSTMENTS_DATA reason (M kayıp, F bulundu, D hasar, E imha), GET_FBA_REIMBURSEMENTS_DATA, removal raporu; tarih + tür sırasıyla',
    function () { return 'Yalnızca hareketi olan SKU’lar listelenir'; }, ['LEDGERD', 'ADJ', 'REIMB', 'REMOVAL', 'INB', 'INB0']);
  add('FBZ-02', 'FBA stok izi', 'Kayıp adet = kayıp − bulunan', ['Düzeltme nedenleri M ve F', 'Depoda kaybolan adet sonra bulunabilir; net kayıp ikisinin farkıdır', 'Kayıp adet'],
    'kayıp = Σ |quantity| (reason M) − Σ quantity (reason F); hasar (D) ayrı izlenir', function () { return 'Tüm dönem'; }, ['ADJ']);
  add('FBZ-03', 'FBA stok izi', 'Tazminat eşlemesi', ['Tazminat satırı (sku, reason, tarih)', 'Tazminat aynı SKU’nun aynı türdeki kayıp / hasar olayına bağlanır; bağlanamayan tazminat tek başına görünür', 'Kayıp olayının “tazmin edildi” adımı'],
    'eşleşme: sku aynı, reason Lost_* ↔ M veya Damaged_* ↔ D, kayıp tarihi ≤ onay tarihi ≤ kayıp + REIMB_ELIGIBLE_DAYS', function (P) { return P.REIMB_ELIGIBLE_DAYS + ' gün pencere'; }, ['REIMB', 'ADJ']);
  add('FBZ-04', 'FBA stok izi', 'Tazmin bekleyen ve talep penceresi', ['Eşleşmemiş kayıp ve hasar adedi, ilk kayıp tarihi', 'Amazon kaybı belli bir süre kendi bulmayı dener; süre dolunca satıcı kayıp ve hasar için talep açabilir', 'Tazminat talebi aç listesi, bekleyen ₺'],
    'açık = kayıp + hasar − bulunan − tazmin edilen; açık > 0 ve bugün − ilk kayıp ≥ REIMB_ELIGIBLE_DAYS → talep listesi; ₺ = açık × ürün maliyeti; süresi dolmayan “bekliyor”',
    function (P) { return P.REIMB_ELIGIBLE_DAYS + ' gün (varsayım)'; }, ['ADJ', 'REIMB', 'INPUT'], 'Bekleme süresi ve tazminat tutarı Amazon politikasına göre değişir; ürün maliyeti ile değerlenir.', ['varsayım']);
  add('FBZ-05', 'FBA stok izi', 'İadede (removal) olan adet ve gelen sevkiyat farkı', ['Removal raporu, gelen sevkiyat teslim adedi', 'Geri çekme emri verilen adet depodan çıkar; gönderilen ile teslim alınan arasındaki fark tazminat adayıdır', 'İadede olan adet, Gelen sevkiyatta fark listesi'],
    'iadede = Σ in-process-quantity; fark = Σ max(0, QuantityShipped − QuantityReceived) (RECEIVING ve CLOSED sevkiyatlar); CLOSED + fark > 0 → tazminat adayı (STK-07 ile aynı)',
    function () { return 'Fark > 0'; }, ['REMOVAL', 'INB', 'INB0']);
  // ---------------- Listeleme hataları (FEAT-005)
  add('HAT-01', 'Listeleme hataları', 'Hatalı ürün tanımı ve sayım', ['Listing özellikleri, ürün tipi tanımı, issues[]', 'Yanlış ürün tipi, eksik zorunlu özellik, görsel ve başlık kuralı ihlali, çift listing: her biri ürünü hatalı yapar', 'Hatalı ürün sayısı'],
    'hatalı ürün = HAT-02…05’ten en az biri olan SKU; sayım SKU bazında (bir üründe birden fazla sorun tek sayılır)', function () { return 'En az 1 sorun'; }, ['LSTD', 'PTD']);
  add('HAT-02', 'Listeleme hataları', 'Yanlış ürün tipi → komisyon farkı', ['productType, ürün tipi tanımının ücret kategorisi', 'Komisyon ürün tipine göre kesilir; yanlış tipte her satıştan fazla komisyon gider ve ürün yanlış rafta görünür', 'Ürün başına ayda fazla komisyon ₺'],
    'listelenen tipin kategorisi ≠ SKU’nun gerçek kategorisi → fark = Kasım unitsOrdered × fiyat × (REFERRAL_RATE[listelenen] − REFERRAL_RATE[gerçek])',
    function (P) { return 'Örnek oranlar: ayakkabı ' + pc(P.REFERRAL_RATE.AYAKKABI) + ', giyim ' + pc(P.REFERRAL_RATE.GIYIM) + ', çanta-aksesuar ' + pc(P.REFERRAL_RATE.CANTA_AKSESUAR); }, ['LSTD', 'PTD', 'FEES', 'ST'],
    'Gerçek kategori Product Fees tahmininden; negatif fark (yanlış tipte daha ucuz komisyon) de hatadır, ₺ eksi gösterilir.');
  add('HAT-03', 'Listeleme hataları', 'Eksik zorunlu özellik', ['requiredAttributes, attributes', 'Zorunlu özellik boşsa ürün filtrelerde çıkmaz; beden, renk, malzeme, cinsiyet alıcının süzdüğü alanlardır', 'SKU ve eksik alan listesi'],
    'eksik = doğru ürün tipinin requiredAttributes’inde olup attributes’te boş olan alan (ana görsel HAT-04’te); önem issues[] ERROR ise ERROR, yoksa WARNING',
    function () { return 'Zorunlu alan boş'; }, ['LSTD', 'PTD']);
  add('HAT-04', 'Listeleme hataları', 'Görsel ve başlık kuralı', ['main_product_image_locator, item_name', 'Ana görsel yoksa veya kurala uymazsa listing bastırılır; tamamı büyük harf, promosyon ifadesi veya çok uzun başlık arama kalitesini düşürür', 'Görsel ve başlık sorunları'],
    'görsel: locator boş veya issues[] main_product_image_locator; başlık: uzunluk > TITLE_MAX_LEN, harflerin tümü büyük, promosyon kelimesi (İNDİRİM, FIRSAT, KAMPANYA, ÜCRETSİZ KARGO)',
    function (P) { return 'Başlık en fazla ' + P.TITLE_MAX_LEN + ' karakter'; }, ['LSTD']);
  add('HAT-05', 'Listeleme hataları', 'Çift listing (barkod)', ['externally_assigned_product_identifier', 'Aynı barkod iki SKU’da ise aynı ürün iki sayfaya bölünür: yorumlar, sıralama ve reklam ikiye ayrılır', 'Çift listing çiftleri'],
    'aynı EAN / UPC değerini taşıyan SKU’lar bir çift; her SKU satırında karşı SKU yazılır', function () { return 'Aynı barkod ≥ 2 SKU'; }, ['LSTD', 'ALL']);
  add('HAT-06', 'Listeleme hataları', 'Görünürlük kaybı tahmini', ['Filtre özelliği eksik ürünlerin Kasım cirosu', 'Filtrede çıkmayan ürün o aramaların tümünü kaçırır; cironun bir payı kayıp sayılır', 'Ayda görünürlük kaybı ₺'],
    'kayıp = Σ (size, color, material veya target_gender eksik SKU) Kasım unitsOrdered × fiyat × VISIBILITY_LOSS_SHARE', function (P) { return pc(P.VISIBILITY_LOSS_SHARE) + ' (varsayım)'; }, ['LSTD', 'ST'],
    'Pay örnektir; gerçek etki kategori ve rekabete göre değişir.', ['varsayım']);
  // ---------------- Metrik etkisi (MET): 90-day daily series, period comparison, exact bridges, correlation on daily changes
  add('MET-01', 'Metrik etkisi', 'Günlük seri ve kaynakları', ['Sales & Traffic raporu (gün × SKU), Listings Items, Promotion Performance raporu, Ads API', 'Her metrik kendi kaynağından günlük okunur: satış / trafik / seçki SP-API raporlarından, deal kendi raporundan, reklam Amazon Ads API’den (SP-API değil)', '90 günlük hesap ve SKU serisi'],
    'gms = orderedProductSales − iptal; units, sessions (GV), buyBoxPercentage, ASP = ciro / adet; aktif ASIN = o gün satılabilir listing; deal_gms = deal günlerindeki satış; ad_spend / ad_ops Ads raporundan', function () { return 'Seri 90 gün, günlük'; }, ['ST', 'LST', 'PPERF', 'ADS'],
    'Reklam metrikleri ayrı yetki ister (Ads API). Bu demoda tüm seri örnek veridir.');
  add('MET-02', 'Metrik etkisi', 'Dönem karşılaştırması (eşit pencere)', ['Seçilen pencere: 7 / 14 / 30 / 90 gün', 'Mevcut dönem = son N gün; önceki dönem = ondan önceki N gün. Toplamlar toplanır; oranlar (dönüşüm, ASP, ROAS, buy box) pencere üstünden yeniden hesaplanır, günlük oranların ortalaması alınmaz', 'Dönem değeri, önceki değer, fark, % fark'],
    'cur = Σ son N gün; prev = Σ önceki N gün; oran = Σ pay / Σ payda; % fark = (cur − prev) / prev; prev = 0 → “—”', function () { return 'N ∈ {7, 14, 30, 90}; 90 günde önceki dönem yok'; }, ['ENGINE']);
  add('MET-03', 'Metrik etkisi', 'GMS köprüsü (tam ayrışım)', ['Önceki ve mevcut dönem net GMS, adet, ASP (GMS / adet)', 'GMS = adet × ortalama fiyat. Fark iki bacağa ayrılır: adet etkisi ve fiyat / karışım etkisi. Simetrik iki dönem yöntemi: bacaklar farkı TAM olarak toplar, açıklanamayan kalan yok. Aynı net GMS serisi: köprünün sonu, Özet’teki rakam ve tek cümle aynı sayıdır', 'Önceki GMS → adet etkisi → ASP etkisi → mevcut GMS'],
    'ΔGMS = Δadet × (ASP₀ + ASP₁) / 2 + ΔASP × (adet₀ + adet₁) / 2; yuvarlama kalanı en büyük bacağa yazılır, gösterilen bacaklar da tam toplar', function () { return 'Kalan = 0 (tam)'; }, ['ST', 'ENGINE'],
    'Buy box, seçki, deal ve reklam köprüye bacak olarak EKLENMEZ: birbiriyle örtüşür, çift sayar; yanında “eşlik eden sürücü” olarak gösterilir (MET-05).');
  add('MET-04', 'Metrik etkisi', 'Adet köprüsü (GV × dönüşüm)', ['Önceki ve mevcut dönem oturum ve adet', 'Adet = oturum × dönüşüm; aynı tam ayrışım: trafik etkisi + dönüşüm etkisi', 'Önceki adet → GV etkisi → dönüşüm etkisi → mevcut adet'],
    'Δadet = ΔGV × (CVR₀ + CVR₁) / 2 + ΔCVR × (GV₀ + GV₁) / 2', function () { return 'Kalan = 0 (tam)'; }, ['ST', 'ENGINE']);
  add('MET-05', 'Metrik etkisi', 'Eşlik eden sürücüler', ['Buy box %, aktif ASIN, deal cirosu, reklam harcaması: dönem farkları', 'Bu metrikler ciroyu dönüşüm ve trafik üzerinden etkiler; köprüyle aynı anda gösterilir ama toplanmaz', 'Her sürücü için fark ve etkilenen SKU sayısı'],
    'fark = cur − prev; etkilenen SKU = buy box’ı ≥ 1 puan değişen / son 7 günde oturumu sıfırlanan / deal cirosu değişen / reklam harcaması değişen SKU sayısı', function () { return 'Buy box eşiği 1 puan'; }, ['ST', 'LST', 'PPERF', 'ADS']);
  add('MET-06', 'Metrik etkisi', 'Sürücü tablosu ve arkadaki 3 SKU', ['Her metriğin dönem ve önceki değeri, SKU serileri', 'Metrik başına fark, % fark ve GMS ile korelasyon; hareketin arkasındaki ilk 3 SKU metriğin kendi biriminde |Δ| (oranlarda ağırlıklı) ile sıralanır', 'Mutlak etkiye göre sıralı tablo'],
    'sıra = |% fark| azalan; top3 = SKU |Δ| × ağırlık (dönüşümde GV, ASP ve buy box’ta adet / GV) azalan', function () { return 'İlk 3 SKU'; }, ['ST', 'ENGINE']);
  add('MET-07', 'Metrik etkisi', 'Korelasyon (günlük değişimler)', ['İki metriğin günlük serisi', 'Pearson r seviyeler değil GÜNLÜK DEĞİŞİMLER üzerinden; yalnızca iki metriğin de tanımlı olduğu günler; CORR_MIN_N gözlemden az ise “yeterli veri yok”. Birlikte hareket gösterir, nedensellik değil', 'Korelasyon matrisi, hücreye tıklayınca saçılım'],
    'r = Σ(Δx − Δx̄)(Δy − Δȳ) / √(Σ(Δx − Δx̄)² Σ(Δy − Δȳ)²); n < CORR_MIN_N → null; sabit seri → null', function (P) { return 'En az ' + P.CORR_MIN_N + ' gözlem (7 ve 14 günlük pencerede yetersiz)'; }, ['ENGINE'],
    'Birlikte hareket, nedensellik değil. AI açıklaması yok.');
  add('MET-08', 'Metrik etkisi', 'Zaman çizelgesi olayları', ['Deal başlangıç / bitiş, fiyat değişikliği, stok bitişi, buy box kaybı, listing bastırma, askıda stok, sevkiyat teslim', 'Olaylar tarih ekseninde işaretlenir; işarete gelince hangi SKU’ları etkilediği görünür', 'Zaman çizelgesindeki işaretler'],
    'olay tarihi seçili pencerede ise işaret; kaynak: Promotions, Listings issues, FBA inventory, ANY_OFFER_CHANGED, Fulfillment Inbound', function () { return '8 olay türü'; }, ['PROMO', 'LST', 'INV', 'NOTIF', 'INB']);
  add('MET-09', 'Metrik etkisi', 'Tek cümlelik özet', ['Aynı dönem toplamları', 'Kural metni: GMS % farkı, GV ve dönüşüm % farkı, buy box ve stokta olmayan ASIN önceki→mevcut, deal ve reklam farkı; grafikteki seriden hesaplanır, AI yazmaz', 'Bir cümle'],
    '“GMS ±%: GV ±% ve dönüşüm ±%; buy box a→b, stokta olmayan ASIN x→y, deal cirosu ±%, reklam harcaması ±%.”', function () { return 'Deal ve reklam ≥ %10 farkta yazılır'; }, ['ENGINE']);
  var CAUSAL = [
    { girdi: 'Gönderim kanalı (FBA / SF / MFN)', mekanizma: 'FBA ve SF teklifleri Prime rozeti taşır: Prime filtresi, hızlı teslimat, kutuda avantaj', cikti: 'Trafik ve dönüşüm', kural: 'CH-01, CH-02, CH-03, CH-04, CH-05, ADS-03', kaynak: 'getItemOffersBatch (IsFulfilledByAmazon, PrimeInformation), Sales & Traffic' },
    { girdi: 'Fiyat (rakiplere göre)', mekanizma: 'Öne çıkan teklif (buy box) en uygun fiyat + gönderim + satıcı metriğine gider', cikti: 'Dönüşüm', kural: 'BB-01, BB-02, BB-03, BB-04, BB-05, BB-06, BB-07, SIM-03, SIM-08', kaynak: 'getFeaturedOfferExpectedPriceBatch, getItemOffersBatch' },
    { girdi: 'Deal ve kupon fiyatı', mekanizma: 'Deal fiyatı referans fiyatın yeterince altında değilse bastırılır; rozet tıklama ve dönüşüm getirir', cikti: 'Trafik, dönüşüm, marj', kural: 'SIM-04, DL-01, DL-02, DL-03, DL-04, DL-05, DL-06, MRJ-03', kaynak: 'Promotions API, getCompetitiveSummary' },
    { girdi: 'Stok', mekanizma: 'Stok bitince trafik ve satış durur, sıralama düşer; fazla stok depolama ücreti yakar', cikti: 'Adet, kâr', kural: 'STK-01…13, ADS-02', kaynak: 'getInventorySummaries, GET_FBA_INVENTORY_PLANNING_DATA, Fulfillment Inbound' },
    { girdi: 'Reklam bütçesi', mekanizma: 'Gösterim → tıklama (CTR) → oturum → satış (dönüşüm)', cikti: 'Oturum, adet, ROAS', kaynak: 'Ads API spAdvertisedProduct (ayrı yetki), Sales & Traffic', kural: 'ADS-01…09' },
    { girdi: 'Listing kalitesi', mekanizma: 'Eksik görsel/özellik listingi bastırır; bozuk varyasyon bedeni seçilemez kılar', cikti: 'Görünürlük', kural: 'LST-01, LST-02, LST-03, LST-04', kaynak: 'Listings Items (issues, relationships)' },
    { girdi: 'Ürün maliyeti, vergi ve hedef', mekanizma: 'Satıştan KDV, Amazon ücretleri, kargo, reklam, maliyet ve stopaj düşülür; hedefin altındaki ürüne fiyat veya maliyet düzeltmesi önerilir', cikti: 'Cebine kalan, hedef durumu', kural: 'PNL-16, PNL-17, PNL-18, PNL-19, MRJ-04, MRJ-05, MRJ-06', kaynak: 'Finances API + satıcı girdisi' },
    { girdi: 'Diğer pazaryerlerindeki fiyat ve stok', mekanizma: 'Aynı ürün kendi diğer mağazanda daha ucuzsa Amazon fiyat rekabeti bunu görür; bir kanalda biten stok başka kanalda bekliyor olabilir; komisyon ve kargo platforma göre değişir', cikti: 'Fiyat paritesi, birleşik stok günü, platform başına kâr', kural: 'PZR-01, PZR-02, PZR-03, PZR-04, PZR-05, PZR-06, PZR-07, PZR-08, PZR-09', kaynak: 'All Listings raporu + Trendyol / Hepsiburada satıcı API’leri (örnek veri)' },
    { girdi: 'Katalog kalitesi (varyasyon, ürün tipi, özellikler)', mekanizma: 'Kırık aile bedeni seçilemez kılar ve yorumları böler; yanlış ürün tipi fazla komisyon keser; eksik özellik ürünü filtrelerden düşürür; çift listing sıralamayı böler', cikti: 'Görünürlük, komisyon, dönüşüm', kural: 'VAR-01, VAR-02, VAR-03, VAR-04, VAR-05, HAT-01, HAT-02, HAT-03, HAT-04, HAT-05, HAT-06', kaynak: 'Catalog Items, Listings Items (attributes, issues), Product Type Definitions' },
    { girdi: 'FBA depo hareketleri (kayıp, hasar, iade)', mekanizma: 'Depoda kaybolan veya hasar gören adet satılamaz; tazminat eşleşmezse para geri gelmez; removal ile çekilen adet stoktan düşer; gelen sevkiyat farkı tazminat adayıdır', cikti: 'Kayıp adet, tazminat ₺, stok', kural: 'FBZ-01, FBZ-02, FBZ-03, FBZ-04, FBZ-05, STK-07', kaynak: 'GET_LEDGER_DETAIL_VIEW_DATA, inventory adjustments, reimbursements, removal raporu, Fulfillment Inbound' },
    { girdi: 'Metriklerin zaman içindeki hareketi', mekanizma: 'Ciro = adet × fiyat, adet = oturum × dönüşüm; iki dönem farkı tam ayrışımla bacaklara bölünür; buy box, seçki, deal ve reklam eşlik eden sürücüdür; günlük değişimler üzerinden korelasyon birlikte hareketi gösterir', cikti: 'GMS köprüsü, sürücü tablosu, korelasyon', kural: 'MET-01, MET-02, MET-03, MET-04, MET-05, MET-06, MET-07, MET-08, MET-09', kaynak: 'Sales & Traffic (günlük), Listings Items, Promotion Performance, Ads API' },
    { girdi: 'Operasyon (gönderim, iptal, takip)', mekanizma: 'Kötü metrik buy box payını düşürür, hesabı riske atar', cikti: 'Kutu, hesap durumu, iade', kural: 'HL-01, HL-02, RT-01, RT-02, RT-03, RT-04', kaynak: 'GET_V2_SELLER_PERFORMANCE_REPORT' }
  ];
  var BY = {};
  R.forEach(function (r) { BY[r.id] = r; });
  var X = { RULES: R, CAUSAL: CAUSAL, SOURCES: SRC, rule: function (id) { return BY[id] || null; },
    MODULE_ORDER: ['Özet', 'Metrik etkisi', 'Aylık P&L', 'Ürün marjı', 'Fiyat simülatörü', 'Stok', 'Reklam', 'Buy box', 'Kanal & Prime', 'Deal & kupon', 'Listing', 'Varyasyon', 'Listeleme hataları', 'İade', 'Hesap sağlığı', 'FBA stok izi', 'Pazaryeri'] };
  if (typeof module === 'object' && module.exports) module.exports = X; else root.RULES = X;
})(typeof self !== 'undefined' ? self : this);
