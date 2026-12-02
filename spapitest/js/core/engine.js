/* Deterministic rule engine. Pure functions over the model from data.js. Every output row carries ruleIds[]. */
(function (root) {
  var F = (typeof module === 'object' && module.exports) ? require('./format.js') : root.FMT;

  function median(a) {
    a = a.filter(function (x) { return isFinite(x); }).sort(function (x, y) { return x - y; });
    if (!a.length) return 0;
    var m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }
  function sum(a, f) { var t = 0; a.forEach(function (x) { t += f ? f(x) : x; }); return t; }
  function shortTitle(s) {
    var t = s.title.replace(/ Beden$/, '');
    return t.length > 46 ? t.slice(0, 44) + '…' : t;
  }
  function cache(model, key, fn) { model._c = model._c || {}; if (!(key in model._c)) model._c[key] = fn(); return model._c[key]; }

  // ------------------------------------------------------------ unit margin (MRJ-01)
  function fulfilFor(s, P, channelOverride) {
    var ch = channelOverride || s.channel;
    if (ch === 'FBA') {
      if (s.channel === 'FBA') return { tl: s.fees.fba, label: 'FBA gönderim ücreti' };
      var tier = P.DEFAULT_TIER_BY_CATEGORY[s.feeCategory];
      return { tl: P.FBA_FEE[tier], label: 'FBA gönderim ücreti (tahmini, ' + tier.toLowerCase() + ')' };
    }
    return { tl: s.shippingPerUnit, label: 'Kendi kargon (' + ch + ')' };
  }
  function adsPerUnit(s, P) {
    var mo = s.months[P.MONTH];
    return mo.ads && mo.ads.cost ? mo.ads.cost / Math.max(1, mo.units) : 0;
  }
  /* opts: {price, dealPct, couponTL, channel} — price is the list price (KDV dahil). */
  function unitMargin(s, opts, P) {
    opts = opts || {};
    var price = opts.price !== undefined ? opts.price : s.price;
    var dealPct = opts.dealPct || 0;
    var cust = price * (1 - dealPct);
    var k = s.kdvRate, r = s.fees.referralRate;
    var kdv = cust * k / (1 + k);
    var commission = r * cust;
    var ful = fulfilFor(s, P, opts.channel);
    var coupon = (opts.couponTL || 0) * (opts.couponTL ? s.couponShare : 0);
    var apu = opts.adsPerUnit !== undefined ? opts.adsPerUnit : adsPerUnit(s, P);
    var rho = s.returns.rate;
    var prov = rho * (ful.tl + P.REFUND_ADMIN_SHARE * commission);
    var tx = s.tax || { invoice: 0, stopaj: 0 }, ir = tx.invoice / (1 + tx.invoice);
    var kdvBack = ir * (commission + ful.tl + prov);          // PNL-16: Amazon ücreti ve kargo faturasındaki KDV indirilir
    var stopaj = tx.stopaj * (cust - kdv);                    // PNL-17: KDV hariç satış üzerinden
    var margin = cust - kdv - commission - ful.tl - s.cogs - apu - coupon - prov - stopaj + kdvBack;
    var net = cust - kdv;
    return { price: price, customerPrice: cust, dealPct: dealPct, kdv: kdv, commission: commission, commissionRate: r,
      fulfil: ful.tl, fulfilLabel: ful.label, cogs: s.cogs, cogsSource: s.cogsSource, adsPerUnit: apu, coupon: coupon,
      couponShare: s.couponShare, returnProvision: prov, returnRate: rho, kdvBack: kdvBack, stopaj: stopaj, netPrice: net,
      margin: margin, marginPct: net > 0 ? margin / net : 0, ruleIds: ['MRJ-01'] };
  }
  /* Margin is linear in price → solve the same function the waterfall uses (SIM-07). */
  function breakEvenPrice(s, opts, P) {
    var o = Object.assign({}, opts || {}, { adsPerUnit: adsPerUnit(s, P) });
    var m0 = unitMargin(s, Object.assign({}, o, { price: 0 }), P).margin;
    var m1 = unitMargin(s, Object.assign({}, o, { price: 1000 }), P).margin;
    if (m1 === m0) return null;
    return -m0 * 1000 / (m1 - m0);
  }

  // ------------------------------------------------------------ ads stats
  function adsStats(model) {
    return cache(model, 'adsStats', function () {
      var M = model.params.MONTH, rows = model.list.map(function (s) { return s.months[M].ads; }).filter(Boolean);
      return {
        medianCtr: median(rows.filter(function (a) { return a.impressions > 0; }).map(function (a) { return a.ctr; })),
        medianCvr: median(rows.filter(function (a) { return a.clicks > 0; }).map(function (a) { return a.adsCvr; })),
        medianCpc: median(rows.filter(function (a) { return a.clicks > 0; }).map(function (a) { return a.cpc; }))
      };
    });
  }

  // ------------------------------------------------------------ buy box / deal helpers
  function cWin(s, P) {
    var mo = s.months[P.MONTH], bb = mo.bb;
    var denom = mo.sessions * (bb + P.LOST_BB_CONVERSION * (1 - bb));
    return denom > 0 ? mo.units / denom : 0;
  }
  function buyBoxAt(s, landed) {
    var st = s.foep.status;
    if (st === 'NO_COMPETING_OFFER') return { win: true, priceToWin: null, gapTL: 0, status: st };
    if (st !== 'VALID_FOEP') return { win: false, priceToWin: null, gapTL: null, status: st };
    var ptw = s.foep.priceToWin;
    return { win: landed <= ptw + 0.005, priceToWin: ptw, gapTL: landed - ptw, status: st };
  }
  function maxDealPrice(s, P) {
    var was = s.ref.wasPrice, low = s.ref.ownT30Low, cands = [];
    if (was) cands.push(was * (1 - P.DEAL_MIN_DISCOUNT_VS_WAS));
    if (low) cands.push(low);
    if (!cands.length) cands.push(s.price * (1 - P.DEAL_MIN_DISCOUNT_VS_WAS));
    return Math.floor(Math.min.apply(null, cands) * 100) / 100;
  }
  function dealAt(s, price, dealPct, P) {
    var maxP = maxDealPrice(s, P), dp = price * (1 - dealPct);
    var eligible = dealPct > 0 && dp <= maxP + 0.01;
    return { active: dealPct > 0, eligible: eligible, dealPrice: dp, maxDealPrice: maxP, neededPrice: maxP,
      neededPct: price > 0 ? Math.max(0, 1 - maxP / price) : 0, ruleIds: ['SIM-04'] };
  }

  // ------------------------------------------------------------ simulator (SIM-01…08)
  function currentOpts(s) {
    return { price: s.price, dealPct: s.deal ? s.deal.pct : 0, couponTL: s.coupon ? s.coupon.tl : 0, extraAdsTL: 0 };
  }
  function simCore(s, o, model) {
    var P = model.params, M = P.MONTH, mo = s.months[M];
    var cur = currentOpts(s);
    var deal = dealAt(s, o.price, o.dealPct || 0, P);
    var effDeal = deal.eligible ? o.dealPct : 0;
    var cust = o.price * (1 - effDeal);
    var custNow = s.price * (1 - (s.deal ? s.deal.pct : 0));
    var bb = buyBoxAt(s, cust), bbNowState = buyBoxAt(s, custNow);
    var bbNow = mo.bb, bbSim = bbNow;
    if (bb.win !== bbNowState.win) bbSim = bb.win ? Math.max(bbNow, P.BB_SHARE_WHEN_WON) : Math.min(bbNow, P.BB_SHARE_WHEN_LOST);
    if (bb.status === 'OFFER_NOT_ELIGIBLE' || bb.status === 'OFFER_NOT_FOUND') bbSim = bbNow;
    var cw = cWin(s, P);
    var pf = custNow > 0 ? Math.pow(cust / custNow, -P.ELASTICITY) : 1;
    var dealMult = s.prime ? P.DEAL_BADGE_PRIME : P.DEAL_BADGE_MFN;
    var badge = (deal.eligible ? dealMult : 1) / (s.deal ? dealMult : 1) * ((o.couponTL > 0 ? P.COUPON_BADGE : 1) / (cur.couponTL > 0 ? P.COUPON_BADGE : 1));
    // SIM-09: a SKU that cannot sell today is projected from its live (pre-downtime) days
    var liveDays = s.downtime ? s.downtime.liveDays : P.DAYS_IN_MONTH;
    var sessW = liveDays > 0 ? mo.sessions * 7 / liveDays : 0;
    var convSim = cw * badge * (bbSim * pf + P.LOST_BB_CONVERSION * (1 - bbSim));
    var organicW = sessW * convSim;
    var st = adsStats(model), a = mo.ads;
    var cpc = a && a.clicks ? a.cpc : st.medianCpc, acvr = a && a.clicks ? a.adsCvr : st.medianCvr;
    var extra = o.extraAdsTL || 0;
    var extraClicksM = cpc > 0 ? extra / cpc : 0;
    var extraUnitsM = bb.win ? extraClicksM * acvr : 0;
    var unitsW = organicW + extraUnitsM * 7 / P.DAYS_IN_MONTH;
    var um = unitMargin(s, { price: o.price, dealPct: effDeal, couponTL: o.couponTL || 0 }, P);
    var unitsM = unitsW * P.DAYS_IN_MONTH / 7;
    var profit = unitsM * um.margin - extra;
    return { opts: o, customerPrice: cust, fees: { referral: um.commission, referralRate: um.commissionRate, fba: s.channel === 'FBA' ? um.fulfil : 0 },
      margin: um, buyBox: bb, bbShare: bbSim, deal: deal, conversion: sessW > 0 ? organicW / sessW : 0, cWin: cw,
      sessionsWeek: sessW, extraClicksMonth: extraClicksM, extraUnitsMonth: extraUnitsM, unitsWeek: unitsW, unitsMonth: unitsM,
      monthlyProfit: profit, revenueMonth: unitsM * cust };
  }
  function downtimeLabel(d) {
    return d.reason === 'oos' ? 'Stok yok' : (d.reason === 'suppressed' ? 'Listing bastırılmış' : 'Stok askıda (stranded)');
  }
  function simulate(s, opts, model) {
    var P = model.params;
    var o = Object.assign(currentOpts(s), opts || {});
    var now = simCore(s, currentOpts(s), model), r = simCore(s, o, model);
    var down = s.downtime;
    // Selling stopped (stock 0 / suppressed / stranded): today's units and profit are 0; r is the after-fix projection
    // and deltas are measured against the after-fix projection at today's settings (SIM-09).
    r.current = { unitsWeek: down ? 0 : now.unitsWeek, monthlyProfit: down ? 0 : now.monthlyProfit, margin: now.margin.margin,
      win: now.buyBox.win, conversion: down ? 0 : now.conversion };
    r.downtime = down ? { reason: down.reason, since: down.since, liveDays: down.liveDays, baseUnitsWeek: now.unitsWeek, baseProfit: now.monthlyProfit } : null;
    r.deltaUnitsWeek = r.unitsWeek - now.unitsWeek;
    r.deltaProfit = r.monthlyProfit - now.monthlyProfit;
    r.breakEven = breakEvenPrice(s, { dealPct: r.deal.eligible ? o.dealPct : 0, couponTL: o.couponTL || 0 }, P);
    r.priceToWin = s.foep.status === 'VALID_FOEP' ? s.foep.priceToWin : null;
    r.priceToWinList = r.priceToWin !== null ? (r.deal.eligible && o.dealPct ? r.priceToWin / (1 - o.dealPct) : r.priceToWin) : null;
    r.maxDealListPrice = o.dealPct > 0 ? r.deal.maxDealPrice / (1 - o.dealPct) : null;
    r.ruleIds = ['SIM-01', 'SIM-02', 'SIM-03', 'SIM-04', 'SIM-05', 'SIM-06', 'SIM-07', 'SIM-08', 'MRJ-01'].concat(down ? ['SIM-09'] : []);
    var ch = ['Müşteri fiyatı ' + F.price(r.customerPrice)];
    if (r.buyBox.status === 'VALID_FOEP') {
      ch.push(r.buyBox.win ? 'kutu sende (≤ ' + F.price(r.priceToWin) + ')' : 'kutu rakipte (kazanmak için ≤ ' + F.price(r.priceToWin) + ')');
    } else if (r.buyBox.status === 'NO_COMPETING_OFFER') ch.push('rakip teklif yok, kutu sende');
    else ch.push('teklif kutuya uygun değil');
    ch.push(Math.abs(r.conversion - now.conversion) > 0.0005 ? 'dönüşüm ' + F.pct(now.conversion) + ' → ' + F.pct(r.conversion) : 'dönüşüm ' + F.pct(r.conversion));
    ch.push(F.num(r.unitsWeek, 1) + ' adet/hafta');
    ch.push('aylık kâr ' + F.tl(r.monthlyProfit));
    if (down) ch.unshift(downtimeLabel(down) + ', ' + F.dateShort(down.since) + ' itibarıyla: şu an 0 adet', 'düzeltilince');
    r.chain = ch;
    return r;
  }

  // ------------------------------------------------------------ stock helpers (STK)
  function cover(s) { return s.v30 > 0 ? s.stock / s.v30 : null; }
  function coverBand(c, P) {
    if (c === null) return 'none';
    if (c < P.COVER_RED) return 'red';
    if (c < P.COVER_AMBER_LOW) return 'amber';
    if (c <= P.COVER_GREEN_HIGH) return 'green';
    return 'amber-high';
  }
  function replenishQty(s, P) {
    if (!s.inv) return 0;
    return Math.ceil(Math.max(0, P.TARGET_COVER * s.inv.v30 - s.inv.fulfillable - s.inv.inboundTotal));
  }
  function firstArrival(s) {
    var a = s.arrivals.filter(function (x) { return x.etaDays !== null; }).sort(function (x, y) { return x.etaDays - y.etaDays; });
    return a[0] || null;
  }
  function stockout(s, P) {
    var c = cover(s);
    if (!s.inv || c === null) return null;
    var arr = firstArrival(s), inb = sum(s.arrivals, function (x) { return x.qty; });
    var known = sum(s.arrivals.filter(function (x) { return x.etaDays !== null; }), function (x) { return x.qty; });
    var withInb = arr ? (s.inv.fulfillable + known) / s.inv.v30 : null;
    var gap = 0;
    if (c < P.OOS_HORIZON) gap = Math.max(0, Math.min(P.OOS_HORIZON, arr ? arr.etaDays : P.OOS_HORIZON) - c);
    var lostUnits = s.inv.v30 * gap;
    var recoveryUnits = gap > 0 ? P.RANK_RECOVERY_SHARE * P.RANK_RECOVERY_DAYS * s.inv.v30 : 0;
    var sentence = 'Stok ' + Math.floor(c) + ' gün yeter';
    if (arr) {
      sentence += '; yoldaki ' + F.num(known) + ' adet ' + arr.etaDays + ' gün sonra girerse ' + Math.floor(withInb) + ' gün yeter';
      if (arr.etaDays > c) sentence += ' (arada ' + Math.ceil(arr.etaDays - c) + ' gün stoksuz)';
    } else if (inb > 0) sentence += '; yoldaki ' + F.num(inb) + ' adetin varış tarihi belirsiz (gecikmiş sevkiyat)';
    else sentence += '; yolda sevkiyat yok';
    var d = new Date(Date.parse(P.TODAY) + Math.floor(c) * 86400000).toISOString().slice(0, 10);
    return { cover: c, coverWithInbound: withInb, stockoutDate: d, arrival: arr, gapDays: gap, lostUnits: lostUnits, recoveryUnits: recoveryUnits,
      lostRevenue: (lostUnits + recoveryUnits) * s.price, sentence: sentence, ruleIds: ['STK-01', 'STK-09', 'STK-10'] };
  }
  function agedUnits(s) { var a = s.inv && s.inv.ageBuckets; return a ? a['181-270'] + a['271-365'] + a['365+'] : 0; }
  function overstockCost(s, P) {
    if (!s.inv || !s.inv.fulfillable) return { excess: 0, tl: 0 };
    var excess = Math.max(0, s.inv.fulfillable - P.EXCESS_DAYS * s.inv.v30);
    return { excess: excess, tl: s.inv.storageNextMonth * excess / s.inv.fulfillable + s.inv.aisNextMonth };
  }

  // ------------------------------------------------------------ channel (CH)
  function primeMultiplier(model) {
    return cache(model, 'primeMult', function () {
      var M = model.params.MONTH, g = { p: { s: 0, u: 0 }, n: { s: 0, u: 0 } };
      model.list.forEach(function (s) { var x = s.prime ? g.p : g.n; x.s += s.months[M].sessions; x.u += s.months[M].units; });
      var cp = g.p.s ? g.p.u / g.p.s : 0, cn = g.n.s ? g.n.u / g.n.s : 0;
      var fromData = g.p.s >= model.params.PRIME_MIN_SESSIONS && g.n.s >= model.params.PRIME_MIN_SESSIONS && cn > 0;
      return { cvrPrime: cp, cvrMfn: cn, multiplier: fromData ? cp / cn : model.params.PRIME_FALLBACK_MULTIPLIER, fromData: fromData,
        sessionsPrime: g.p.s, sessionsMfn: g.n.s };
    });
  }

  // ------------------------------------------------------------ ads waste (ADS-01…07)
  function adsRows(model) {
    return cache(model, 'adsRows', function () {
      var P = model.params, M = P.MONTH, st = adsStats(model), pm = primeMultiplier(model), rows = [];
      model.list.forEach(function (s) {
        var a = s.months[M].ads;
        if (!a || !a.cost) return;
        var c = cover(s), bb = s.months[M].bb, rule = null, wasted = 0;
        var tests = {
          'ADS-04': s.listing.suppressed || s.listing.stranded,
          'ADS-02': s.stock === 0 || (c !== null && c < P.ADS_THROTTLE_COVER),
          'ADS-01': bb < P.BB_LOST_THRESHOLD,
          'ADS-03': s.channel === 'MFN',
          'ADS-05': a.impressions >= P.ADS_LOW_CTR_MIN_IMPR && a.ctr < P.ADS_LOW_CTR_SHARE * st.medianCtr,
          'ADS-06': a.clicks >= P.ADS_LOW_CVR_MIN_CLICKS && a.adsCvr < P.ADS_LOW_CVR_SHARE * st.medianCvr
        };
        for (var i = 0; i < P.ADS_PRIORITY.length; i++) if (tests[P.ADS_PRIORITY[i]]) { rule = P.ADS_PRIORITY[i]; break; }
        if (rule === 'ADS-04') wasted = a.cost;
        else if (rule === 'ADS-02') wasted = a.cost * (30 - Math.min(30, c === null ? 0 : c)) / 30;
        else if (rule === 'ADS-01') wasted = a.cost * (1 - bb);
        else if (rule === 'ADS-03') wasted = a.cost * (1 - 1 / pm.multiplier);
        else if (rule === 'ADS-06') wasted = a.cost * (1 - a.adsCvr / st.medianCvr);
        var efficient = !rule && bb >= P.BB_LOST_THRESHOLD && s.prime && c !== null && c >= P.COVER_AMBER_LOW && a.adsCvr >= st.medianCvr;
        rows.push({ sku: s.sku, s: s, ads: a, cover: c, bb: bb, rule: rule || (efficient ? 'ADS-07' : null), wasted: Math.max(0, wasted),
          missedClicks: rule === 'ADS-05' ? a.impressions * (st.medianCtr - a.ctr) : 0 });
      });
      var eff = rows.filter(function (r) { return r.rule === 'ADS-07'; });
      var effCost = sum(eff, function (r) { return r.ads.cost; }), effSales = sum(eff, function (r) { return r.ads.sales7d; });
      var effRoas = effCost ? effSales / effCost : 0;
      rows.forEach(function (r) { r.shiftSales = r.wasted * effRoas; });
      rows.effRoas = effRoas;
      return rows;
    });
  }

  // ------------------------------------------------------------ P&L (PNL-01…13)
  function irOf(inp) { var r = inp.invoiceKdvRate || 0; return r / (1 + r); }
  function pnl(model, month) {
    var P = model.params, inp = model.inputs, f = model.fin[month], rows = [];
    var t = { sales: 0, refunds: 0, promo: 0, kdv: 0, commission: 0, fba: 0, cogs: 0, units: 0, shipping: 0, adsSku: 0 };
    model.list.forEach(function (s) {
      var x = f.bySku[s.sku];
      var ads = s.months[month] && s.months[month].ads ? s.months[month].ads.cost : 0;
      if (!x && !ads) return;
      x = x || { principal: 0, units: 0, commission: 0, fba: 0, promo: 0, refundPrincipal: 0, refundCommission: 0, refundUnits: 0 };
      var ret = s.returnsByMonth[month] || { sellable: 0 };
      var kdv = -(x.principal + x.refundPrincipal + x.promo) * s.kdvRate / (1 + s.kdvRate);
      var ship = s.channel === 'FBA' ? 0 : -x.units * inp.shipping[s.channel];
      var cogs = -(x.units - ret.sellable) * s.cogs;
      var row = { sku: s.sku, title: s.title, channel: s.channel, sales: x.principal, refunds: x.refundPrincipal, promo: x.promo, kdv: kdv,
        commission: x.commission + x.refundCommission, fba: x.fba, storage: x.storage || 0, ads: -ads, shipping: ship, cogs: cogs, units: x.units };
      row.netSales = row.sales + row.refunds + row.promo + row.kdv;
      row.invoiceKdv = -irOf(inp) * (row.commission + row.fba + row.storage + row.shipping);
      row.stopaj = -(inp.stopajRate || 0) * row.netSales;
      row.net = row.netSales + row.commission + row.fba + row.storage + row.ads + row.shipping + row.cogs + row.invoiceKdv + row.stopaj;
      row.netPct = row.netSales ? row.net / row.netSales : 0;
      rows.push(row);
      t.sales += row.sales; t.refunds += row.refunds; t.promo += row.promo; t.kdv += kdv; t.commission += row.commission; t.fba += row.fba;
      t.cogs += cogs; t.units += x.units; t.shipping += ship; t.adsSku += ads;
    });
    var L = {
      sales: t.sales, refunds: t.refunds, promo: t.promo, kdv: t.kdv,
      commission: t.commission, fba: t.fba, storage: f.storage + f.ltsf, storageMonthly: f.storage, ltsf: f.ltsf, inbound: f.inbound,
      ads: f.ads, dealCouponFees: f.dealFees + f.couponFees, shipping: t.shipping, cogs: t.cogs, reimb: f.reimb, fixed: -(inp.fixedMonthly || 0)
    };
    L.netSales = L.sales + L.refunds + L.promo + L.kdv;
    L.adsTax = f.adsTax || 0;
    L.invoiceKdv = -irOf(inp) * (L.commission + L.fba + L.storage + L.inbound + L.dealCouponFees + L.shipping) - L.adsTax;
    L.stopaj = -(inp.stopajRate || 0) * L.netSales;
    L.kdvNet = L.kdv + L.invoiceKdv;
    L.costs = L.commission + L.fba + L.storage + L.inbound + L.ads + L.dealCouponFees + L.shipping + L.cogs + L.fixed + L.invoiceKdv + L.stopaj;
    L.net = L.netSales + L.reimb + L.costs;
    L.netMargin = L.netSales ? L.net / L.netSales : 0;
    L.effCommissionRate = L.sales ? -L.commission / L.sales : 0;
    L.adsShare = L.sales ? -L.ads / L.sales : 0;
    L.units = t.units;
    L.fulfilPerUnit = t.units ? -(L.fba + L.shipping) / t.units : 0;
    L.sellerOrders = f.sellerOrders;
    var lines = [
      { id: 'PNL-01', key: 'sales', label: 'Ürün satışı', value: L.sales },
      { id: 'PNL-02', key: 'refunds', label: 'İadeler', value: L.refunds },
      { id: 'PNL-08', key: 'promo', label: 'Kupon indirimi', value: L.promo },
      { id: 'PNL-12', key: 'kdv', label: 'KDV (satış içinden)', value: L.kdv },
      { id: 'PNL-16', key: 'invoiceKdv', label: 'Faturalardaki KDV (indirilebilir)', value: L.invoiceKdv },
      { id: 'PNL-03', key: 'commission', label: 'Amazon komisyonu', value: L.commission },
      { id: 'PNL-04', key: 'fba', label: 'FBA gönderim ücreti', value: L.fba },
      { id: 'PNL-09', key: 'shipping', label: 'Kendi kargon (MFN/SF)', value: L.shipping, manual: true },
      { id: 'PNL-05', key: 'storage', label: 'Depolama + uzun süreli depolama', value: L.storage },
      { id: 'PNL-06', key: 'inbound', label: 'Inbound / yerleştirme', value: L.inbound },
      { id: 'PNL-07', key: 'ads', label: 'Reklam', value: L.ads, adsApi: true },
      { id: 'PNL-08', key: 'dealCouponFees', label: 'Deal ve kupon ücretleri', value: L.dealCouponFees },
      { id: 'PNL-10', key: 'cogs', label: 'Ürün maliyeti', value: L.cogs, manual: true },
      { id: 'PNL-17', key: 'stopaj', label: 'E-ticaret stopajı', value: L.stopaj },
      { id: 'PNL-13', key: 'fixed', label: 'Sabit giderler', value: L.fixed, manual: true },
      { id: 'PNL-11', key: 'reimb', label: 'FBA tazminatı', value: L.reimb },
      { id: 'PNL-13', key: 'net', label: 'Net kâr', value: L.net, total: true }
    ];
    return { month: month, totals: L, lines: lines, rows: rows, ruleIds: ['PNL-01', 'PNL-13'] };
  }

  // ------------------------------------------------------------ funnel (FUN-01)
  function funnelMonth(model, m) {
    var t = { impressions: 0, sessions: 0, units: 0, gms: 0, adsClicks: 0 };
    model.list.forEach(function (s) {
      var x = s.months[m];
      t.sessions += x.sessions; t.units += x.units; t.gms += x.sales;
      if (x.ads) { t.impressions += x.ads.impressions; t.adsClicks += x.ads.clicks; }
    });
    t.conversion = t.sessions ? t.units / t.sessions : 0;
    return t;
  }
  function funnel(model) {
    var P = model.params, a = funnelMonth(model, P.MONTH), b = funnelMonth(model, P.PREV_MONTH);
    function d(k) { return b[k] ? a[k] / b[k] - 1 : null; }
    return { current: a, previous: b,
      steps: [
        { key: 'impressions', label: 'Reklam gösterimi', value: a.impressions, delta: d('impressions'), adsApi: true },
        { key: 'sessions', label: 'Oturum', value: a.sessions, delta: d('sessions') },
        { key: 'conversion', label: 'Dönüşüm', value: a.conversion, delta: a.conversion - b.conversion, pp: true },
        { key: 'units', label: 'Adet', value: a.units, delta: d('units') },
        { key: 'gms', label: 'Ciro', value: a.gms, delta: d('gms') }
      ], ruleIds: ['FUN-01'] };
  }

  // ------------------------------------------------------------ leaks (LEAK-01)
  function marginNow(s, P) { return unitMargin(s, { couponTL: s.coupon ? s.coupon.tl : 0 }, P); }
  function leaks(model) {
    return cache(model, 'leaks', function () {
      var P = model.params, M = P.MONTH, b = [];
      var neg = model.list.filter(function (s) { return s.months[M].units > 0 && marginNow(s, P).margin < 0; });
      b.push({ id: 'neg', ruleIds: ['MRJ-02'], label: 'Zararına satılan ürünler', detail: neg.length + ' üründe birim marj eksi',
        tl: sum(neg, function (s) { return -s.months[M].units * marginNow(s, P).margin; }), count: neg.length, link: '#/kurallar#MRJ-02', page: '#/marj?f=neg' });
      var ar = adsRows(model).filter(function (r) { return r.wasted > 0; });
      b.push({ id: 'ads', ruleIds: ['ADS-01', 'ADS-02', 'ADS-03', 'ADS-04', 'ADS-06'], label: 'Boşa giden reklam',
        detail: ar.length + ' üründe kutu rakipte, stok bitiyor, Prime yok veya sayfa satmıyor', tl: sum(ar, function (r) { return r.wasted; }),
        count: ar.length, link: '#/kurallar#ADS-01', page: '#/reklam', adsApi: true });
      var so = model.list.map(function (s) { var x = stockout(s, P); return x && x.gapDays > 0 ? { s: s, x: x } : null; }).filter(Boolean);
      b.push({ id: 'oos', ruleIds: ['STK-03', 'STK-10'], label: 'Stok bitecek ürünlerde kaçacak kâr', detail: so.length + ' FBA ürününde stok 14 günden önce bitiyor ve sevkiyat yetişmiyor',
        tl: sum(so, function (o) { return (o.x.lostUnits + o.x.recoveryUnits) * Math.max(0, marginNow(o.s, P).margin); }), count: so.length, link: '#/kurallar#STK-10', page: '#/stok?tab=replenish' });
      var bbl = model.list.filter(function (s) { return s.months[M].bb < P.BB_LOST_THRESHOLD && s.months[M].sessions > 0 && !s.listing.suppressed; });
      b.push({ id: 'bb', ruleIds: ['BB-01', 'BB-05'], label: 'Buy box kaybı', detail: bbl.length + ' üründe kutu %80’in altında',
        tl: sum(bbl, function (s) { var mo = s.months[M]; return Math.max(0, mo.sessions * (cWin(s, P) - mo.cvr)) * Math.max(0, marginNow(s, P).margin); }),
        count: bbl.length, link: '#/kurallar#BB-05', page: '#/buybox' });
      var ov = model.list.map(function (s) { var o = overstockCost(s, P); return o.tl > 0.5 ? { s: s, o: o } : null; }).filter(Boolean);
      b.push({ id: 'over', ruleIds: ['STK-04', 'STK-05'], label: 'Fazla ve yaşlanan stok ücreti', detail: ov.length + ' üründe 90 günden fazla stok veya 181+ gün yaş',
        tl: sum(ov, function (x) { return x.o.tl; }), count: ov.length, link: '#/kurallar#STK-05', page: '#/stok?tab=yaslanan' });
      var rt = model.list.filter(function (s) { return s.returns.units > 0; });
      b.push({ id: 'ret', ruleIds: ['RT-04'], label: 'İade maliyeti', detail: F.num(sum(rt, function (s) { return s.returns.units; })) + ' iade: gönderim, iade komisyonu, satılamaz ürün',
        tl: sum(rt, function (s) {
          var um = marginNow(s, P);
          return s.returns.units * (um.fulfil + P.REFUND_ADMIN_SHARE * um.commission) + (s.returns.units - s.returns.sellable) * s.cogs;
        }), count: rt.length, link: '#/kurallar#RT-04', page: '#/saglik' });
      b.sort(function (x, y) { return y.tl - x.tl; });
      return b;
    });
  }

  // ------------------------------------------------------------ actions (AKS-00)
  function channelName(c) { return c.fba ? 'FBA' : (c.prime ? 'Prime rozetli satıcı gönderimi' : 'MFN'); }
  function actions(model) {
    return cache(model, 'actions', function () {
      var P = model.params, M = P.MONTH, out = [];
      function add(a) { a.profitTL = Math.max(0, a.profitTL); if (a.profitTL >= 1) out.push(a); }

      // STK-10 / STK-02 / STK-03: stok bitiyor
      model.list.forEach(function (s) {
        if (!s.inv || s.listing.suppressed || s.listing.stranded) return;
        var x = stockout(s, P);
        if (!x || x.cover >= P.COVER_RED) return;
        var um = marginNow(s, P), q = replenishQty(s, P), adsOn = !!(s.months[M].ads && s.months[M].ads.cost);
        if (x.gapDays <= 0) return;
        var chain = [x.sentence];
        if (!(x.arrival && x.arrival.etaDays > x.cover)) chain.push(Math.ceil(x.gapDays) + ' gün stoksuz');
        chain = chain.concat(['sıralama düşer, toparlanması ~' + P.RANK_RECOVERY_DAYS + ' gün',
          'kaçan ciro ' + F.tl(x.lostRevenue)]);
        if (adsOn) chain.push('reklam açık: boş sayfaya tıklama ödenir');
        add({ id: 'stk-' + s.sku, ruleIds: ['STK-01', 'STK-02', 'STK-03', 'STK-09', 'STK-10'], rule: 'STK-10', lever: 'Stok', sku: s.sku,
          title: shortTitle(s) + (q > 0 ? ': ' + F.num(q) + ' adet FBA’ya gönder' : ': yoldaki sevkiyatı hızlandır'),
          chain: chain, naturalTL: x.lostRevenue, naturalLabel: 'kaçacak ciro (14 gün + toparlanma)',
          profitTL: (x.lostUnits + x.recoveryUnits) * Math.max(0, um.margin), link: '#/kurallar#STK-10' });
      });

      // ADS waste, grouped per rule
      var rows = adsRows(model), groups = {};
      rows.forEach(function (r) { if (r.wasted > 0 && r.rule && r.rule !== 'ADS-07') (groups[r.rule] = groups[r.rule] || []).push(r); });
      var texts = {
        'ADS-01': ['Kutu rakipteyken reklam veriyorsun', 'Kutu sende değil', 'tıklama rakibin teklifine gidiyor', 'reklamı durdur veya kutuyu kazanma fiyatına in'],
        'ADS-02': ['Stoğu bitmek üzere olan ürüne reklam', 'Stok 7 günden az veya bitti', 'reklam boş sayfaya ya da son stoğa gidiyor', 'sevkiyat girene kadar kıs'],
        'ADS-03': ['Prime rozeti olmayan (MFN) ürüne reklam', 'MFN, Prime rozeti yok', 'Prime filtresinde görünmüyor, dönüşüm düşük', 'önce FBA/SF’ye taşı'],
        'ADS-04': ['Bastırılmış listinge reklam', 'Listing bastırılmış', 'reklam gösterilmiyor ya da işe yaramıyor', 'önce listingi düzelt'],
        'ADS-06': ['Tıklayan alıyor ama satın almıyor', 'Çok tıklama, az satış', 'sayfa satmıyor (fiyat, kutu, yorum, beden)', 'reklamı büyütme, sayfayı düzelt']
      };
      Object.keys(groups).forEach(function (rule) {
        var g = groups[rule], w = sum(g, function (r) { return r.wasted; }), t = texts[rule];
        add({ id: 'ads-' + rule, ruleIds: [rule, 'ADS-07'], rule: rule, lever: 'Reklam', sku: g.length === 1 ? g[0].sku : null, skus: g.map(function (r) { return r.sku; }),
          title: t[0] + ': ' + g.length + ' üründe ' + F.tl(w) + ' boşa',
          chain: [t[1], t[2], 'Kasım’da ' + F.tl(sum(g, function (r) { return r.ads.cost; })) + ' harcama', 'boşa giden ' + F.tl(w), t[3]],
          naturalTL: w, naturalLabel: 'boşa giden reklam (Kasım)', profitTL: w, adsApi: true, link: '#/kurallar#' + rule });
      });

      // BB-05: kutuyu kazanma fiyatına in
      model.list.forEach(function (s) {
        var mo = s.months[M];
        if (mo.bb >= P.BB_LOST_THRESHOLD || s.foep.status !== 'VALID_FOEP' || s.listing.suppressed || s.downtime) return;
        var ptwList = s.deal ? s.foep.priceToWin / (1 - s.deal.pct) : s.foep.priceToWin;
        var sim = simulate(s, { price: Math.floor(ptwList) }, model);
        var w = s.offers.competitors.filter(function (c) { return c.winner; })[0];
        var lostUnits = Math.max(0, mo.sessions * (cWin(s, P) - mo.cvr));
        add({ id: 'bb-' + s.sku, ruleIds: ['BB-01', 'BB-05', 'SIM-03', 'SIM-08'], rule: 'BB-05', lever: 'Fiyat', sku: s.sku,
          title: shortTitle(s) + ': fiyatı ' + F.tl(Math.floor(ptwList)) + ' yap, kutuyu geri al',
          chain: ['Kutu %' + F.num(mo.bb * 100, 0) + (w ? ', kazanan ' + w.sellerId + ' (' + channelName(w) + ', ' + F.tl(w.price) + ')' : ''),
            'senin fiyatın ' + F.tl(s.price), 'dönüşüm ' + F.pct(mo.cvr) + ' (kutu sendeyken ' + F.pct(cWin(s, P)) + ')',
            F.tl(Math.floor(ptwList)) + ' fiyatta kutu sende: +' + F.num(sim.deltaUnitsWeek * 30 / 7, 0) + ' adet/ay'],
          naturalTL: lostUnits * s.price, naturalLabel: 'kutu kaybından kaçan ciro (Kasım)', profitTL: sim.deltaProfit,
          link: '#/simulator?sku=' + encodeURIComponent(s.sku), simulator: true });
      });

      // CH-04: Prime'a taşı
      var pm = primeMultiplier(model);
      model.list.forEach(function (s) {
        var mo = s.months[M];
        if (s.channel !== 'MFN' || !(s.v30 > 0) || s.listing.suppressed) return;
        var now = marginNow(s, P), fba = unitMargin(s, { channel: 'FBA', couponTL: s.coupon ? s.coupon.tl : 0 }, P);
        var up = mo.units * (pm.multiplier - 1);
        add({ id: 'ch-' + s.sku, ruleIds: ['CH-03', 'CH-04'], rule: 'CH-04', lever: 'Kanal', sku: s.sku,
          title: shortTitle(s) + ': FBA veya SF ile Prime rozeti al',
          chain: ['MFN', 'Prime rozeti yok', 'Prime filtresinde görünmüyor', 'dönüşüm ' + F.pct(mo.cvr) + ' (Prime ürünlerinde ' + F.pct(pm.cvrPrime) + ')',
            'FBA’ya taşı: tahmini +' + F.num(up * 7 / 30, 1) + ' adet/hafta'],
          naturalTL: up * s.price, naturalLabel: 'ek ciro / ay', profitTL: (mo.units + up) * fba.margin - mo.units * now.margin, link: '#/kurallar#CH-04' });
      });

      // DL-02: bastırılan deal
      var seen = {};
      model.list.forEach(function (s) {
        s.promos.forEach(function (p) {
          if (p.type !== 'DEAL' || !p.errors.length || seen[p.promotionId] || (p.status !== 'RUNNING' && p.status !== 'UPCOMING')) return;
          seen[p.promotionId] = true;
          var skus = model.list.filter(function (x) { return x.promos.some(function (q) { return q.promotionId === p.promotionId; }); });
          var gain = 0, dealPrice = p.dealPrice, need = maxDealPrice(s, P);
          var from = p.start > P.TODAY ? p.start : P.TODAY;
          var days = Math.max(1, Math.round((Date.parse(p.end) - Date.parse(from)) / 86400000) + 1), share = Math.min(1, days / P.DAYS_IN_MONTH);
          skus.forEach(function (x) {
            var needPct = 1 - maxDealPrice(x, P) / x.price;
            if (x.downtime) return;   // cannot sell until the listing / stock is fixed (SIM-09)
            gain += simulate(x, { dealPct: Math.ceil(needPct * 1000) / 1000 }, model).deltaProfit * share;
          });
          add({ id: 'dl-' + p.promotionId, ruleIds: ['DL-02', 'SIM-04'], rule: 'DL-02', lever: 'Deal', sku: s.sku, skus: skus.map(function (x) { return x.sku; }),
            title: p.title + ': deal fiyatı en fazla ' + F.tl(need) + ' olmalı',
            chain: ['Deal fiyatı ' + F.tl(dealPrice), 'izin verilen en yüksek ' + F.tl(need) + ' (referans fiyatın %' + F.num(P.DEAL_MIN_DISCOUNT_VS_WAS * 100, 0) + ' altı veya son 30 gün en düşük)',
              'deal bastırılıyor, rozet görünmüyor', p.status === 'RUNNING' ? 'deal şu an hiç görünmüyor' : F.date(p.start) + ' başlayınca görünmeyecek',
              'düzeltilirse ' + days + ' günde tahmini ' + F.tl(gain) + ' ek kâr'],
            naturalTL: need, naturalLabel: 'gereken deal fiyatı', naturalIsPrice: true, profitTL: gain,
            link: '#/simulator?sku=' + encodeURIComponent(s.sku), simulator: true });
        });
      });

      // LST-02: bastırılmış listing, stok var
      model.list.forEach(function (s) {
        if (!s.listing.suppressed || !(s.stock > 0)) return;
        var base = s.months[P.PREV_MONTH].units * P.DAYS_IN_MONTH / 31, um = unitMargin(s, {}, P), iss = s.listing.issues[0];
        add({ id: 'lst-' + s.sku, ruleIds: ['LST-02'], rule: 'LST-02', lever: 'Listing', sku: s.sku,
          title: shortTitle(s) + ': listing bastırılmış, düzelt',
          chain: [iss ? iss.message : 'Listing sorunu', 'ürün aramada görünmüyor, satılamıyor', F.num(s.stock) + ' adet stok bekliyor (' + F.tl(s.stock * s.price) + ')',
            'Ekim’de ayda ' + F.num(base, 0) + ' adet satıyordu'],
          naturalTL: s.stock * s.price, naturalLabel: 'satılamayan stok', profitTL: base * Math.max(0, um.margin), link: '#/kurallar#LST-02' });
      });

      // STK-13: yaşlanan stok
      model.list.forEach(function (s) {
        var aged = agedUnits(s);
        if (!aged || !s.inv.fulfillable) return;
        var saved = s.inv.aisNextMonth + s.inv.storageNextMonth * aged / s.inv.fulfillable;
        var act = s.inv.v30 > 0 ? 'indirimle erit, yenilemeyi durdur' : 'removal (geri çekme) oluştur';
        add({ id: 'age-' + s.sku, ruleIds: ['STK-05', 'STK-13'], rule: 'STK-13', lever: 'Stok', sku: s.sku,
          title: shortTitle(s) + ': ' + F.num(aged) + ' adet 181 günü geçti',
          chain: [F.num(aged) + ' adet 181+ gün depoda', 'uzun süreli depolama ücreti işliyor', 'gelecek ay ' + F.tl(saved) + ' ücret', act],
          naturalTL: saved, naturalLabel: 'aylık depolama + uzun süreli ücret', profitTL: saved, link: '#/kurallar#STK-13' });
      });

      // STK-07: teslim alınmayan adet
      model.shipments.forEach(function (sh) {
        if (sh.status !== 'CLOSED') return;
        var miss = 0, tl = 0;
        sh.items.forEach(function (x) { var d = x.shipped - x.received; if (d > 0) { miss += d; tl += d * model.skus[x.sku].cogs; } });
        if (!miss) return;
        add({ id: 'inb-' + sh.confirmationId, ruleIds: ['STK-07'], rule: 'STK-07', lever: 'Operasyon', sku: null,
          title: 'Sevkiyat ' + sh.confirmationId + ': ' + miss + ' adet eksik teslim alındı, tazminat iste',
          chain: [F.num(sum(sh.items, function (x) { return x.shipped; })) + ' adet gönderildi', F.num(sum(sh.items, function (x) { return x.received; })) + ' adet teslim alındı',
            'sevkiyat kapandı', miss + ' adet eksik (maliyeti ' + F.tl(tl) + ')', 'Seller Central’dan tazminat talebi aç'],
          naturalTL: tl, naturalLabel: 'eksik adetlerin maliyeti', profitTL: tl, link: '#/kurallar#STK-07' });
      });

      // MRJ-02 / MRJ-03
      model.list.forEach(function (s) {
        var mo = s.months[M];
        if (!mo.units) return;
        var um = marginNow(s, P);
        if (um.margin < 0) {
          var be = breakEvenPrice(s, { couponTL: s.coupon ? s.coupon.tl : 0 }, P);
          add({ id: 'neg-' + s.sku, ruleIds: ['MRJ-01', 'MRJ-02', 'SIM-07'], rule: 'MRJ-02', lever: 'Fiyat', sku: s.sku,
            title: shortTitle(s) + ': her satışta ' + F.tl(-um.margin) + ' zarar',
            chain: ['Fiyat ' + F.tl(s.price), 'komisyon ' + F.tl(um.commission) + ' + ' + (s.channel === 'FBA' ? 'FBA ' : 'kargo ') + F.tl(um.fulfil) + ' + maliyet ' + F.tl(um.cogs),
              'birim marj ' + F.tl(um.margin), 'ayda ' + F.num(mo.units) + ' adet', 'başa baş fiyat ' + F.tl(Math.ceil(be))],
            naturalTL: mo.units * um.margin, naturalLabel: 'aylık zarar', profitTL: -mo.units * um.margin,
            link: '#/simulator?sku=' + encodeURIComponent(s.sku), simulator: true });
        } else if (s.deal) {
          var sim = simulate(s, {}, model);
          if (sim.margin.margin < 0) {
            add({ id: 'dneg-' + s.sku, ruleIds: ['MRJ-03', 'SIM-06'], rule: 'MRJ-03', lever: 'Deal', sku: s.sku,
              title: shortTitle(s) + ': deal fiyatında zarar ediyorsun',
              chain: ['Liste fiyatı ' + F.tl(s.price) + ' (marj ' + F.tl(um.margin) + ')', 'deal fiyatı ' + F.tl(s.deal.price),
                'birim marj ' + F.tl(sim.margin.margin), 'ayda ~' + F.num(sim.unitsMonth, 0) + ' adet', 'indirimi azalt veya deali bitir'],
              naturalTL: sim.unitsMonth * sim.margin.margin, naturalLabel: 'deal süresince aylık zarar', profitTL: -sim.unitsMonth * sim.margin.margin,
              link: '#/simulator?sku=' + encodeURIComponent(s.sku), simulator: true });
          }
        }
      });
      var PAGE = { 'STK-10': '#/stok?tab=replenish', 'STK-13': '#/stok?tab=yaslanan', 'STK-07': '#/stok?tab=gelen', 'BB-05': '#/buybox', 'CH-04': '#/kanal',
        'DL-02': '#/deal', 'LST-02': '#/listing', 'MRJ-02': '#/marj?f=neg', 'MRJ-03': '#/marj?f=deal' };
      out.forEach(function (a) { a.page = /^ADS-/.test(a.rule) ? '#/reklam' : (PAGE[a.rule] || null); });
      out.sort(function (a, b) { return b.profitTL - a.profitTL; });
      return out;
    });
  }
  /* Landing list: highest kâr etkisi first, at most ACTIONS_MAX_PER_RULE per rule and one per SKU (AKS-00). */
  function topActions(model, n) {
    var P = model.params, per = {}, skus = {}, res = [];
    actions(model).forEach(function (a) {
      if (res.length >= (n || P.ACTIONS_ON_LANDING)) return;
      if ((per[a.rule] || 0) >= P.ACTIONS_MAX_PER_RULE) return;
      if (a.sku && skus[a.sku]) return;
      per[a.rule] = (per[a.rule] || 0) + 1; if (a.sku) skus[a.sku] = true;
      res.push(a);
    });
    return res;
  }
  function healthAlerts(model) {
    var pm = model.health.performanceMetrics[0], out = [];
    var l = pm.lateShipmentRate;
    if (l && l.status === 'BAD') {
      out.push({ ruleIds: ['HL-01'], rule: 'HL-01', lever: 'Operasyon', title: 'Geç gönderim oranı eşiğin üstünde',
        chain: ['MFN/SF siparişlerinde geç gönderim ' + F.pct(l.rate) + ' (eşik ' + F.pct(l.targetValue, 0) + ' altı)', 'buy box payı düşer, devam ederse hesap riske girer',
          'kargo teslim saatini ve stok senkronunu kontrol et'], link: '#/kurallar#HL-01', page: '#/saglik' });
    }
    return out;
  }

  // ================================================================== PHASE 2 MODULES
  function daysBetween(a, b) { return Math.round((Date.parse(b.slice(0, 10)) - Date.parse(a.slice(0, 10))) / 86400000); }
  function amt(x) { return x ? (x.CurrencyAmount !== undefined ? x.CurrencyAmount : (x.Amount !== undefined ? x.Amount : +x.amount)) : 0; }
  function chLabel(c) { return c.fba ? 'FBA' : (c.prime ? 'SF (Prime)' : 'MFN'); }
  // ------------------------------------------------------------ P&L page (PNL-14, PNL-15)
  /* Finances net (Amazon side) of every event dated in [a, b). ServiceFeeEvent carries no date: storage/LTSF go to day
     STORAGE_FEE_DAY of the month, inbound transport to the ship date of the shipment named in FeeDescription (PNL-14). */
  function finWindow(model, a, b) {
    var P = model.params, t = { sales: 0, fees: 0, refunds: 0, service: 0, reimb: 0, ads: 0, dealCoupon: 0 };
    var shipDate = {};
    model.shipments.forEach(function (sh) { shipDate[sh.confirmationId] = sh.shipDate; });
    function inW(d) { return d >= a && d < b; }
    model.meta.months.forEach(function (m) {
      var E = model.raw['financial_events_' + m].payload.FinancialEvents;
      E.ShipmentEventList.forEach(function (ev) {
        if (!inW(ev.PostedDate.slice(0, 10))) return;
        ev.ShipmentItemList.forEach(function (it) {
          it.ItemChargeList.forEach(function (c) { t.sales += amt(c.ChargeAmount); });
          (it.PromotionList || []).forEach(function (p) { t.sales += amt(p.PromotionAmount); });
          it.ItemFeeList.forEach(function (f) { t.fees += amt(f.FeeAmount); });
        });
      });
      E.RefundEventList.forEach(function (ev) {
        if (!inW(ev.PostedDate.slice(0, 10))) return;
        ev.ShipmentItemAdjustmentList.forEach(function (it) {
          it.ItemChargeAdjustmentList.forEach(function (c) { t.refunds += amt(c.ChargeAmount); });
          it.ItemFeeAdjustmentList.forEach(function (f) { t.refunds += amt(f.FeeAmount); });
        });
      });
      E.ServiceFeeEventList.forEach(function (ev) {
        var conf = (ev.FeeDescription.match(/FBA[0-9A-Z]{7,}/) || [])[0];
        var d = conf && shipDate[conf] ? shipDate[conf] : m + '-' + (P.STORAGE_FEE_DAY < 10 ? '0' : '') + P.STORAGE_FEE_DAY;
        if (!inW(d)) return;
        ev.FeeList.forEach(function (f) { t.service += amt(f.FeeAmount); });
      });
      E.AdjustmentEventList.forEach(function (ev) { if (inW(ev.PostedDate.slice(0, 10))) t.reimb += amt(ev.AdjustmentAmount); });
      E.ProductAdsPaymentEventList.forEach(function (ev) { if (inW(ev.postedDate.slice(0, 10))) t.ads += amt(ev.transactionValue); });
      E.SellerDealPaymentEventList.forEach(function (ev) { if (inW(ev.postedDate.slice(0, 10))) t.dealCoupon += amt(ev.totalAmount); });
      E.CouponPaymentEventList.forEach(function (ev) { if (inW(ev.PostedDate.slice(0, 10))) t.dealCoupon += amt(ev.TotalAmount); });
    });
    t.net = t.sales + t.fees + t.refunds + t.service + t.reimb + t.ads + t.dealCoupon;
    return t;
  }
  function nextDay(d) { return new Date(Date.parse(d) + 86400000).toISOString().slice(0, 10); }
  function monthEnd(m) { var y = +m.slice(0, 4), mo = +m.slice(5, 7); return new Date(Date.UTC(y, mo, 1)).toISOString().slice(0, 10); }
  function settlementRecon(model) {
    return cache(model, 'setRecon', function () {
      var P = model.params, M = P.MONTH, mStart = M + '-01', mEnd = monthEnd(M);
      var rows = model.settlement.slice().sort(function (x, y) { return x.start < y.start ? -1 : 1; }).map(function (r) {
        var f = finWindow(model, r.start, r.end);
        return { id: r.id, start: r.start, end: r.end, deposit: r.deposit, settlement: r.total, finances: f.net, diff: r.total - f.net, parts: f };
      });
      var dep = rows.filter(function (r) { return r.deposit.slice(0, 7) === M; });
      var deposited = sum(dep, function (r) { return r.settlement; });
      var amazonNet = finWindow(model, mStart, mEnd).net;
      var firstStart = dep.length ? dep[0].start : mStart, lastEnd = dep.length ? dep[dep.length - 1].end : mStart;
      var fromPrev = firstStart < mStart ? finWindow(model, firstStart, mStart).net : 0;   // previous-month days paid this month
      var open = lastEnd < mEnd ? finWindow(model, lastEnd, mEnd).net : 0;                  // this month's days not paid yet
      return { rows: rows, month: M, deposited: deposited, amazonNet: amazonNet, fromPrev: fromPrev, fromPrevRange: [firstStart, mStart],
        open: open, openRange: [lastEnd, mEnd], residual: amazonNet - (deposited - fromPrev + open), ruleIds: ['PNL-14'] };
    });
  }
  function commissionByCategory(model, month) {
    var p = pnl(model, month), by = {};
    p.rows.forEach(function (r) {
      var s = model.skus[r.sku], c = by[s.feeCategory] || (by[s.feeCategory] = { category: s.feeCategory, sales: 0, commission: 0, units: 0 });
      c.sales += r.sales; c.commission += -r.commission; c.units += r.units;
    });
    return Object.keys(by).map(function (k) {
      var c = by[k]; c.rate = c.sales ? c.commission / c.sales : 0; c.cardRate = model.params.REFERRAL_RATE[k]; c.ruleIds = ['PNL-03', 'PNL-15']; return c;
    }).sort(function (a, b) { return b.sales - a.sales; });
  }
  // ------------------------------------------------------------ Ürün marjı (MRJ-01…03)
  function plannedDeal(s) {
    var d = s.promos.filter(function (p) { return p.type === 'DEAL' && !p.errors.length && (p.status === 'RUNNING' || p.status === 'UPCOMING') && p.dealPrice; })
      .sort(function (a, b) { return a.start < b.start ? -1 : 1; });
    return d[0] || null;
  }
  function marginRows(model) {
    return cache(model, 'marginRows', function () {
      var P = model.params, M = P.MONTH;
      return model.list.map(function (s) {
        var um = marginNow(s, P), units = s.months[M].units, pd = plannedDeal(s), dm = null;
        if (pd) dm = unitMargin(s, { dealPct: 1 - pd.dealPrice / s.price, couponTL: s.coupon ? s.coupon.tl : 0 }, P);
        var neg = units > 0 && um.margin < 0, dealNeg = !!(dm && dm.margin < 0 && um.margin >= 0);
        var ids = ['MRJ-01'].concat(neg ? ['MRJ-02'] : []).concat(dealNeg ? ['MRJ-03'] : []);
        return { sku: s.sku, s: s, title: s.title, channel: s.channel, units: units, um: um, monthly: units * um.margin,
          breakEven: breakEvenPrice(s, { couponTL: s.coupon ? s.coupon.tl : 0 }, P),
          deal: pd ? { price: pd.dealPrice, status: pd.status, start: pd.start, end: pd.end, title: pd.title, margin: dm.margin, marginPct: dm.marginPct } : null,
          neg: neg, dealNeg: dealNeg, ruleIds: ids };
      });
    });
  }
  // ------------------------------------------------------------ Stok (STK-01…16)
  var UNF_KEYS = [['customerDamagedQuantity', 'Müşteri hasarı'], ['warehouseDamagedQuantity', 'Depo hasarı'], ['distributorDamagedQuantity', 'Tedarikçi hasarı'],
    ['carrierDamagedQuantity', 'Kargo hasarı'], ['defectiveQuantity', 'Kusurlu'], ['expiredQuantity', 'Son kullanma geçmiş']];
  var RES_KEYS = [['pendingCustomerOrderQuantity', 'Müşteri siparişi bekliyor'], ['pendingTransshipmentQuantity', 'Depolar arası transfer'], ['fcProcessingQuantity', 'Depoda işlemde']];
  function stockSummary(model) {
    return cache(model, 'stockSummary', function () {
      var P = model.params, fba = model.list.filter(function (s) { return s.inv; });
      var t = { skus: fba.length, fulfillable: 0, fulfillableTL: 0, reserved: 0, unfulfillable: 0, inbound: 0, researching: 0, v30: 0,
        reservedBy: {}, unfBy: {}, bands: { red: 0, amber: 0, green: 0, 'amber-high': 0, none: 0 } };
      fba.forEach(function (s) {
        var iv = s.inv;
        t.fulfillable += iv.fulfillable; t.fulfillableTL += iv.fulfillable * s.price; t.inbound += iv.inboundTotal; t.v30 += iv.v30;
        t.reserved += iv.reserved.totalReservedQuantity; t.unfulfillable += iv.unfulfillable.totalUnfulfillableQuantity; t.researching += iv.researching;
        RES_KEYS.forEach(function (k) { t.reservedBy[k[1]] = (t.reservedBy[k[1]] || 0) + (iv.reserved[k[0]] || 0); });
        UNF_KEYS.forEach(function (k) { t.unfBy[k[1]] = (t.unfBy[k[1]] || 0) + (iv.unfulfillable[k[0]] || 0); });
        t.bands[coverBand(cover(s), P)]++;
      });
      t.cover = t.v30 > 0 ? t.fulfillable / t.v30 : null;
      t.band = coverBand(t.cover, P);
      t.ruleIds = ['STK-01', 'STK-08', 'STK-15'];
      return t;
    });
  }
  function stockRows(model) {
    return cache(model, 'stockRows', function () {
      var P = model.params, M = P.MONTH;
      return model.list.filter(function (s) { return s.inv; }).map(function (s) {
        var c = cover(s), so = stockout(s, P), a = s.months[M].ads;
        var lostUnits = so ? so.lostUnits : 0, recUnits = so ? so.recoveryUnits : 0, um = marginNow(s, P);
        return { sku: s.sku, s: s, title: s.title, v30: s.inv.v30, fulfillable: s.inv.fulfillable, inbound: s.inv.inboundTotal, cover: c,
          band: coverBand(c, P), stockout: so, qty: replenishQty(s, P), adsOn: !!(a && a.cost), adsCost: a ? a.cost : 0,
          lostTL: lostUnits * s.price, recoveryTL: recUnits * s.price, lostProfit: (lostUnits + recUnits) * Math.max(0, um.margin),
          risk: s.inv.v30 > 0 && c !== null && c < P.COVER_RED, amazonAction: s.inv.recommendedAction, daysOfSupply: s.inv.daysOfSupply,
          ruleIds: ['STK-01', 'STK-02', 'STK-03', 'STK-08', 'STK-09', 'STK-10'] };
      });
    });
  }
  function replenishRows(model) {
    return stockRows(model).filter(function (r) { return !r.s.listing.suppressed && !r.s.listing.stranded && (r.qty > 0 || r.risk); })
      .sort(function (a, b) { return (b.lostTL + b.recoveryTL) - (a.lostTL + a.recoveryTL) || b.qty - a.qty; });
  }
  /* Why a stock row books no lost revenue (STK-10): stock outlasts the horizon, or an arrival lands before it runs out. */
  function zeroLossReason(r, P) {
    var so = r.stockout;
    if (!so) return '—';
    if (so.cover >= P.OOS_HORIZON) return P.OOS_HORIZON + ' günden önce bitmiyor';
    if (so.arrival && so.arrival.etaDays <= so.cover) return 'sevkiyat yetişiyor';
    return '—';
  }
  function replenishCsv(rows) {
    return 'sku,qty\n' + rows.filter(function (r) { return r.qty > 0; }).map(function (r) { return r.sku + ',' + r.qty; }).join('\n') + '\n';
  }
  function inboundRows(model) {
    return cache(model, 'inboundRows', function () {
      var P = model.params, shippedStates = ['SHIPPED', 'IN_TRANSIT', 'DELIVERED', 'CHECKED_IN', 'RECEIVING', 'CLOSED'];
      return model.shipments.map(function (sh) {
        var shipped = sum(sh.items, function (x) { return x.shipped; }), received = sum(sh.items, function (x) { return x.received; });
        var counts = ['RECEIVING', 'CLOSED'].indexOf(sh.status) >= 0;
        var miss = counts ? sum(sh.items, function (x) { return Math.max(0, x.shipped - x.received); }) : 0;
        var missCogs = counts ? sum(sh.items, function (x) { return Math.max(0, x.shipped - x.received) * model.skus[x.sku].cogs; }) : 0;
        var missPrice = counts ? sum(sh.items, function (x) { return Math.max(0, x.shipped - x.received) * model.skus[x.sku].price; }) : 0;
        var flags = [];
        if (sh.overdue) flags.push({ rule: 'STK-06', text: sh.daysSinceShip + ' gündür yolda, teslim alınmadı', kind: 'neg' });
        if (miss > 0 && sh.status === 'CLOSED') flags.push({ rule: 'STK-07', text: miss + ' adet eksik: tazminat adayı', kind: 'neg' });
        else if (miss > 0) flags.push({ rule: 'STK-07', text: miss + ' adet henüz sayılmadı (teslim alınıyor)', kind: 'warn' });
        var ids = ['STK-06', 'STK-07'];
        return { id: sh.confirmationId, shipmentId: sh.shipmentId, status: sh.status, fc: sh.fc, created: sh.shipDate, eta: sh.eta,
          shipped: shipped, received: shippedStates.indexOf(sh.status) >= 0 ? received : null, missing: miss, missingCogs: missCogs, missingPrice: missPrice,
          daysInTransit: shippedStates.indexOf(sh.status) >= 0 && sh.status !== 'CLOSED' ? Math.max(0, sh.daysSinceShip) : null,
          overdue: sh.overdue, items: sh.items, flags: flags, ruleIds: ids };
      });
    });
  }
  function movements(model) {
    return cache(model, 'movements', function () {
      var P = model.params, M = P.MONTH, raw = model.raw;
      var removals = raw.fba_removals.rows.map(function (r) {
        var s = model.skus[r.sku];
        return { date: r['request-date'].slice(0, 10), id: r['order-id'], type: r['order-type'], status: r['order-status'], sku: r.sku,
          disposition: r.disposition, requested: r['requested-quantity'], done: r['disposed-quantity'] + r['shipped-quantity'],
          inProcess: r['in-process-quantity'], fee: r['removal-fee'], valueCogs: s ? r['requested-quantity'] * s.cogs : 0 };
      });
      var keys = ['Starting Warehouse Balance', 'Receipts', 'Customer Shipments', 'Customer Returns', 'Found', 'Lost', 'Damaged', 'Disposed', 'Other Events', 'Ending Warehouse Balance'];
      var ledger = {}, ym = M.slice(5, 7) + '/' + M.slice(0, 4);
      keys.forEach(function (k) { ledger[k] = 0; });
      raw.fba_ledger_summary.rows.forEach(function (r) { if (r.Date === ym && r.Disposition === 'SELLABLE') keys.forEach(function (k) { ledger[k] += r[k] || 0; }); });
      var disp = {}, fbaRet = 0, reasons = {};
      raw.fba_customer_returns.rows.forEach(function (r) {
        if (r['return-date'].slice(0, 7) !== M) return;
        disp[r['detailed-disposition']] = (disp[r['detailed-disposition']] || 0) + r.quantity; fbaRet += r.quantity;
      });
      var fbaUnits = sum(model.list.filter(function (s) { return s.channel === 'FBA'; }), function (s) { return s.months[M].units; });
      var reimb = raw.fba_reimbursements.rows.map(function (r) {
        return { date: r['approval-date'].slice(0, 10), reason: r.reason, sku: r.sku, qty: r['quantity-reimbursed-total'], tl: r['amount-total'] };
      });
      return { removals: removals, ledger: ledger, ledgerMonth: ym, dispositions: disp, fbaReturns: fbaRet, fbaUnits: fbaUnits,
        fbaReturnRate: fbaUnits ? fbaRet / fbaUnits : 0, sellable: disp.SELLABLE || 0, unsellable: fbaRet - (disp.SELLABLE || 0), reimbursements: reimb,
        ruleIds: ['STK-16'] };
    });
  }
  function agingRows(model) {
    return cache(model, 'agingRows', function () {
      var P = model.params, M = P.MONTH, ltsf = {};
      model.raw.fba_ltsf.rows.forEach(function (r) { if (r['snapshot-date'].slice(0, 7) === M) ltsf[r.sku] = r['amount-charged']; });
      return model.list.filter(function (s) { return s.inv; }).map(function (s) {
        var b = s.inv.ageBuckets || { '0-90': 0, '91-180': 0, '181-270': 0, '271-365': 0, '365+': 0 };
        var aged = agedUnits(s), ov = overstockCost(s, P), excess = Math.max(0, s.inv.fulfillable - P.EXCESS_DAYS * s.inv.v30);
        var old90 = b['91-180'] + aged;
        var dead = s.inv.v30 === 0 && s.inv.fulfillable > 0 && old90 > 0;
        var saved = aged && s.inv.fulfillable ? s.inv.aisNextMonth + s.inv.storageNextMonth * aged / s.inv.fulfillable : 0;
        var act = null;
        if (aged || dead) act = s.inv.v30 > 0 ? 'İndirimle erit, yenilemeyi durdur' : 'Removal (geri çekme) oluştur';
        else if (excess > 0) act = 'Yenilemeyi durdur';
        return { sku: s.sku, s: s, title: s.title, buckets: b, aged: aged, agedCogs: aged * s.cogs, agedPrice: aged * s.price,
          storageNext: s.inv.storageNextMonth, ais: s.inv.aisNextMonth, ltsfCharged: ltsf[s.sku] || 0, excess: excess, excessReport: s.inv.excessReport,
          excessFee: ov.tl, dead: dead, action: act, saved: aged ? saved : (excess > 0 ? ov.tl : 0), v30: s.inv.v30, fulfillable: s.inv.fulfillable,
          ruleIds: ['STK-04', 'STK-05', 'STK-12', 'STK-13'] };
      }).filter(function (r) { return r.aged > 0 || r.excess > 0 || r.dead; })
        .sort(function (a, b) { return b.saved - a.saved || b.aged - a.aged; });
    });
  }
  function velocityRows(model) {
    return cache(model, 'velocityRows', function () {
      var P = model.params;
      return model.list.filter(function (s) { return s.inv; }).map(function (s) {
        var iv = s.inv, u30 = iv.v30 * 30;
        var trend = iv.v30 >= P.MOVER_MIN_V30 ? (iv.v7 > iv.v30 * P.TREND_UP ? 'up' : (iv.v7 < iv.v30 * P.TREND_DOWN ? 'down' : 'flat')) : 'flat';
        var pl = model.raw.fba_inventory_planning.rows.filter(function (r) { return r.sku === s.sku; })[0];
        return { sku: s.sku, s: s, title: s.title, v7: iv.v7, v30: iv.v30, v60: iv.v60, v90: iv.v90, trend: trend,
          change: iv.v30 > 0 ? iv.v7 / iv.v30 - 1 : null, sellThrough: u30 + iv.fulfillable > 0 ? u30 / (u30 + iv.fulfillable) : null,
          sellThroughReport: pl ? pl['sell-through'] : null, fulfillable: iv.fulfillable, ruleIds: ['STK-11'] };
      });
    });
  }
  function strandedRows(model) {
    return model.raw.fba_stranded.rows.map(function (r) {
      var s = model.skus[r.sku];
      return { sku: r.sku, s: s, title: r['product-name'], reason: r['stranded-reason'], message: r['error-message'], action: r['primary-action'],
        since: r['date-stranded'], autoRemoval: r['Date-to-take-auto-removal'], qty: r['fulfillable-qty'], price: r['your-price'],
        stuckTL: r['fulfillable-qty'] * r['your-price'], days: daysBetween(r['date-stranded'], model.params.TODAY), ruleIds: ['STK-14'] };
    });
  }
  function nonFbaStock(model) {
    var P = model.params, M = P.MONTH;
    return model.list.filter(function (s) { return !s.inv; }).map(function (s) {
      var c = cover(s);
      return { sku: s.sku, s: s, title: s.title, channel: s.channel, stock: s.stock, v30: s.v30, cover: c, band: coverBand(c, P),
        units: s.months[M].units, ruleIds: ['STK-01', 'STK-08'] };
    });
  }
  // ------------------------------------------------------------ Reklam (ADS-01…08)
  var ADS_TEXT = {
    'ADS-04': { name: 'Bastırılmış listing', why: 'Reklam gösterilmez ya da satamaz', act: 'Önce listingi düzelt' },
    'ADS-02': { name: 'Stok < 7 gün veya bitti', why: 'Reklam boş sayfaya ya da son stoğa gidiyor', act: 'Sevkiyat girene kadar kıs' },
    'ADS-01': { name: 'Kutu rakipte', why: 'Tıklama rakibin teklifine satışa gider, bedeli sende', act: 'Reklamı durdur veya kazanma fiyatına in' },
    'ADS-03': { name: 'MFN, Prime yok', why: 'Prime filtresinde görünmez, dönüşüm düşük', act: 'Önce FBA/SF’ye taşı' },
    'ADS-05': { name: 'Çok gösterim, az tıklama', why: 'Görsel, başlık veya fiyat ilgi çekmiyor', act: 'Görseli ve başlığı düzelt' },
    'ADS-06': { name: 'Çok tıklama, az satış', why: 'Sayfa satmıyor (fiyat, kutu, yorum, beden)', act: 'Reklamı büyütme, sayfayı düzelt' },
    'ADS-07': { name: 'Verimli: kutu sende, Prime, stok 30+ gün, iyi dönüşüm', why: 'Harcanan her ₺ satışa dönüyor', act: 'Bütçeyi buraya kaydır' }
  };
  function adsModule(model) {
    return cache(model, 'adsModule', function () {
      var P = model.params, M = P.MONTH, rows = adsRows(model), st = adsStats(model);
      var spend = sum(rows, function (r) { return r.ads.cost; }), sales = sum(rows, function (r) { return r.ads.sales7d; });
      var gms = sum(model.list, function (s) { return s.months[M].sales; });
      var wasted = sum(rows, function (r) { return r.wasted; });
      var eff = rows.filter(function (r) { return r.rule === 'ADS-07'; });
      var effSales = sum(eff, function (r) { return r.ads.sales7d; }), effUnits = sum(eff, function (r) { return r.ads.units; });
      var avgPrice = effUnits ? effSales / effUnits : 0;
      var groups = P.ADS_PRIORITY.concat(['ADS-07']).map(function (id) {
        var g = rows.filter(function (r) { return r.rule === id; });
        return { rule: id, text: ADS_TEXT[id], rows: g, spend: sum(g, function (r) { return r.ads.cost; }), wasted: sum(g, function (r) { return r.wasted; }),
          missedClicks: sum(g, function (r) { return r.missedClicks; }) };
      });
      var chain = rows.map(function (r) {
        var mo = r.s.months[M];
        return { sku: r.sku, s: r.s, rule: r.rule, impressions: r.ads.impressions, clicks: r.ads.clicks, ctr: r.ads.ctr, sessions: mo.sessions,
          units: mo.units, cvr: mo.cvr, adsUnits: r.ads.units, adsCvr: r.ads.adsCvr, cost: r.ads.cost, sales7d: r.ads.sales7d,
          roas: r.ads.cost ? r.ads.sales7d / r.ads.cost : 0, wasted: r.wasted, bb: r.bb, cover: r.cover,
          shiftSales: r.shiftSales, shiftUnits: avgPrice ? r.shiftSales / avgPrice : 0 };
      });
      var shiftSales = wasted * rows.effRoas;
      return { spend: spend, sales: sales, roas: spend ? sales / spend : 0, adsShare: gms ? spend / gms : 0, gms: gms, wasted: wasted,
        effRoas: rows.effRoas, shiftSales: shiftSales, shiftUnits: avgPrice ? shiftSales / avgPrice : 0, effCount: eff.length,
        medianCtr: st.medianCtr, medianCvr: st.medianCvr, groups: groups, chain: chain, advertised: rows.length,
        ruleIds: ['ADS-01', 'ADS-02', 'ADS-03', 'ADS-04', 'ADS-05', 'ADS-06', 'ADS-07', 'ADS-08'] };
    });
  }
  // ------------------------------------------------------------ Buy box & rakipler (BB-01…06)
  function bbLever(s, w, P) {
    if (s.foep.status !== 'VALID_FOEP') return { text: 'Teklif kutuya uygun değil: önce teklifi düzelt', rule: 'BB-06' };
    var landed = s.price * (1 - (s.deal ? s.deal.pct : 0));
    if (landed > s.foep.priceToWin + 0.005) {
      if (w && w.prime && !s.prime) return { text: 'Kazanan Prime’lı, sen MFN: FBA/SF’ye taşı veya fiyatı düşür', rule: 'BB-06' };
      return { text: 'Fiyatı kazanma fiyatına çek', rule: 'BB-06' };
    }
    if (w && w.prime && !s.prime) return { text: 'Fiyat yetiyor ama Prime yok: FBA/SF’ye taşı', rule: 'BB-06' };
    return { text: 'Fiyat yetiyor: gönderim hızı ve hesap metriklerini kontrol et', rule: 'BB-06' };
  }
  function buyBoxModule(model) {
    return cache(model, 'bbModule', function () {
      var P = model.params, M = P.MONTH, live = model.list.filter(function (s) { return s.months[M].sessions > 0; });
      var sess = sum(live, function (s) { return s.months[M].sessions; });
      var weighted = sess ? sum(live, function (s) { return s.months[M].sessions * s.months[M].bb; }) / sess : 0;
      var rows = model.list.filter(function (s) { return s.offers.competitors.length || s.months[M].bb < P.BB_LOST_THRESHOLD; }).map(function (s) {
        var mo = s.months[M], w = s.offers.competitors.filter(function (c) { return c.winner; })[0] || null;
        var landed = s.price * (1 - (s.deal ? s.deal.pct : 0)), ptw = s.foep.status === 'VALID_FOEP' ? s.foep.priceToWin : null;
        var lost = mo.bb < P.BB_LOST_THRESHOLD;
        var recUnits = lost && !s.listing.suppressed ? Math.max(0, mo.sessions * (cWin(s, P) - mo.cvr)) : 0;
        return { sku: s.sku, s: s, title: s.title, bb: mo.bb, sessions: mo.sessions, lost: lost, landed: landed, priceToWin: ptw, foepStatus: s.foep.status,
          gap: ptw !== null ? landed - ptw : null, gapPct: ptw ? landed / ptw - 1 : null, winner: w, competitors: s.offers.competitors.length,
          lever: lost ? bbLever(s, w, P) : null, recUnits: recUnits, recTL: recUnits * s.price, recProfit: recUnits * Math.max(0, marginNow(s, P).margin),
          ruleIds: ['BB-01', 'BB-05', 'BB-06'] };
      });
      var comp = {};
      model.list.forEach(function (s) {
        var landed = s.price * (1 - (s.deal ? s.deal.pct : 0));
        s.offers.competitors.forEach(function (c) {
          var x = comp[c.sellerId] || (comp[c.sellerId] = { sellerId: c.sellerId, name: c.name === undefined ? null : c.name, profileUrl: c.profileUrl || null,
            channel: chLabel(c), fba: c.fba, prime: c.prime, rating: c.rating, feedbackCount: c.feedbackCount, overlap: 0, wins: 0, gapSum: 0, skus: [] });
          x.overlap++; x.skus.push(s.sku);
          if (c.winner) { x.wins++; x.gapSum += c.price - landed; }
        });
      });
      var competitors = Object.keys(comp).map(function (k) {
        var x = comp[k]; x.avgGap = x.wins ? x.gapSum / x.wins : null; x.winRate = x.overlap ? x.wins / x.overlap : 0; x.shared = x.skus.slice(); x.ruleIds = ['BB-02', 'BB-07']; return x;
      })
        .sort(function (a, b) { return b.overlap - a.overlap || b.wins - a.wins; });
      var losses = [];
      model.list.forEach(function (s) {
        var w = s.offers.competitors.filter(function (c) { return c.winner; })[0];
        if (!w) return;
        var landed = s.price * (1 - (s.deal ? s.deal.pct : 0));
        losses.push({ sku: s.sku, s: s, asin: s.asin, winner: w, winnerPrice: w.price, ours: landed, diff: landed - w.price, bb: s.months[M].bb, ruleIds: ['BB-03'] });
      });
      losses.sort(function (a, b) { return b.diff - a.diff; });
      var lostRows = rows.filter(function (r) { return r.lost; });
      return { weighted: weighted, lostCount: lostRows.length, recUnits: sum(lostRows, function (r) { return r.recUnits; }),
        recTL: sum(lostRows, function (r) { return r.recTL; }), recProfit: sum(lostRows, function (r) { return r.recProfit; }),
        rows: rows, competitors: competitors, losses: losses, wars: priceWars(model), pricingHealth: pricingHealth(model),
        ruleIds: ['BB-01', 'BB-02', 'BB-03', 'BB-04', 'BB-05', 'BB-06', 'BB-07'] };
    });
  }
  function bySkuAsin(model) { return cache(model, 'asinSku', function () { var o = {}; model.list.forEach(function (s) { o[s.asin] = s; }); return o; }); }
  function priceWars(model) {
    var P = model.params, from = new Date(Date.parse(P.TODAY) - P.PRICE_WAR_DAYS * 86400000).toISOString().slice(0, 10), by = {}, out = [];
    model.raw.notifications.notifications.forEach(function (n) {
      if (n.NotificationType !== 'ANY_OFFER_CHANGED') return;
      var a = n.Payload.AnyOfferChangedNotification, d = n.EventTime.slice(0, 10);
      if (d < from) return;
      (by[a.OfferChangeTrigger.ASIN] = by[a.OfferChangeTrigger.ASIN] || []).push({ date: d, price: amt(a.Summary.BuyBoxPrices[0].LandedPrice) });
    });
    Object.keys(by).forEach(function (asin) {
      var ev = by[asin].sort(function (x, y) { return x.date < y.date ? -1 : 1; });
      var falls = 0;
      for (var i = 1; i < ev.length; i++) if (ev[i].price < ev[i - 1].price) falls++;
      var drop = 1 - ev[ev.length - 1].price / ev[0].price;
      var s = bySkuAsin(model)[asin];
      var war = ev.length >= P.PRICE_WAR_MIN_EVENTS && falls === ev.length - 1 && drop >= P.PRICE_WAR_DROP;
      if (war) out.push({ asin: asin, sku: s ? s.sku : null, s: s, events: ev, drop: drop, first: ev[0].price, last: ev[ev.length - 1].price,
        breakEven: s ? breakEvenPrice(s, {}, P) : null, ruleIds: ['BB-04'] });
    });
    return out.sort(function (a, b) { return b.drop - a.drop; });
  }
  function pricingHealth(model) {
    return model.raw.notifications.notifications.filter(function (n) { return n.notificationType === 'PRICING_HEALTH'; }).map(function (n) {
      var p = n.payload, s = bySkuAsin(model)[p.offerChangeTrigger.asin];
      return { date: n.eventTime.slice(0, 10), issue: p.issueType, asin: p.offerChangeTrigger.asin, sku: s ? s.sku : null, s: s,
        landed: p.merchantOffer.landedPrice.amount, fulfillment: p.merchantOffer.fulfillmentType, ruleIds: ['BB-04'] };
    });
  }
  // ------------------------------------------------------------ Kanal & Prime (CH-01…05)
  function channelModule(model) {
    return cache(model, 'channelModule', function () {
      var P = model.params, M = P.MONTH, pm = primeMultiplier(model), mix = {};
      ['FBA', 'SF', 'MFN'].forEach(function (c) { mix[c] = { channel: c, skus: 0, units: 0, gms: 0, sessions: 0 }; });
      model.list.forEach(function (s) { var x = mix[s.channel], mo = s.months[M]; x.skus++; x.units += mo.units; x.gms += mo.sales; x.sessions += mo.sessions; });
      var tot = { skus: model.list.length, units: 0, gms: 0, sessions: 0 };
      Object.keys(mix).forEach(function (k) { var x = mix[k]; x.cvr = x.sessions ? x.units / x.sessions : 0; tot.units += x.units; tot.gms += x.gms; tot.sessions += x.sessions; });
      var primeUnits = mix.FBA.units + mix.SF.units, primeGms = mix.FBA.gms + mix.SF.gms;
      var cands = model.list.filter(function (s) { return s.channel === 'MFN' && s.v30 > 0 && !s.listing.suppressed; }).map(function (s) {
        var mo = s.months[M], now = marginNow(s, P), fba = unitMargin(s, { channel: 'FBA', couponTL: s.coupon ? s.coupon.tl : 0 }, P);
        var up = mo.units * (pm.multiplier - 1);
        return { sku: s.sku, s: s, title: s.title, units: mo.units, cvr: mo.cvr, sessions: mo.sessions, upUnits: up, upTL: up * s.price,
          marginNow: now.margin, marginFba: fba.margin, fbaFee: fba.fulfil, profit: (mo.units + up) * fba.margin - mo.units * now.margin,
          ruleIds: ['CH-03', 'CH-04'] };
      }).sort(function (a, b) { return b.profit - a.profit; });
      var mfnDeals = [];
      model.list.forEach(function (s) {
        if (s.channel !== 'MFN') return;
        s.promos.forEach(function (p) { if (p.type === 'DEAL' && (p.status === 'RUNNING' || p.status === 'UPCOMING')) mfnDeals.push({ sku: s.sku, s: s, promotionId: p.promotionId, title: p.title, status: p.status, ruleIds: ['CH-05'] }); });
      });
      return { mix: ['FBA', 'SF', 'MFN'].map(function (k) { return mix[k]; }), total: tot, primeUnitShare: tot.units ? primeUnits / tot.units : 0,
        primeGmsShare: tot.gms ? primeGms / tot.gms : 0, primeSkuShare: (mix.FBA.skus + mix.SF.skus) / tot.skus, prime: pm, candidates: cands,
        candUnits: sum(cands, function (c) { return c.upUnits; }), candTL: sum(cands, function (c) { return c.upTL; }), candProfit: sum(cands, function (c) { return c.profit; }),
        mfnDeals: mfnDeals, ruleIds: ['CH-01', 'CH-02', 'CH-03', 'CH-04', 'CH-05'] };
    });
  }
  // ------------------------------------------------------------ Deal & kupon (DL-01…06)
  function dealModule(model) {
    return cache(model, 'dealModule', function () {
      var P = model.params, M = P.MONTH, raw = model.raw, perf = {}, fees = {};
      raw.promotion_performance.promotions.forEach(function (p) { perf[p.promotionId] = p; });
      model.meta.months.forEach(function (m) {
        raw['financial_events_' + m].payload.FinancialEvents.SellerDealPaymentEventList.forEach(function (e) { fees[e.dealId] = (fees[e.dealId] || 0) + amt(e.totalAmount); });
      });
      var deals = raw.promotions.promotions.filter(function (p) { return p.promotionType === 'DEAL'; }).map(function (p) {
        var items = p.selection.selectionDetails.items.map(function (it) {
          var s = model.skus[it.sku], dp = it.benefit.price.amount, err = (it.issues || []).filter(function (i) { return i.severity === 'ERROR'; });
          var dm = unitMargin(s, { dealPct: 1 - dp / s.price, couponTL: s.coupon ? s.coupon.tl : 0 }, P), lm = marginNow(s, P);
          var maxP = maxDealPrice(s, P);
          return { sku: s.sku, s: s, title: s.title, listPrice: s.price, dealPrice: dp, pct: 1 - dp / s.price, maxDealPrice: maxP, errors: err,
            needed: err.length ? maxP : null, dealMargin: dm.margin, dealMarginPct: dm.marginPct, listMargin: lm.margin,
            mfn: s.channel === 'MFN', badgeLost: !!(s.ref.wasPrice && s.price > s.ref.wasPrice + 0.005), wasPrice: s.ref.wasPrice, ruleIds: ['DL-02', 'DL-03', 'DL-05'] };
        });
        var start = p.schedule.startDate.slice(0, 10), end = p.schedule.endDate.slice(0, 10);
        var suppressed = p.status === 'FAILED' || items.some(function (i) { return i.errors.length; });
        var group = suppressed ? 'suppressed' : (p.status === 'RUNNING' ? 'live' : (p.status === 'UPCOMING' ? 'upcoming' : 'other'));
        var daysLeft = daysBetween(P.TODAY, end);
        var pf = perf[p.promotionId] || null;
        return { id: p.promotionId, title: p.promotionTitle, status: p.status, group: group, start: start, end: end, daysLeft: daysLeft,
          ending: p.status === 'RUNNING' && !suppressed && daysLeft >= 0 && daysLeft <= P.DEAL_ENDING_DAYS, items: items,
          mfn: items.some(function (i) { return i.mfn; }), negItems: items.filter(function (i) { return i.dealMargin < 0; }).length,
          badgeLost: items.some(function (i) { return i.badgeLost; }), fee: fees[p.promotionId] ? -fees[p.promotionId] : 0,
          upfront: p.feeSnapshot && p.feeSnapshot.previewedFeeRates ? p.feeSnapshot.previewedFeeRates.upfrontFee.rate.amount : null,
          perf: pf ? { glanceViews: pf.glanceViews, units: pf.unitsSold, revenue: pf.revenue, conv: pf.glanceViews ? pf.unitsSold / pf.glanceViews : 0 } : null,
          ruleIds: ['DL-01', 'DL-06'] };
      });
      var coupons = raw.coupon_performance.coupons.map(function (c) {
        var asins = c.asins.map(function (a) { return a.asin; });
        var skus = model.list.filter(function (s) { return asins.indexOf(s.asin) >= 0; });
        var pre = skus.length ? sum(skus, function (s) { return unitMargin(s, { couponTL: 0 }, P).margin; }) / skus.length : 0;
        var costPer = c.redemptions ? c.budgetSpent / c.redemptions : 0, share = pre > 0 ? costPer / pre : null;
        var level = pre <= 0 || costPer >= pre ? 'neg' : (share >= P.COUPON_COST_WARN ? 'warn' : 'ok');
        return { id: c.couponId, name: c.name, type: c.discountType, value: c.discountAmount, clips: c.clips, redemptions: c.redemptions,
          redeemRate: c.clips ? c.redemptions / c.clips : 0, budget: c.budget, budgetUsed: c.budgetPercentageUsed / 100, discount: c.totalDiscount,
          fees: c.budgetSpent - c.totalDiscount, cost: c.budgetSpent, sales: c.sales, salesPerCost: c.budgetSpent ? c.sales / c.budgetSpent : null,
          costPer: costPer, preMargin: pre, share: share, level: level, skus: skus.map(function (s) { return s.sku; }), ruleIds: ['DL-04'] };
      });
      return { deals: deals, coupons: coupons,
        counts: { live: deals.filter(function (d) { return d.group === 'live'; }).length, upcoming: deals.filter(function (d) { return d.group === 'upcoming'; }).length,
          suppressed: deals.filter(function (d) { return d.group === 'suppressed'; }).length, ending: deals.filter(function (d) { return d.ending; }).length },
        couponCost: sum(coupons, function (c) { return c.cost; }), dealFees: sum(deals, function (d) { return d.fee; }),
        ruleIds: ['DL-01', 'DL-02', 'DL-03', 'DL-04', 'DL-05', 'DL-06'] };
    });
  }
  // ------------------------------------------------------------ Listing & varyasyon (LST-01…04)
  var SIZE_RE = / (\d{2}|XS|S|M|L|XL|XXL)( Beden)?$/;
  function modelName(title) { return title.replace(SIZE_RE, ''); }
  function listingModule(model) {
    return cache(model, 'listingModule', function () {
      var P = model.params, M = P.MONTH;
      var suppressed = model.list.filter(function (s) { return s.listing.suppressed; }).map(function (s) {
        var iss = s.listing.issues.filter(function (i) { return i.severity === 'ERROR'; })[0] || s.listing.issues[0];
        var cat = (iss.categories || []).filter(function (c) { return c !== 'LISTING'; })[0] || 'LISTING';
        return { sku: s.sku, s: s, asin: s.asin, title: s.title, code: iss.code, message: iss.message, category: cat,
          attribute: (iss.attributeNames || []).join(', '), enforcement: iss.enforcements.actions.map(function (a) { return a.action; }).join(', '),
          stock: s.stock, stuckTL: s.stock * s.price, since: s.listing.lastUpdated.slice(0, 10), days: daysBetween(s.listing.lastUpdated, P.TODAY),
          adsOn: !!(s.months[M].ads && s.months[M].ads.cost), prevUnits: s.months[P.PREV_MONTH].units, ruleIds: ['LST-01', 'LST-02'] };
      });
      var byCat = {};
      suppressed.forEach(function (r) { var c = byCat[r.category] || (byCat[r.category] = { category: r.category, count: 0, stuckTL: 0 }); c.count++; c.stuckTL += r.stuckTL; });
      // LST-03: one model name (itemName without size) must sit under one parent; a sized child must have a parent
      var models = {};
      model.list.forEach(function (s) {
        if (s.feeCategory === 'CANTA_AKSESUAR' || !SIZE_RE.test(s.title)) return;   // bedenli ürünler (ayakkabı, giyim)
        var k = modelName(s.title), x = models[k] || (models[k] = { name: k, children: [], parents: {} });
        x.children.push(s); x.parents[s.parentSku || '(yok)'] = (x.parents[s.parentSku || '(yok)'] || 0) + 1;
      });
      var broken = [];
      Object.keys(models).forEach(function (k) {
        var x = models[k], ps = Object.keys(x.parents);
        if (ps.length < 2 && ps[0] !== '(yok)') return;
        var orphan = x.children.filter(function (s) { return !s.parentSku; });
        var real = ps.filter(function (p) { return p !== '(yok)'; });
        var type = real.length > 1 ? 'split' : 'orphan';
        broken.push({ name: x.name, type: type, parents: x.parents, skus: x.children.map(function (s) { return s.sku; }),
          affected: type === 'split' ? x.children.filter(function (s) { return s.parentSku !== real[0]; }).map(function (s) { return s.sku; }) : orphan.map(function (s) { return s.sku; }),
          units: sum(x.children, function (s) { return s.months[M].units; }),
          text: type === 'split' ? 'Aynı model ' + real.length + ' ayrı ana üründe (' + real.join(', ') + '): bedenler tek sayfada seçilemiyor, yorumlar bölünüyor'
            : orphan.length + ' beden ana ürüne bağlı değil: müşteri bu bedeni ürün sayfasında seçemiyor', ruleIds: ['LST-03'] });
      });
      var statusCounts = { buyable: 0, discoverableOnly: 0, none: 0 };
      model.list.forEach(function (s) {
        var st = s.listing.status || [];
        if (st.indexOf('BUYABLE') >= 0) statusCounts.buyable++; else if (st.indexOf('DISCOVERABLE') >= 0) statusCounts.discoverableOnly++; else statusCounts.none++;
      });
      var notes = model.raw.notifications.notifications.filter(function (n) { return n.notificationType === 'LISTINGS_ITEM_ISSUES_CHANGE'; }).map(function (n) {
        return { date: n.eventTime.slice(0, 10), sku: n.payload.Sku, severity: n.payload.IssueSeverity.join(', '), actions: n.payload.EnforcementActions.join(', ') };
      });
      return { suppressed: suppressed, byCategory: Object.keys(byCat).map(function (k) { return byCat[k]; }).sort(function (a, b) { return b.stuckTL - a.stuckTL; }),
        stuckTL: sum(suppressed, function (r) { return r.stuckTL; }), broken: broken, stranded: strandedRows(model), status: statusCounts, notifications: notes,
        ruleIds: ['LST-01', 'LST-02', 'LST-03', 'LST-04'] };
    });
  }
  function fixListCsv(lm, model) {
    function q(x) { x = String(x === null || x === undefined ? '' : x); return /[",\n;]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }
    var lines = ['sku,asin,issue_code,message,attribute'];
    lm.suppressed.forEach(function (r) { lines.push([r.sku, r.asin, r.code, r.message, r.attribute].map(q).join(',')); });
    lm.stranded.forEach(function (r) { lines.push([r.sku, r.s ? r.s.asin : '', 'STRANDED', r.reason + ': ' + r.message, ''].map(q).join(',')); });
    lm.broken.forEach(function (b) { b.affected.forEach(function (sku) { lines.push([sku, model.skus[sku] ? model.skus[sku].asin : '', 'VARIATION', b.text, 'parent_sku'].map(q).join(',')); }); });
    return lines.join('\n') + '\n';
  }
  // ------------------------------------------------------------ İade & hesap sağlığı (RT-01…04, HL-01…02)
  function returnsModule(model) {
    return cache(model, 'returnsModule', function () {
      var P = model.params, M = P.MONTH, months = model.meta.months.slice(-P.RT_WINDOW_MONTHS);
      var totRet = 0, totUnits = 0, reasons = {}, winRet = 0, winUnits = 0;
      model.list.forEach(function (s) {
        totRet += s.returns.units; totUnits += s.months[M].units;
        Object.keys(s.returns.reasons).forEach(function (r) { reasons[r] = (reasons[r] || 0) + s.returns.reasons[r]; });
        months.forEach(function (m) { winRet += s.returnsByMonth[m].units; winUnits += s.months[m].units; });
      });
      var avg = totUnits ? totRet / totUnits : 0, avgWin = winUnits ? winRet / winUnits : 0;
      var rows = model.list.filter(function (s) { return s.returns.units > 0 || months.some(function (m) { return s.returnsByMonth[m].units > 0; }); }).map(function (s) {
        var um = marginNow(s, P), r60 = 0, u60 = 0, rs = {};
        months.forEach(function (m) {
          var x = s.returnsByMonth[m]; r60 += x.units; u60 += s.months[m].units;
          Object.keys(x.reasons).forEach(function (k) { rs[k] = (rs[k] || 0) + x.reasons[k]; });
        });
        var size = sum(P.RT_SIZE_REASONS, function (k) { return rs[k] || 0; });
        var rate60 = u60 ? r60 / u60 : 0;
        var high = r60 >= P.RT_MIN_RETURNS && rate60 >= P.RT_HIGH_MULT * avgWin;
        var cost = s.returns.units * (um.fulfil + P.REFUND_ADMIN_SHARE * um.commission) + (s.returns.units - s.returns.sellable) * s.cogs;
        var top = Object.keys(rs).sort(function (a, b) { return rs[b] - rs[a]; })[0] || null;
        return { sku: s.sku, s: s, title: s.title, channel: s.channel, returns: s.returns.units, units: s.months[M].units, rate: s.returns.rate,
          returns60: r60, units60: u60, rate60: rate60, sizeShare: r60 ? size / r60 : 0, reasons: rs, topReason: top, high: high, cost: cost,
          fix: high ? (r60 && size / r60 >= 0.5 ? 'Beden tablosu ve “kalıbı dar/geniş” notu ekle' : 'Ürün açıklamasını ve görselleri gözden geçir') : null,
          ruleIds: ['RT-01', 'RT-02', 'RT-03', 'RT-04'] };
      }).sort(function (a, b) { return (b.high - a.high) || b.rate60 - a.rate60; });
      var sizeTot = sum(P.RT_SIZE_REASONS, function (k) { return reasons[k] || 0; });
      return { rows: rows, total: totRet, units: totUnits, avg: avg, avgWindow: avgWin, windowMonths: months,
        reasons: Object.keys(reasons).map(function (k) { return { reason: k, units: reasons[k], share: totRet ? reasons[k] / totRet : 0 }; }).sort(function (a, b) { return b.units - a.units; }),
        sizeShare: totRet ? sizeTot / totRet : 0, cost: sum(rows, function (r) { return r.cost; }), high: rows.filter(function (r) { return r.high; }),
        ruleIds: ['RT-01', 'RT-02', 'RT-03', 'RT-04'] };
    });
  }
  var HL_NAMES = { lateShipmentRate: 'Geç gönderim oranı', preFulfillmentCancellationRate: 'Gönderim öncesi iptal', validTrackingRate: 'Geçerli takip numarası',
    onTimeDeliveryRate: 'Zamanında teslim', listingPolicyViolations: 'Listing politika ihlali', productAuthenticityCustomerComplaints: 'Orijinallik şikâyeti' };
  function healthModule(model) {
    return cache(model, 'healthModule', function () {
      var P = model.params, M = P.MONTH, h = model.health, pm = h.performanceMetrics[0], rows = [];
      ['afn', 'mfn'].forEach(function (k) {
        var x = pm.orderDefectRate[k];
        rows.push({ key: 'odr-' + k, name: 'Sipariş kusur oranı (ODR) · ' + (k === 'afn' ? 'FBA' : 'satıcı gönderimi'), rate: x.rate, target: x.targetValue,
          condition: x.targetCondition, status: x.status, count: x.orderWithDefects.count, base: x.orderCount, ruleIds: ['HL-01'] });
      });
      ['lateShipmentRate', 'preFulfillmentCancellationRate', 'validTrackingRate', 'onTimeDeliveryRate'].forEach(function (k) {
        var x = pm[k]; if (!x) return;
        var count = x.lateShipmentCount !== undefined ? x.lateShipmentCount : (x.cancellationCount !== undefined ? x.cancellationCount : (x.validTrackingCount !== undefined ? x.validTrackingCount : x.onTimeDeliveryCount));
        var base = x.orderCount !== undefined ? x.orderCount : (x.shipmentCount !== undefined ? x.shipmentCount : x.shipmentCountWithValidTracking);
        rows.push({ key: k, name: HL_NAMES[k], rate: x.rate, target: x.targetValue, condition: x.targetCondition, status: x.status, count: count, base: base, ruleIds: ['HL-01'] });
      });
      ['listingPolicyViolations', 'productAuthenticityCustomerComplaints'].forEach(function (k) {
        var x = pm[k]; if (!x) return;
        rows.push({ key: k, name: HL_NAMES[k], rate: null, defects: x.defectsCount, target: x.targetValue, condition: x.targetCondition, status: x.status, ruleIds: ['HL-01'] });
      });
      // HL-02: seller-fulfilled (MFN + SF) Kasım orders per SKU from ShipmentEvents
      var orders = {};
      model.raw['financial_events_' + M].payload.FinancialEvents.ShipmentEventList.forEach(function (ev) {
        var seen = {};
        ev.ShipmentItemList.forEach(function (it) {
          var s = model.skus[it.SellerSKU];
          if (!s || s.channel === 'FBA' || seen[s.sku]) return;
          seen[s.sku] = 1; orders[s.sku] = (orders[s.sku] || 0) + 1;
        });
      });
      var totalOrders = sum(Object.keys(orders), function (k) { return orders[k]; });
      var drivers = Object.keys(orders).map(function (k) { var s = model.skus[k]; return { sku: k, s: s, title: s.title, channel: s.channel, orders: orders[k],
        share: totalOrders ? orders[k] / totalOrders : 0, ruleIds: ['HL-02'] }; })
        .sort(function (a, b) { return b.orders - a.orders; }).slice(0, P.HL_DRIVER_TOP);
      var byCh = { MFN: 0, SF: 0 };
      Object.keys(orders).forEach(function (k) { byCh[model.skus[k].channel] += orders[k]; });
      return { status: h.accountStatuses[0].status, ahr: pm.accountHealthRating ? pm.accountHealthRating.ahrStatus : null, rows: rows,
        bad: rows.filter(function (r) { return r.status === 'BAD'; }), drivers: drivers, sellerOrders: totalOrders, byChannel: byCh,
        accountChanges: model.raw.notifications.notifications.filter(function (n) { return n.notificationType === 'ACCOUNT_STATUS_CHANGED'; }).length,
        ruleIds: ['HL-01', 'HL-02'] };
    });
  }
  // ------------------------------------------------------------ Aksiyon geçmişi (AKS-01)
  /* The metric an action is expected to move, measured now (before-snapshot when the seller marks it "Uygulandı"). */
  function actionMetric(model, a) {
    var P = model.params, M = P.MONTH, s = a.sku ? model.skus[a.sku] : null;
    if (a.rule === 'STK-10' && s) { var c = cover(s); return { metric: 'stok günü', value: c === null ? null : Math.round(c * 10) / 10 }; }
    if (a.rule === 'BB-05' && s) return { metric: 'buy box %', value: Math.round(s.months[M].bb * 1000) / 10 };
    if (a.rule === 'CH-04' && s) return { metric: 'dönüşüm %', value: Math.round(s.months[M].cvr * 1000) / 10 };
    if ((a.rule === 'MRJ-02' || a.rule === 'MRJ-03') && s) return { metric: 'birim marj ₺', value: Math.round(marginNow(s, P).margin) };
    if (a.rule === 'LST-02' && s) return { metric: 'bekleyen stok adet', value: s.stock };
    if (a.rule === 'STK-13' && s) return { metric: '181+ gün adet', value: agedUnits(s) };
    if (a.rule === 'DL-02') return { metric: 'gereken deal fiyatı ₺', value: Math.round(a.naturalTL) };
    if (/^ADS-/.test(a.rule)) return { metric: 'boşa reklam ₺/ay', value: Math.round(a.naturalTL) };
    if (a.rule === 'STK-07') return { metric: 'eksik adet maliyeti ₺', value: Math.round(a.naturalTL) };
    return { metric: 'kâr etkisi ₺/ay', value: Math.round(a.profitTL) };
  }
  function actionLog(model) {
    return model.raw.action_log.actions.map(function (x) {
      return { date: x.date, rule: x.ruleId, sku: x.sku, title: x.title, before: x.before, after: x.after,
        delta: x.after && x.before ? x.after.value - x.before.value : null, source: 'uygulama içi', ruleIds: ['AKS-01'] };
    });
  }
  // ================================================================== Kârlılık hedefi (MRJ-04…06), kolay P&L (PNL-18), Sponsored Brands (ADS-09)
  /* Margin and the target gap are linear in price, so the target price is found on the same function the waterfall uses (MRJ-05). */
  function targetPrice(s, opts, P, T) {
    var o = Object.assign({}, opts || {}, { adsPerUnit: adsPerUnit(s, P) });
    function g(p) { var u = unitMargin(s, Object.assign({}, o, { price: p }), P); return u.margin - T * u.netPrice; }
    var g0 = g(0), g1 = g(1000);
    if (g1 === g0) return null;
    var p = -g0 * 1000 / (g1 - g0);
    return p > 0 ? p : null;
  }
  /* MRJ-06: cost enters the margin 1:1, so the cost that hits the target at today's price is cost − (target margin − margin). */
  function targetCost(s, opts, P, T) {
    var u = unitMargin(s, opts, P);
    return s.cogs - (T * u.netPrice - u.margin);
  }
  function targetStatus(s, model, T) {
    var P = model.params, opts = { couponTL: s.coupon ? s.coupon.tl : 0 }, u = unitMargin(s, opts, P);
    T = T === undefined ? model.inputs.targetMargin : T;
    var status = u.marginPct >= T - 1e-9 ? 'hedefte' : (u.margin >= 0 ? 'yakın' : 'zararda');
    var tp = targetPrice(s, opts, P, T), tc = targetCost(s, opts, P, T), fix = null, fixKind = null;
    var ptw = s.foep.status === 'VALID_FOEP' ? s.foep.priceToWin : null;
    if (status !== 'hedefte') {
      var custTp = tp;
      if (tp !== null && ptw !== null && custTp > ptw + 0.005 && tc > 0) {
        fixKind = 'cost';
        fix = 'Maliyet ' + F.tl(Math.floor(tc)) + '’ye düşmeli (fiyatı ' + F.tl(Math.ceil(tp)) + ' yaparsan kutu rakibe geçer, kazanma fiyatı ' + F.price(ptw) + ')';
      } else if (tp !== null) {
        fixKind = 'price';
        fix = 'Hedef için fiyat ' + F.tl(Math.ceil(tp)) + ' olmalı' + (tc > 0 ? ' ya da maliyet ' + F.tl(Math.floor(tc)) + '’ye düşmeli' : '');
      } else { fixKind = 'none'; fix = 'Bu maliyet yapısıyla hedefe ulaşılamıyor'; }
    }
    return { status: status, target: T, margin: u.margin, marginPct: u.marginPct, targetPrice: tp, targetCost: tc, priceToWin: ptw, fix: fix, fixKind: fixKind,
      ruleIds: ['MRJ-04', 'MRJ-05', 'MRJ-06'] };
  }
  function targetRows(model) {
    return cache(model, 'targetRows', function () {
      return marginRows(model).map(function (r) { return Object.assign({}, r, { target: targetStatus(r.s, model) }); });
    });
  }
  /* "₺100'lük satıştan cebine kalan" — the monthly P&L in plain words; Σ lines = Satış, Satış + Σ kesintiler = cebine kalan (PNL-18). */
  function easyPnl(model, month) {
    var t = pnl(model, month).totals, S = t.sales;
    var lines = [
      { key: 'sales', label: 'Satış', value: t.sales, kind: 'base', rule: 'PNL-01', pop: 'Müşterilerin ödediği ürün bedeli, KDV dahil. Kaynak: Finances API, gönderilen siparişler.' },
      { key: 'returns', label: 'İadeler ve kupon indirimi', value: t.refunds + t.promo, rule: 'PNL-02', pop: 'İade edilen ürünlerin bedeli ve müşterinin sepette kullandığı kuponlar. Kaynak: Finances API.' },
      { key: 'kdv', label: 'KDV (devlete)', value: t.kdv + t.invoiceKdv, rule: 'PNL-12', sub: 'satıştaki ' + F.tl(-t.kdv) + ', faturalardan geri ' + F.tl(t.invoiceKdv),
        pop: 'Satış fiyatının içindeki KDV devlete gider, senin gelirin değil; Amazon ve kargo faturalarındaki KDV’yi bundan düşersin. Kaynak: satış tutarı × KDV oranı.' },
      { key: 'commission', label: 'Amazon komisyonu', value: t.commission, rule: 'PNL-03', sub: 'satışın ' + F.pct(t.effCommissionRate),
        pop: 'Amazon her satıştan kategorisine göre bir yüzde alır. Kaynak: Finances API, Commission ücreti.' },
      { key: 'ship', label: 'Kargo ve FBA ücreti', value: t.fba + t.shipping, rule: 'PNL-04', sub: 'FBA ' + F.tl(-t.fba) + ', kendi kargon ' + F.tl(-t.shipping),
        pop: 'FBA siparişlerinde Amazon’un gönderim ücreti, kendi gönderdiklerinde senin kargo ücretin. Kaynak: Finances API ve senin girdiğin kargo ücreti.' },
      { key: 'other', label: 'Depolama ve diğer Amazon ücretleri', value: t.storage + t.inbound + t.dealCouponFees + t.reimb, rule: 'PNL-05',
        sub: 'depolama ' + F.tl(-t.storage) + ', depoya gönderim ' + F.tl(-t.inbound) + ', deal/kupon ' + F.tl(-t.dealCouponFees) + ', tazminat +' + F.tl(t.reimb),
        pop: 'Depoda bekleyen stok, depoya gönderim, deal ve kupon ücretleri; kaybolan stok için Amazon’un ödediği tazminat düşülmüş. Kaynak: Finances API.' },
      { key: 'ads', label: 'Reklam', value: t.ads, rule: 'PNL-07', sub: 'satışın ' + F.pct(t.adsShare),
        pop: 'Sponsored Products ve Sponsored Brands harcaman. Kaynak: Amazon Ads API (ayrı yetki), faturası Finances’ta.' },
      { key: 'cogs', label: 'Ürün maliyeti', value: t.cogs, rule: 'PNL-10', manual: true,
        pop: 'Sattığın ürünleri sana kaça mal oldu: alış veya üretim, ambalaj ve diğer. Amazon bu bilgiyi bilmez; Maliyetlerim’den sen girersin.' },
      { key: 'stopaj', label: 'Stopaj (e-ticaret)', value: t.stopaj, rule: 'PNL-17', sub: 'KDV hariç satışın ' + F.pct(model.inputs.stopajRate, 1),
        pop: 'Pazar yeri ödemeni yaparken KDV hariç satışın küçük bir yüzdesini vergi olarak keser; yıllık gelir vergisinden düşülür. Kaynak: oran Maliyetlerim’de.' }
    ];
    if (t.fixed) lines.push({ key: 'fixed', label: 'Sabit giderler', value: t.fixed, rule: 'PNL-13', manual: true, pop: 'Kira, maaş, yazılım gibi her ay ödediğin giderler. Maliyetlerim’den sen girersin.' });
    lines.push({ key: 'net', label: 'Cebine kalan', value: t.net, kind: 'total', rule: 'PNL-13', pop: 'Satıştan bütün kesintiler çıktıktan sonra sana kalan kâr.' });
    lines.forEach(function (l) { l.per100 = S ? l.value / S * 100 : 0; });
    return { month: month, sales: S, net: t.net, per100: S ? t.net / S * 100 : 0, lines: lines, totals: t, ruleIds: ['PNL-18'] };
  }
  function sbModule(model) {
    return cache(model, 'sbModule', function () {
      var P = model.params, M = P.MONTH, raw = model.raw['ads_sb_campaigns_' + M];
      if (!raw) return null;
      var spEff = adsModule(model).effRoas;
      var rows = raw.rows.map(function (r) {
        var roas = r.cost ? r.sales / r.cost : 0;
        return { name: r.campaignName, id: r.campaignId, impressions: r.impressions, clicks: r.clicks, ctr: r.impressions ? r.clicks / r.impressions : 0,
          cost: r.cost, purchases: r.purchases, units: r.unitsSold, sales: r.sales, roas: roas, cvr: r.clicks ? r.purchases / r.clicks : 0,
          ntb: r.purchases ? r.newToBrandPurchases / r.purchases : 0, ntbSales: r.newToBrandSales, brandedSearches: r.brandedSearches, tos: r.topOfSearchImpressionShare,
          low: roas < P.SB_LOW_ROAS_SHARE * spEff, ruleIds: ['ADS-09'] };
      });
      var cost = sum(rows, function (r) { return r.cost; }), sales = sum(rows, function (r) { return r.sales; });
      return { brand: raw.brand, rows: rows, cost: cost, sales: sales, roas: cost ? sales / cost : 0, ntbSales: sum(rows, function (r) { return r.ntbSales; }),
        spEffRoas: spEff, low: rows.filter(function (r) { return r.low; }), ruleIds: ['ADS-09'] };
    });
  }
  // ------------------------------------------------------------ Varyasyon sağlığı (VAR-01…05) — Catalog Items relationships per parent
  function variationModule(model) {
    return cache(model, 'variationModule', function () {
      var P = model.params, M = P.MONTH, parents = model.catalogParents || {}, fam = {};
      Object.keys(parents).forEach(function (psku) {
        var c = parents[psku], rel = (c.relationships[0] && c.relationships[0].relationships[0]) || {};
        fam[psku] = { parentSku: psku, parentAsin: c.asin, name: c.attributes.item_name, brand: c.attributes.brand,
          theme: rel.variationTheme ? rel.variationTheme.theme : null, children: [], detached: [], orphans: [], mismatches: [], otherParents: [] };
      });
      model.list.forEach(function (s) { var c = s.catalog; if (c && c.parentSku && fam[c.parentSku]) fam[c.parentSku].children.push(s); });
      // same test as LST-03 (VAR-04): one model name = one family; a sized SKU without parent is an orphan of its model's family,
      // children of the same model under a second parent are detached from the main (largest) parent
      var byModel = {}, drop = {};
      model.list.forEach(function (s) {
        if (s.feeCategory === 'CANTA_AKSESUAR' || !SIZE_RE.test(s.title)) return;
        var k = modelName(s.title); (byModel[k] = byModel[k] || []).push(s);
      });
      Object.keys(byModel).forEach(function (k) {
        var kids = byModel[k], counts = {};
        kids.forEach(function (s) { var p = s.catalog && s.catalog.parentSku; if (p && fam[p]) counts[p] = (counts[p] || 0) + 1; });
        var ps = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a] || a.localeCompare(b); });
        if (!ps.length) return;
        var main = fam[ps[0]];
        kids.forEach(function (s) {
          var p = s.catalog && s.catalog.parentSku;
          if (!p || !fam[p]) main.orphans.push(s);
          else if (p !== ps[0]) { main.detached.push(s); drop[p] = true; if (main.otherParents.indexOf(p) < 0) main.otherParents.push(p); }
        });
      });
      function check(f, s) {
        var a = s.catalog ? s.catalog.attributes : {}, m = s.title.match(SIZE_RE), titleSize = m ? m[1] : null;
        if (a.size_name && titleSize && a.size_name !== titleSize) f.mismatches.push({ sku: s.sku, field: 'size_name', expected: titleSize, got: a.size_name });
        if (a.brand && f.brand && a.brand !== f.brand) f.mismatches.push({ sku: s.sku, field: 'brand', expected: f.brand, got: a.brand });
        if (s.catalog && s.catalog.theme && f.theme && s.catalog.theme !== f.theme) f.mismatches.push({ sku: s.sku, field: 'variation_theme', expected: f.theme, got: s.catalog.theme });
        if (a.item_name && modelName(a.item_name) !== f.name) f.mismatches.push({ sku: s.sku, field: 'item_name', expected: f.name, got: modelName(a.item_name) });
      }
      var families = Object.keys(fam).filter(function (k) { return !drop[k]; }).map(function (k) {
        var f = fam[k], all = f.children.concat(f.detached, f.orphans);
        all.forEach(function (s) { check(f, s); });
        var kinds = [];
        if (f.detached.length) kinds.push('split');
        if (f.orphans.length) kinds.push('orphan');
        if (!all.length) kinds.push('empty');
        if (f.mismatches.length) kinds.push('mismatch');
        var affected = {}, aff = [];
        f.detached.concat(f.orphans).forEach(function (s) { affected[s.sku] = s; });
        f.mismatches.forEach(function (x) { affected[x.sku] = model.skus[x.sku]; });
        Object.keys(affected).forEach(function (sku) { aff.push(affected[sku]); });
        var impact = sum(aff, function (s) { return s.months[M].units * s.price; });
        var fix = '', th = f.theme || 'SIZE_NAME';
        if (kinds[0] === 'split') fix = f.detached.map(function (s) { return s.sku; }).join(', ') + ' çocukları ' + f.otherParents.join(', ') + ' altında → bunları ' + f.parentSku + ' ebeveynine taşı (çocuk SKU’da parent_sku=' + f.parentSku + ', variation_theme=' + th + ')';
        else if (kinds[0] === 'orphan') fix = f.orphans.map(function (s) { return s.sku; }).join(', ') + ' ebeveyne bağlı değil → çocuk SKU’da parent_sku=' + f.parentSku + ' ve variation_theme=' + th + ' gönder';
        else if (kinds[0] === 'empty') fix = 'Ebeveyn ' + f.parentAsin + ' altında çocuk yok → çocukları bu ebeveyne bağla ya da ebeveyn listingini kapat';
        else if (kinds[0] === 'mismatch') { var x = f.mismatches[0]; fix = x.sku + ': ' + x.field + ' “' + x.got + '” ebeveynle uyuşmuyor (beklenen “' + x.expected + '”) → özelliği düzelt' + (f.mismatches.length > 1 ? ' (+' + (f.mismatches.length - 1) + ' uyumsuzluk daha)' : ''); }
        var ids = ['VAR-01'];
        if (kinds.indexOf('split') >= 0) ids.push('VAR-04');
        if (kinds.indexOf('orphan') >= 0 || kinds.indexOf('split') >= 0 || kinds.indexOf('empty') >= 0) ids.push('VAR-02');
        if (kinds.indexOf('mismatch') >= 0) ids.push('VAR-03');
        if (aff.length) ids.push('VAR-05');
        return { parentSku: f.parentSku, parentAsin: f.parentAsin, name: f.name, brand: f.brand, theme: f.theme, otherParents: f.otherParents,
          children: f.children, detached: f.detached, orphans: f.orphans, mismatches: f.mismatches, broken: kinds.length > 0, kinds: kinds, kind: kinds[0] || 'ok',
          affected: aff.map(function (s) { return s.sku; }), units: sum(aff, function (s) { return s.months[M].units; }), impactTL: impact, fix: fix, ruleIds: ids };
      });
      families.sort(function (a, b) { return (b.broken - a.broken) || (b.impactTL - a.impactTL) || a.name.localeCompare(b.name); });
      var broken = families.filter(function (f) { return f.broken; });
      return { families: families, brokenCount: broken.length, total: families.length,
        affectedCount: sum(broken, function (f) { return f.affected.length; }), impactTL: sum(broken, function (f) { return f.impactTL; }),
        ruleIds: ['VAR-01', 'VAR-02', 'VAR-03', 'VAR-04', 'VAR-05'] };
    });
  }
  function variationCsv(V) {
    function q(x) { x = String(x === null || x === undefined ? '' : x); return /[",\n;]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }
    var lines = ['parent_sku,parent_asin,sku,status,field,expected,got,fix'];
    V.families.filter(function (f) { return f.broken; }).forEach(function (f) {
      f.detached.forEach(function (s) { lines.push([f.parentSku, f.parentAsin, s.sku, 'kopuk', 'parent_sku', f.parentSku, s.catalog.parentSku, f.fix].map(q).join(',')); });
      f.orphans.forEach(function (s) { lines.push([f.parentSku, f.parentAsin, s.sku, 'yetim', 'parent_sku', f.parentSku, '', f.fix].map(q).join(',')); });
      f.mismatches.forEach(function (x) { lines.push([f.parentSku, f.parentAsin, x.sku, 'uyumsuz', x.field, x.expected, x.got, f.fix].map(q).join(',')); });
      if (f.kind === 'empty') lines.push([f.parentSku, f.parentAsin, '', 'çocuksuz ebeveyn', '', '', '', f.fix].map(q).join(','));
    });
    return lines.join('\n') + '\n';
  }
  // ------------------------------------------------------------ FBA stok izi (FBZ-01…05) — per-SKU timeline from ledger, adjustments, reimbursements, removals, inbound
  var FBZ_ORDER = ['shipped', 'received', 'lost', 'damaged', 'found', 'disposed', 'reimbursed', 'removal', 'returned', 'pending'];
  function fbaTraceModule(model) {
    return cache(model, 'fbaTraceModule', function () {
      var P = model.params, raw = model.raw, today = P.TODAY, ev = {}, lostQ = {}, foundQ = {}, matchedQ = {}, firstLost = {}, flagged = {}, lostOnly = 0;
      function push(sku, e) { (ev[sku] = ev[sku] || []).push(e); }
      var shippedStates = ['SHIPPED', 'IN_TRANSIT', 'DELIVERED', 'CHECKED_IN', 'RECEIVING', 'CLOSED'];
      model.list.forEach(function (s) {
        (s.adjustments || []).forEach(function (a) {
          var code = String(a.reason || '').charAt(0), d = a['adjusted-date'].slice(0, 10), q = Math.abs(a.quantity);
          var kind = code === 'M' ? 'lost' : (code === 'F' ? 'found' : (code === 'D' ? 'damaged' : (code === 'E' ? 'disposed' : 'adjust')));
          push(s.sku, { date: d, kind: kind, qty: q, fc: a['fulfillment-center-id'], ref: a['transaction-item-id'], tl: kind === 'lost' || kind === 'damaged' ? q * s.cogs : null, reason: a['reason-text'] || code });
          flagged[s.sku] = true;
          if (kind === 'lost') lostOnly += q;
          if (kind === 'lost' || kind === 'damaged') { lostQ[s.sku] = (lostQ[s.sku] || 0) + q; if (!firstLost[s.sku] || d < firstLost[s.sku]) firstLost[s.sku] = d; }
          if (kind === 'found') foundQ[s.sku] = (foundQ[s.sku] || 0) + q;
        });
      });
      raw.fba_reimbursements.rows.forEach(function (r) {
        var d = r['approval-date'].slice(0, 10), s = model.skus[r.sku];
        if (!s) return;
        flagged[r.sku] = true;
        // FBZ-03: a reimbursement pays for a lost / damaged event of the same SKU and reason family that happened ≤ REIMB_ELIGIBLE_DAYS before it
        var fam = /^Lost/.test(r.reason) ? 'lost' : (/^Damaged/.test(r.reason) ? 'damaged' : null), matched = null;
        (ev[r.sku] || []).forEach(function (e) { if (!matched && e.kind === fam && e.date <= d && daysBetween(e.date, d) <= P.REIMB_ELIGIBLE_DAYS) matched = e; });
        if (matched) { matched.reimbursed = true; matchedQ[r.sku] = (matchedQ[r.sku] || 0) + r['quantity-reimbursed-total']; }
        push(r.sku, { date: d, kind: 'reimbursed', qty: r['quantity-reimbursed-total'], tl: r['amount-total'], ref: r['reimbursement-id'], reason: r.reason, matched: !!matched });
      });
      raw.fba_removals.rows.forEach(function (r) {
        if (!model.skus[r.sku]) return;
        flagged[r.sku] = true;
        var done = r['disposed-quantity'] + r['shipped-quantity'];
        push(r.sku, { date: r['request-date'].slice(0, 10), kind: 'removal', qty: r['requested-quantity'], ref: r['order-id'], type: r['order-type'], status: r['order-status'], tl: r['removal-fee'] });
        push(r.sku, { date: r['last-updated-date'].slice(0, 10), kind: 'returned', qty: done || r['in-process-quantity'], ref: r['order-id'], type: r['order-type'],
          status: r['order-status'], pending: r['order-status'] !== 'Completed', inProcess: r['in-process-quantity'] });
      });
      var inboundGaps = [];
      inboundRows(model).forEach(function (r) {
        if (shippedStates.indexOf(r.status) < 0) return;
        var counted = ['RECEIVING', 'CLOSED'].indexOf(r.status) >= 0;
        r.items.forEach(function (it) {
          if (!it.shipped) return;
          push(it.sku, { date: r.created, kind: 'shipped', qty: it.shipped, fc: r.fc, ref: r.id });
          if (counted) {
            var gap = Math.max(0, it.shipped - it.received);
            push(it.sku, { date: r.eta, kind: 'received', qty: it.received, fc: r.fc, ref: r.id, gap: gap, closed: r.status === 'CLOSED' });
            if (gap > 0) flagged[it.sku] = true;
          }
        });
        if (r.missing > 0) inboundGaps.push({ id: r.id, status: r.status, fc: r.fc, eta: r.eta, shipped: r.shipped, received: r.received, missing: r.missing, missingCogs: r.missingCogs,
          items: r.items.filter(function (it) { return it.shipped > it.received; }).map(function (it) { return { sku: it.sku, s: model.skus[it.sku], shipped: it.shipped, received: it.received, missing: it.shipped - it.received }; }),
          closed: r.status === 'CLOSED', text: r.status === 'CLOSED' ? r.missing + ' adet eksik kapatıldı: tazminat adayı' : r.missing + ' adet henüz sayılmadı (teslim alınıyor)', ruleIds: ['FBZ-05', 'STK-07'] });
      });
      var claims = [], waiting = [];
      Object.keys(lostQ).forEach(function (sku) {
        var s = model.skus[sku], open = lostQ[sku] - (foundQ[sku] || 0) - (matchedQ[sku] || 0);
        if (open <= 0) return;
        var days = daysBetween(firstLost[sku], today), row = { sku: sku, s: s, qty: open, lostDate: firstLost[sku], daysWaiting: days, tl: open * s.cogs,
          fc: (ev[sku].filter(function (e) { return e.kind === 'lost' || e.kind === 'damaged'; })[0] || {}).fc, eligible: days >= P.REIMB_ELIGIBLE_DAYS, ruleIds: ['FBZ-04'] };
        if (row.eligible) { claims.push(row); push(sku, { date: today, kind: 'pending', qty: open, tl: row.tl, days: days }); }
        else { row.daysLeft = P.REIMB_ELIGIBLE_DAYS - days; waiting.push(row); push(sku, { date: today, kind: 'pending', qty: open, tl: row.tl, days: days, early: true, daysLeft: row.daysLeft }); }
      });
      var bySku = Object.keys(ev).filter(function (sku) { return flagged[sku]; }).map(function (sku) {
        var t = ev[sku].slice().sort(function (a, b) { return a.date.localeCompare(b.date) || FBZ_ORDER.indexOf(a.kind) - FBZ_ORDER.indexOf(b.kind); });
        var s = model.skus[sku], claim = claims.filter(function (c) { return c.sku === sku; })[0] || null;
        return { sku: sku, s: s, timeline: t, claim: claim, last: t[t.length - 1], lostNet: (lostQ[sku] || 0) - (foundQ[sku] || 0), ruleIds: ['FBZ-01', 'FBZ-02', 'FBZ-03'] };
      });
      bySku.sort(function (a, b) { return ((b.claim ? 1 : 0) - (a.claim ? 1 : 0)) || b.last.date.localeCompare(a.last.date) || a.sku.localeCompare(b.sku); });
      var lostUnits = lostOnly - sum(Object.keys(foundQ), function (k) { return foundQ[k]; });   // FBZ-02: kayıp = Lost − Found (hasar ayrı sayılır)
      return { bySku: bySku, lostUnits: lostUnits, reimbursedTL: sum(raw.fba_reimbursements.rows, function (r) { return r['amount-total']; }),
        pendingTL: sum(claims, function (c) { return c.tl; }), waitingTL: sum(waiting, function (c) { return c.tl; }),
        inRemoval: sum(raw.fba_removals.rows, function (r) { return r['in-process-quantity']; }), claims: claims, waiting: waiting, inboundGaps: inboundGaps,
        ruleIds: ['FBZ-01', 'FBZ-02', 'FBZ-03', 'FBZ-04', 'FBZ-05'] };
    });
  }
  // ------------------------------------------------------------ Listeleme hataları (HAT-01…06) — listing attributes vs product type definition, title/image rules, duplicates
  var HAT_FILTER_ATTRS = ['size', 'color', 'material', 'target_gender'];
  var HAT_PROMO_RE = /(İNDİRİM|INDIRIM|FIRSAT|KAMPANYA|ÜCRETSİZ KARGO|UCRETSIZ KARGO|BEDAVA)/;
  var HAT_SEV = { ERROR: 0, WARNING: 1, INFO: 2 };
  function listingErrorsModule(model) {
    return cache(model, 'listingErrorsModule', function () {
      var P = model.params, M = P.MONTH, defs = model.ptDefs || {}, byBarcode = {}, dupOf = {}, duplicates = [];
      model.list.forEach(function (s) {
        var d = s.listingDetail, id = d && d.attributes.externally_assigned_product_identifier;
        if (id && id.value) (byBarcode[id.value] = byBarcode[id.value] || []).push(s.sku);
      });
      Object.keys(byBarcode).sort().forEach(function (k) {
        if (byBarcode[k].length < 2) return;
        duplicates.push({ skus: byBarcode[k], ean: k, ruleIds: ['HAT-05'] });
        byBarcode[k].forEach(function (sku) { dupOf[sku] = { ean: k, others: byBarcode[k].filter(function (x) { return x !== sku; }) }; });
      });
      var rows = [];
      model.list.forEach(function (s) {
        var d = s.listingDetail;
        if (!d) return;
        var a = d.attributes, gms = s.months[M].units * s.price, issues = [], sev = {};
        d.issues.forEach(function (i) { (i.attributeNames || []).forEach(function (n) { sev[n] = i.severity; }); });
        // HAT-02: listed product type maps to another fee category than the SKU's real one → commission difference on this month's sales
        var listedDef = defs[d.productType], correctDef = defs[s.productType];
        if (listedDef && correctDef && listedDef.feeCategory !== s.feeCategory) {
          var cur = P.REFERRAL_RATE[listedDef.feeCategory], ok = P.REFERRAL_RATE[s.feeCategory], money = gms * (cur - ok);
          issues.push({ kind: 'category', severity: 'ERROR', text: 'Ürün tipi ' + d.productType + ' (' + listedDef.browseNode.name + '); olması gereken ' + s.productType + ' (' + correctDef.browseNode.name + ')',
            fix: 'Ürün tipini ' + s.productType + ' yap (putListingsItem productType=' + s.productType + ')',
            money: 'yanlış kategori: komisyon ' + F.pct(ok, 0) + ' yerine ' + F.pct(cur, 0) + ' → ayda ' + F.tl(money) + ' fazla komisyon', moneyTL: money, ruleIds: ['HAT-02'] });
        }
        // HAT-03: required attributes of the correct product type (the type fix comes first when the type is wrong)
        var req = correctDef ? correctDef.requiredAttributes : [];
        var missing = req.filter(function (k) { return k !== 'main_product_image_locator' && (a[k] === null || a[k] === undefined || a[k] === ''); });
        if (missing.length) {
          var filt = missing.filter(function (k) { return HAT_FILTER_ATTRS.indexOf(k) >= 0; }), vis = filt.length ? gms * P.VISIBILITY_LOSS_SHARE : 0;
          issues.push({ kind: 'attribute', severity: missing.some(function (k) { return sev[k] === 'ERROR'; }) ? 'ERROR' : 'WARNING', text: 'Eksik zorunlu özellik: ' + missing.join(', '),
            fix: missing.join(', ') + ' değerini gir (putListingsItem attributes)', attributes: missing,
            money: vis ? 'filtrede çıkmıyor → ayda ' + F.tl(vis) + ' görünürlük kaybı (varsayım)' : '', moneyTL: vis, ruleIds: ['HAT-03', 'HAT-06'] });
        }
        // HAT-04: main image + title rules
        var imgIssue = d.issues.filter(function (i) { return (i.attributeNames || []).indexOf('main_product_image_locator') >= 0; })[0];
        if (!a.main_product_image_locator || imgIssue) {
          issues.push({ kind: 'image', severity: 'ERROR', text: !a.main_product_image_locator ? 'Ana görsel yok' : imgIssue.message, fix: 'Beyaz zeminli, yazısız ana görsel yükle (main_product_image_locator)',
            money: s.listing.suppressed ? 'listing bastırılmış, stok bekliyor (Listing sayfası)' : '', moneyTL: 0, ruleIds: ['HAT-04'] });
        }
        var t = a.item_name || '', probs = [], letters = t.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, '');
        if (t.length > P.TITLE_MAX_LEN) probs.push(t.length + ' karakter (en fazla ' + P.TITLE_MAX_LEN + ')');
        if (letters.length >= 10 && letters === letters.toLocaleUpperCase('tr')) probs.push('tamamı büyük harf');
        if (HAT_PROMO_RE.test(t.toLocaleUpperCase('tr'))) probs.push('promosyon ifadesi');
        if (probs.length) issues.push({ kind: 'title', severity: 'WARNING', text: 'Başlık: ' + probs.join(', '), fix: 'Başlığı marka + ürün + özellik biçiminde, normal yazımla ve ' + P.TITLE_MAX_LEN + ' karakterin altında yaz',
          money: '', moneyTL: 0, ruleIds: ['HAT-04'] });
        // HAT-05: duplicate listing by barcode
        if (dupOf[s.sku]) issues.push({ kind: 'duplicate', severity: 'ERROR', text: 'Aynı barkod (' + dupOf[s.sku].ean + ') ' + dupOf[s.sku].others.join(', ') + ' ile ortak',
          fix: 'Aynı ürünse ikinci listingi kapat, farklı ürünse doğru barkodu gir', money: 'yorumlar ve sıralama ikiye bölünür', moneyTL: 0, ruleIds: ['HAT-05'] });
        if (!issues.length) return;
        issues.sort(function (x, y) { return HAT_SEV[x.severity] - HAT_SEV[y.severity] || y.moneyTL - x.moneyTL; });
        rows.push({ sku: s.sku, s: s, asin: s.asin, issues: issues, severity: issues[0].severity, moneyTL: sum(issues, function (i) { return i.moneyTL; }), gms: gms, ruleIds: ['HAT-01'] });
      });
      rows.sort(function (x, y) { return y.moneyTL - x.moneyTL || HAT_SEV[x.severity] - HAT_SEV[y.severity] || x.sku.localeCompare(y.sku); });
      var byKind = {};
      rows.forEach(function (r) { r.issues.forEach(function (i) { byKind[i.kind] = (byKind[i.kind] || 0) + 1; }); });
      return { rows: rows, errorCount: rows.length, byKind: byKind, duplicates: duplicates,
        commissionLossTL: sum(rows, function (r) { return sum(r.issues.filter(function (i) { return i.kind === 'category'; }), function (i) { return i.moneyTL; }); }),
        visibilityLossTL: sum(rows, function (r) { return sum(r.issues.filter(function (i) { return i.kind === 'attribute'; }), function (i) { return i.moneyTL; }); }),
        ruleIds: ['HAT-01', 'HAT-02', 'HAT-03', 'HAT-04', 'HAT-05', 'HAT-06'] };
    });
  }
  function listingErrorsCsv(LE) {
    function q(x) { x = String(x === null || x === undefined ? '' : x); return /[",\n;]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }
    var lines = ['sku,asin,kind,severity,issue,fix,money_tl'];
    LE.rows.forEach(function (r) { r.issues.forEach(function (i) { lines.push([r.sku, r.asin, i.kind, i.severity, i.text, i.fix, Math.round(i.moneyTL)].map(q).join(',')); }); });
    return lines.join('\n') + '\n';
  }
  var E = { downtimeLabel: downtimeLabel, unitMargin: unitMargin, breakEvenPrice: breakEvenPrice, simulate: simulate, currentOpts: currentOpts, maxDealPrice: maxDealPrice,
    cWin: cWin, buyBoxAt: buyBoxAt, dealAt: dealAt, adsStats: adsStats, adsRows: adsRows, pnl: pnl, funnel: funnel, leaks: leaks,
    actions: actions, topActions: topActions, healthAlerts: healthAlerts, cover: cover, coverBand: coverBand, replenishQty: replenishQty,
    stockout: stockout, agedUnits: agedUnits, overstockCost: overstockCost, primeMultiplier: primeMultiplier, marginNow: marginNow,
    shortTitle: shortTitle, median: median, sumBy: function (a, f) { return sum(a, typeof f === 'string' ? function (x) { return x[f]; } : f); },
    finWindow: finWindow, settlementRecon: settlementRecon, commissionByCategory: commissionByCategory, marginRows: marginRows, plannedDeal: plannedDeal,
    stockSummary: stockSummary, stockRows: stockRows, replenishRows: replenishRows, replenishCsv: replenishCsv, zeroLossReason: zeroLossReason, inboundRows: inboundRows,
    movements: movements, agingRows: agingRows, velocityRows: velocityRows, strandedRows: strandedRows, nonFbaStock: nonFbaStock,
    adsModule: adsModule, ADS_TEXT: ADS_TEXT, buyBoxModule: buyBoxModule, priceWars: priceWars, pricingHealth: pricingHealth,
    channelModule: channelModule, dealModule: dealModule, listingModule: listingModule, fixListCsv: fixListCsv,
    returnsModule: returnsModule, healthModule: healthModule, targetPrice: targetPrice, targetCost: targetCost, targetStatus: targetStatus, targetRows: targetRows, easyPnl: easyPnl, sbModule: sbModule, actionMetric: actionMetric, actionLog: actionLog, UNF_KEYS: UNF_KEYS, RES_KEYS: RES_KEYS,
    variationModule: variationModule, variationCsv: variationCsv, fbaTraceModule: fbaTraceModule, listingErrorsModule: listingErrorsModule, listingErrorsCsv: listingErrorsCsv };
  if (typeof module === 'object' && module.exports) module.exports = E; else root.ENGINE = E;
})(typeof self !== 'undefined' ? self : this);
