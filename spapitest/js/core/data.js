/* Joins raw SP-API / Ads API mock responses into one per-SKU model. Pure; no DOM. */
(function (root) {
  function amt(x) { return x ? (x.CurrencyAmount !== undefined ? x.CurrencyAmount : (x.Amount !== undefined ? x.Amount : +x.amount)) : 0; }
  function daysBetween(a, b) { return Math.round((Date.parse(b.slice(0, 10)) - Date.parse(a.slice(0, 10))) / 86400000); }
  function parseTr(s) { return typeof s === 'number' ? s : parseFloat(String(s).replace(/\./g, '').replace(',', '.')); }

  function finAggregate(fe, skuChannel) {
    var E = fe.payload.FinancialEvents, by = {}, out = { bySku: by, storage: 0, ltsf: 0, inbound: 0, reimb: 0, ads: 0, dealFees: 0,
      couponFees: 0, adsTax: 0, sellerOrders: { MFN: 0, SF: 0 }, orders: 0, dayPrice: {} };
    function s(k) { return by[k] || (by[k] = { principal: 0, units: 0, commission: 0, fba: 0, promo: 0, promoUnits: 0, refundPrincipal: 0, refundCommission: 0, refundUnits: 0 }); }
    E.ShipmentEventList.forEach(function (ev) {
      out.orders++;
      var day = ev.PostedDate.slice(0, 10), ch = null;
      ev.ShipmentItemList.forEach(function (it) {
        var a = s(it.SellerSKU), q = it.QuantityShipped;
        ch = ch || skuChannel[it.SellerSKU];
        a.units += q;
        it.ItemChargeList.forEach(function (c) {
          if (c.ChargeType === 'Principal') {
            a.principal += amt(c.ChargeAmount);
            var dp = out.dayPrice[it.SellerSKU] || (out.dayPrice[it.SellerSKU] = {});
            var d = dp[day] || (dp[day] = { p: 0, q: 0 }); d.p += amt(c.ChargeAmount); d.q += q;
          }
        });
        it.ItemFeeList.forEach(function (f) {
          if (f.FeeType === 'Commission') a.commission += amt(f.FeeAmount);
          else if (f.FeeType === 'FBAPerUnitFulfillmentFee') a.fba += amt(f.FeeAmount);
        });
        (it.PromotionList || []).forEach(function (p) { a.promo += amt(p.PromotionAmount); a.promoUnits += q; });
      });
      if (ch === 'MFN' || ch === 'SF') out.sellerOrders[ch]++;
    });
    E.RefundEventList.forEach(function (ev) {
      ev.ShipmentItemAdjustmentList.forEach(function (it) {
        var a = s(it.SellerSKU);
        a.refundUnits += it.QuantityShipped || 1;
        it.ItemChargeAdjustmentList.forEach(function (c) { if (c.ChargeType === 'Principal') a.refundPrincipal += amt(c.ChargeAmount); });
        it.ItemFeeAdjustmentList.forEach(function (f) { if (f.FeeType === 'Commission' || f.FeeType === 'RefundCommission') a.refundCommission += amt(f.FeeAmount); });
      });
    });
    E.ServiceFeeEventList.forEach(function (ev) {
      ev.FeeList.forEach(function (f) {
        if (f.FeeType === 'FBAStorageFee') out.storage += amt(f.FeeAmount);
        else if (f.FeeType === 'FBALongTermStorageFee') out.ltsf += amt(f.FeeAmount);
        else if (f.FeeType === 'FBAInboundTransportationFee') out.inbound += amt(f.FeeAmount);
        if (ev.SellerSKU && (f.FeeType === 'FBAStorageFee' || f.FeeType === 'FBALongTermStorageFee')) {
          var a = s(ev.SellerSKU); a.storage = (a.storage || 0) + amt(f.FeeAmount);
        }
      });
    });
    E.AdjustmentEventList.forEach(function (ev) { if (ev.AdjustmentType === 'FBAInventoryReimbursement') out.reimb += amt(ev.AdjustmentAmount); });
    E.ProductAdsPaymentEventList.forEach(function (ev) { out.ads += amt(ev.baseValue); out.adsTax += -amt(ev.taxValue); });
    E.SellerDealPaymentEventList.forEach(function (ev) { out.dealFees += amt(ev.totalAmount); });
    E.CouponPaymentEventList.forEach(function (ev) { out.couponFees += amt(ev.TotalAmount); });
    return out;
  }

  function buildModel(raw, inputs, P) {
    var meta = raw.meta, M = P.MONTH, months = meta.months;
    var skus = {}, list = [];
    var offersByAsin = {}, foepBySku = {}, refByAsin = {}, feeBySku = {}, fbaPrev = {}, invBySku = {}, planBySku = {}, strandedBySku = {};
    raw.item_offers_batch.responses.forEach(function (r) { var p = r.body.payload; offersByAsin[p.ASIN] = p; });
    raw.foep_batch.responses.forEach(function (r) { foepBySku[r.request.sku] = r.body; });
    raw.competitive_summary.responses.forEach(function (r) { refByAsin[r.body.asin] = r.body.referencePrices; });
    raw.fees_estimates.responses.forEach(function (r) { feeBySku[r.FeesEstimateIdentifier.IdValue] = r; });
    raw.fba_fee_preview.rows.forEach(function (r) { fbaPrev[r.sku] = r; });
    raw.fba_inventory_summaries.payload.inventorySummaries.forEach(function (r) { invBySku[r.sellerSku] = r; });
    raw.fba_inventory_planning.rows.forEach(function (r) { planBySku[r.sku] = r; });
    raw.fba_stranded.rows.forEach(function (r) { strandedBySku[r.sku] = r; });
    var profileById = {};   // FEAT-003: public seller profile mock (seller_profiles.json) → store name per SellerId
    (((raw.seller_profiles || {}).profiles) || []).forEach(function (p) { profileById[p.sellerId] = p; });
    // barcode (EAN/UPC) from the All Listings report: product-id when product-id-type is 4 (EAN) or 3 (UPC); ASIN-only rows have none
    var barcodeBySku = {};
    ((raw.merchant_listings_all || {}).rows || []).forEach(function (r) { if (r['product-id-type'] === '4' || r['product-id-type'] === '3') barcodeBySku[r['seller-sku']] = r['product-id']; });

    // FEAT-005: catalog items by ASIN (+ parent ASIN → parent SKU), listing attributes by SKU, ledger detail / adjustments by SKU
    var catByAsin = {}, catParents = {}, parentSkuByAsin = {}, laBySku = {}, ledgerBySku = {}, adjBySku = {}, ptDefs = {};
    (((raw.catalog_items || {}).items) || []).forEach(function (it) {
      catByAsin[it.asin] = it;
      if (it._parentSku) { catParents[it._parentSku] = it; parentSkuByAsin[it.asin] = it._parentSku; }
    });
    (((raw.listings_attributes || {}).items) || []).forEach(function (it) { laBySku[it.sku] = it; });
    (((raw.fba_ledger_detail || {}).rows) || []).forEach(function (r) { (ledgerBySku[r.MSKU] = ledgerBySku[r.MSKU] || []).push(r); });
    (((raw.fba_inventory_adjustments || {}).rows) || []).forEach(function (r) { (adjBySku[r.sku] = adjBySku[r.sku] || []).push(r); });
    (((raw.product_type_definitions || {}).definitions) || []).forEach(function (d) { ptDefs[d.productType] = d; });
    function catalogOf(asin) {
      var c = catByAsin[asin];
      if (!c) return null;
      var rel = (c.relationships[0] && c.relationships[0].relationships[0]) || null;
      var img = c.images && c.images[0] && c.images[0].images.filter(function (i) { return i.variant === 'MAIN'; })[0];
      return { attributes: c.attributes, relationships: rel, parentAsin: rel && rel.parentAsins ? rel.parentAsins[0] : null,
        parentSku: rel && rel.parentAsins ? (parentSkuByAsin[rel.parentAsins[0]] || null) : null,
        theme: rel && rel.variationTheme ? rel.variationTheme.theme : null, image: img ? img.link : null };
    }
    // channel per SKU first (D5) — needed for finance aggregation
    var chan = {};
    raw.listings_items.items.forEach(function (it) {
      var asin = it.summaries[0].asin, off = offersByAsin[asin];
      var mine = off ? off.Offers.filter(function (o) { return o.MyOffer; })[0] : null;
      var fba = !!(invBySku[it.sku] && mine && mine.IsFulfilledByAmazon);
      var sf = !fba && !!(mine && mine.PrimeInformation && mine.PrimeInformation.IsPrime && !mine.IsFulfilledByAmazon);
      chan[it.sku] = fba ? 'FBA' : (sf ? 'SF' : 'MFN');
    });
    var fin = {};
    months.forEach(function (m) { fin[m] = finAggregate(raw['financial_events_' + m], chan); });

    var st = {}, ads = {};
    months.forEach(function (m) {
      st[m] = {}; raw['sales_traffic_' + m].salesAndTrafficByAsin.forEach(function (r) { st[m][r.sku] = r; });
      ads[m] = {}; raw['ads_sp_advertised_product_' + m].rows.forEach(function (r) { ads[m][r.advertisedSku] = r; });
    });

    var returnsBy = {};
    months.forEach(function (mo) { returnsBy[mo] = {}; });
    function addRet(mo, sku, q, sellable, reason) {
      if (!returnsBy[mo]) return;
      var x = returnsBy[mo][sku] || (returnsBy[mo][sku] = { units: 0, sellable: 0, reasons: {} });
      x.units += q; if (sellable) x.sellable += q;
      x.reasons[reason] = (x.reasons[reason] || 0) + q;
    }
    raw.fba_customer_returns.rows.forEach(function (r) {
      addRet(r['return-date'].slice(0, 7), r.sku, r.quantity, r['detailed-disposition'] === 'SELLABLE', r.reason);
    });
    raw.mfn_returns.rows.forEach(function (r) {
      addRet(r['Return request date'].slice(0, 7), r['Merchant SKU'], r['Return quantity'], r.Condition === 'SELLABLE', r['Return reason']);
    });
    var returns = returnsBy[M];

    // promotions
    var promoBySku = {};
    raw.promotions.promotions.forEach(function (p) {
      var items = (p.selection && p.selection.selectionDetails && p.selection.selectionDetails.items) || [];
      items.forEach(function (it) {
        var arr = promoBySku[it.sku] || (promoBySku[it.sku] = []);
        var err = (it.issues || []).filter(function (i) { return i.severity === 'ERROR'; });
        var rec = { promotionId: p.promotionId, type: p.promotionType, title: p.promotionTitle, status: p.status,
          start: p.schedule.startDate.slice(0, 10), end: p.schedule.endDate.slice(0, 10), errors: err };
        if (p.promotionType === 'DEAL') rec.dealPrice = it.benefit && it.benefit.price ? it.benefit.price.amount : null;
        if (p.promotionType === 'COUPON') {
          var d = p.benefit.discount;
          rec.couponType = d.type; rec.couponValue = d.type === 'AMOUNT_OFF' ? d.amountOff.amount : d.percentOff / 100;
        }
        arr.push(rec);
      });
    });

    // inbound shipments
    var ib = raw.inbound_plans, shipments = [];
    Object.keys(ib.shipments).forEach(function (sid) {
      var sh = ib.shipments[sid], v0 = ib.v0ShipmentItems[sh.shipmentConfirmationId];
      var items = v0 ? v0.payload.ItemData.map(function (x) { return { sku: x.SellerSKU, shipped: x.QuantityShipped, received: x.QuantityReceived }; }) : [];
      var shipDate = sh.dates.readyToShipWindow.start.slice(0, 10), eta = sh.selectedDeliveryWindow.endDate.slice(0, 10);
      var inTransit = ['SHIPPED', 'IN_TRANSIT', 'DELIVERED', 'CHECKED_IN'].indexOf(sh.status) >= 0;
      var daysSinceShip = daysBetween(shipDate, meta.today);
      shipments.push({ shipmentId: sid, confirmationId: sh.shipmentConfirmationId, status: sh.status, fc: sh.destination.warehouseId,
        shipDate: shipDate, eta: eta, items: items, daysSinceShip: daysSinceShip,
        overdue: inTransit && daysSinceShip > 14,
        etaDays: sh.status === 'RECEIVING' ? 2 : Math.max(1, daysBetween(meta.today, eta)) });
    });

    raw.listings_items.items.forEach(function (it) {
      var sku = it.sku, sum = it.summaries[0], asin = sum.asin;
      var cat = P.PRODUCT_TYPE_CATEGORY[sum.productType] || P.DEFAULT_CATEGORY;
      var off = offersByAsin[asin], mine = off ? off.Offers.filter(function (o) { return o.MyOffer; })[0] : null;
      var price = it.offers && it.offers.length ? +it.offers[0].price.amount
        : (strandedBySku[sku] ? strandedBySku[sku]['your-price'] : (planBySku[sku] ? planBySku[sku]['your-price'] : (mine ? mine.ListingPrice.Amount : 0)));
      var fe = feeBySku[sku], fd = fe ? fe.FeesEstimate.FeeDetailList : [];
      var refFee = 0, fbaFee = 0;
      fd.forEach(function (d) { if (d.FeeType === 'ReferralFee') refFee = d.FinalFee.Amount; if (d.FeeType === 'FBAFees') fbaFee = d.FinalFee.Amount; });
      var estPrice = fe ? fe.FeesEstimateIdentifier.PriceToEstimateFees.ListingPrice.Amount : price;
      var channel = chan[sku];
      if (channel === 'FBA' && !fbaFee && fbaPrev[sku]) fbaFee = fbaPrev[sku]['expected-fulfillment-fee-per-unit'];
      var k = inputs.kdv[sku] !== undefined ? inputs.kdv[sku] : (inputs.kdvByCat[cat] !== undefined ? inputs.kdvByCat[cat] : P.KDV_RATE[cat]);
      var m = {};
      months.forEach(function (mo) {
        var r = st[mo][sku], a = ads[mo][sku];
        var sess = r ? r.trafficByAsin.sessions : 0, units = r ? r.salesByAsin.unitsOrdered : 0;
        m[mo] = { sessions: sess, units: units, sales: r ? r.salesByAsin.orderedProductSales.amount : 0,
          bb: r ? r.trafficByAsin.buyBoxPercentage / 100 : 0, cvr: sess ? units / sess : 0,
          ads: a ? { impressions: a.impressions, clicks: a.clicks, cost: a.cost, sales7d: a.sales7d, units: a.unitsSoldClicks7d,
            cpc: a.clicks ? a.cost / a.clicks : 0, ctr: a.impressions ? a.clicks / a.impressions : 0, adsCvr: a.clicks ? a.unitsSoldClicks7d / a.clicks : 0,
            campaignName: a.campaignName } : null };
      });
      var inv = null, pl = planBySku[sku], iv = invBySku[sku];
      if (channel === 'FBA' && iv) {
        var d = iv.inventoryDetails, ais = 0;
        Object.keys(pl || {}).forEach(function (key) { if (/^estimated-ais-/.test(key)) ais += pl[key]; });
        inv = { fulfillable: d.fulfillableQuantity, inboundWorking: d.inboundWorkingQuantity, inboundShipped: d.inboundShippedQuantity,
          inboundReceiving: d.inboundReceivingQuantity,
          inboundTotal: d.inboundWorkingQuantity + d.inboundShippedQuantity + d.inboundReceivingQuantity,
          reserved: d.reservedQuantity, unfulfillable: d.unfulfillableQuantity, researching: d.researchingQuantity.totalResearchingQuantity,
          ageBuckets: pl ? { '0-90': pl['inv-age-0-to-90-days'], '91-180': pl['inv-age-91-to-180-days'], '181-270': pl['inv-age-181-to-270-days'],
            '271-365': pl['inv-age-271-to-365-days'], '365+': pl['inv-age-365-plus-days'] } : null,
          v7: pl ? pl['units-shipped-t7'] / 7 : 0, v30: pl ? pl['units-shipped-t30'] / 30 : 0, v60: pl ? pl['units-shipped-t60'] / 60 : 0,
          v90: pl ? pl['units-shipped-t90'] / 90 : 0, storageNextMonth: pl ? pl['estimated-storage-cost-next-month'] : 0, aisNextMonth: ais,
          excessReport: pl ? pl['estimated-excess-quantity'] : 0, daysOfSupply: pl ? pl['days-of-supply'] : null,
          alert: pl ? pl.alert : '', recommendedAction: pl ? pl['recommended-action'] : '' };
      }
      var stock = inv ? inv.fulfillable : ((it.fulfillmentAvailability[0] || {}).quantity || 0);
      var v30 = inv ? inv.v30 : m[M].units / P.DAYS_IN_MONTH;
      var fo = foepBySku[sku], foRes = fo ? fo.featuredOfferExpectedPriceResults[0] : null;
      var foep = { status: foRes ? foRes.resultStatus : 'OFFER_NOT_FOUND',
        priceToWin: foRes && foRes.featuredOfferExpectedPrice ? foRes.featuredOfferExpectedPrice.listingPrice.amount : null,
        featuredSellerId: foRes && foRes.currentFeaturedOffer ? foRes.currentFeaturedOffer.offerIdentifier.sellerId : null };
      var refs = refByAsin[asin] || [], ref = { wasPrice: null, competitivePrice: null, ownT30Low: null };
      refs.forEach(function (r) { if (r.name === 'WasPrice') ref.wasPrice = r.price.amount; if (r.name === 'CompetitivePrice') ref.competitivePrice = r.price.amount; });
      var dp = fin[M].dayPrice[sku];
      if (dp) Object.keys(dp).forEach(function (day) { var x = dp[day].p / dp[day].q; if (ref.ownT30Low === null || x < ref.ownT30Low) ref.ownT30Low = x; });
      var issues = it.issues || [];
      var suppressed = issues.some(function (i) { return i.enforcements && i.enforcements.actions.some(function (a) { return /SUPPRESSED|REMOVED/.test(a.action); }); });
      var promos = promoBySku[sku] || [];
      var deal = null, coupon = null;
      promos.forEach(function (p) {
        var live = p.status === 'RUNNING' && p.start <= meta.today && p.end >= meta.today;
        if (p.type === 'DEAL' && live && !p.errors.length) deal = { pct: 1 - p.dealPrice / price, price: p.dealPrice, end: p.end, promotionId: p.promotionId };
        if (p.type === 'COUPON' && live) coupon = { tl: p.couponType === 'AMOUNT_OFF' ? p.couponValue : p.couponValue * price, promotionId: p.promotionId };
      });
      var f = fin[M].bySku[sku] || { units: 0, promoUnits: 0 };
      var ret = returns[sku] || { units: 0, sellable: 0, reasons: {} };
      var cost = (typeof module === 'object' && module.exports ? require('./inputs.js') : root.INPUTS).costOf(inputs, sku, cat, price / (1 + k));
      var cogs = cost.total;
      var competitors = off ? off.Offers.filter(function (o) { return !o.MyOffer; }).map(function (o) {
        var prof = profileById[o.SellerId] || null;
        return { sellerId: o.SellerId, name: prof ? prof.storeName : null, profileUrl: prof ? prof.profileUrl : null,
          price: o.ListingPrice.Amount + (o.Shipping ? o.Shipping.Amount : 0), fba: o.IsFulfilledByAmazon,
          prime: !!(o.PrimeInformation && o.PrimeInformation.IsPrime), winner: o.IsBuyBoxWinner,
          rating: o.SellerFeedbackRating ? o.SellerFeedbackRating.SellerPositiveFeedbackRating : null,
          feedbackCount: o.SellerFeedbackRating ? o.SellerFeedbackRating.FeedbackCount : null };
      }) : [];
      var arrivals = [];
      shipments.forEach(function (sh) {
        if (sh.status === 'CLOSED' || sh.status === 'CANCELLED') return;
        sh.items.forEach(function (x) {
          if (x.sku !== sku) return;
          var pending = sh.status === 'RECEIVING' ? x.shipped - x.received : x.shipped;
          if (pending > 0) arrivals.push({ qty: pending, etaDays: sh.overdue ? null : sh.etaDays, status: sh.status, confirmationId: sh.confirmationId, overdue: sh.overdue });
        });
      });
      // SIM-09: is the SKU unable to sell today, and since when (suppressed → listing lastUpdatedDate,
      // stranded → date-stranded, stock 0 → day after the last Kasım ShipmentEvent)
      var downtime = null, mStart = M + '-01', mDays = P.DAYS_IN_MONTH;
      if (suppressed || strandedBySku[sku] || stock === 0) {
        var reason = suppressed ? 'suppressed' : (strandedBySku[sku] ? 'stranded' : 'oos'), since;
        if (reason === 'suppressed') since = sum.lastUpdatedDate.slice(0, 10);
        else if (reason === 'stranded') since = strandedBySku[sku]['date-stranded'].slice(0, 10);
        else {
          var last = dp ? Object.keys(dp).sort().pop() : null;
          since = last ? new Date(Date.parse(last) + 86400000).toISOString().slice(0, 10) : mStart;
        }
        var live = Math.max(0, Math.min(mDays, daysBetween(mStart, since)));
        downtime = { reason: reason, since: since, liveDays: live };
      }
      var sm = {
        sku: sku, asin: asin, barcode: barcodeBySku[sku] || null, parentSku: (it.relationships[0] && it.relationships[0].relationships[0].parentSkus[0]) || null,
        title: sum.itemName, productType: sum.productType, feeCategory: cat, sizeTier: fbaPrev[sku] ? fbaPrev[sku]['product-size-tier'] : null,
        channel: channel, prime: channel !== 'MFN', price: price, kdvRate: k,
        fees: { referralRate: estPrice ? refFee / estPrice : P.REFERRAL_RATE[cat], referral: refFee, fba: fbaFee },
        months: m, inv: inv, stock: stock, v30: v30, arrivals: arrivals, downtime: downtime,
        offers: { mine: mine, competitors: competitors, ourWin: !!(mine && mine.IsBuyBoxWinner) },
        foep: foep, ref: ref, listing: { status: sum.status, issues: issues, suppressed: suppressed, stranded: !!strandedBySku[sku],
          lastUpdated: sum.lastUpdatedDate },
        promos: promos, deal: deal, coupon: coupon,
        couponShare: coupon && f.units && f.promoUnits ? f.promoUnits / f.units : P.COUPON_REDEEM_SHARE,
        couponShareFromData: !!(coupon && f.units && f.promoUnits),
        returns: { units: ret.units, sellable: ret.sellable, rate: m[M].units ? ret.units / m[M].units : 0, reasons: ret.reasons },
        cogs: cogs, cogsSource: cost.source, cost: cost, kdvSource: inputs.kdv[sku] !== undefined ? 'girdi' : 'kategori',
        tax: { invoice: inputs.invoiceKdvRate, stopaj: inputs.stopajRate },
        shippingPerUnit: channel === 'FBA' ? 0 : inputs.shipping[channel],
        returnsByMonth: {},
        fin: {},
        catalog: catalogOf(asin),
        listingDetail: laBySku[sku] ? { productType: laBySku[sku].productType, attributes: laBySku[sku].attributes, issues: laBySku[sku].issues || [] } : null,
        ledger: ledgerBySku[sku] || [],
        adjustments: adjBySku[sku] || []
      };
      months.forEach(function (mo) { sm.fin[mo] = fin[mo].bySku[sku] || null; sm.returnsByMonth[mo] = returnsBy[mo][sku] || { units: 0, sellable: 0, reasons: {} }; });
      skus[sku] = sm; list.push(sm);
    });
    var families = {};
    list.forEach(function (s) { var k = s.parentSku || s.sku; (families[k] = families[k] || []).push(s.sku); });
    return { meta: meta, params: P, inputs: inputs, skus: skus, list: list, families: families, shipments: shipments, fin: fin,
      catalogParents: catParents, ptDefs: ptDefs,
      settlement: raw.settlement_v2.rows.map(function (r) {
        return { id: r['settlement-id'], start: r['settlement-start-date'].slice(0, 10), end: r['settlement-end-date'].slice(0, 10),
          deposit: r['deposit-date'].slice(0, 10), total: parseTr(r['total-amount']) };
      }),
      health: raw.seller_performance_v2, raw: raw };
  }
  var D = { buildModel: buildModel, finAggregate: finAggregate };
  if (typeof module === 'object' && module.exports) module.exports = D; else root.DATA = D;
})(typeof self !== 'undefined' ? self : this);
