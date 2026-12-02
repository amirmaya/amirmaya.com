/* tr-TR formatting: ₺1.234.567, %12,3, 1 Ara 2026 */
(function (root) {
  var MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var MSHORT = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  function group(intStr) { return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function num(x, dec) {
    if (x === null || x === undefined || isNaN(x)) return '—';
    dec = dec || 0;
    var neg = x < 0;
    var s = Math.abs(x).toFixed(dec);
    var parts = s.split('.');
    var out = group(parts[0]) + (parts[1] ? ',' + parts[1] : '');
    if (/^0(,0+)?$/.test(out)) neg = false;
    return (neg ? '−' : '') + out;
  }
  function tl(x, dec) {
    if (x === null || x === undefined || isNaN(x)) return '—';
    var s = num(Math.abs(x), dec || 0);
    return (x < 0 && s !== '0' ? '−' : '') + '₺' + s;
  }
  function price(x) { // shows kuruş only when present
    if (x === null || x === undefined || isNaN(x)) return '—';
    return tl(x, Math.abs(x - Math.round(x)) > 0.004 ? 2 : 0);
  }
  function tlSigned(x, dec) {
    if (x === null || x === undefined || isNaN(x)) return '—';
    var s = tl(Math.abs(x), dec);
    if (Math.round(Math.abs(x) * Math.pow(10, dec || 0)) === 0) return s;
    return (x > 0 ? '+' : '−') + s;
  }
  function tlShort(x) {
    if (x === null || x === undefined || isNaN(x)) return '—';
    var a = Math.abs(x), sgn = x < 0 ? '−' : '';
    if (a >= 1e6) return sgn + '₺' + num(a / 1e6, 2) + ' Mn';
    if (a >= 1e4) return sgn + '₺' + num(a / 1e3, 0) + ' B';
    return sgn + '₺' + num(a, 0);
  }
  function pct(x, dec) {
    if (x === null || x === undefined || isNaN(x) || !isFinite(x)) return '—';
    return '%' + num(x * 100, dec === undefined ? 1 : dec);
  }
  function pctSigned(x, dec) {
    if (x === null || x === undefined || isNaN(x) || !isFinite(x)) return '—';
    var s = pct(Math.abs(x), dec);
    return (x > 0 ? '+' : x < 0 ? '−' : '') + s;
  }
  function ppSigned(x) { // percentage points
    if (x === null || x === undefined || isNaN(x)) return '—';
    return (x > 0 ? '+' : x < 0 ? '−' : '') + num(Math.abs(x * 100), 1) + ' puan';
  }
  function date(iso) {
    var d = new Date(iso.length === 10 ? iso + 'T00:00:00Z' : iso);
    return d.getUTCDate() + ' ' + MSHORT[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  }
  function dateShort(iso) {
    var d = new Date(iso.length === 10 ? iso + 'T00:00:00Z' : iso);
    return d.getUTCDate() + ' ' + MSHORT[d.getUTCMonth()];
  }
  function monthName(ym) { var p = ym.split('-'); return MONTHS[+p[1] - 1] + ' ' + p[0]; }
  function monthOnly(ym) { return MONTHS[+ym.split('-')[1] - 1]; }
  function parseTrNumber(s) {
    if (typeof s === 'number') return s;
    if (s === null || s === undefined) return NaN;
    s = String(s).trim().replace(/\s|₺/g, '');
    if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.');
    return parseFloat(s);
  }
  var F = { num: num, tl: tl, price: price, tlSigned: tlSigned, tlShort: tlShort, pct: pct, pctSigned: pctSigned, ppSigned: ppSigned,
    date: date, dateShort: dateShort, monthName: monthName, monthOnly: monthOnly, parseTrNumber: parseTrNumber };
  if (typeof module === 'object' && module.exports) module.exports = F; else root.FMT = F;
})(typeof self !== 'undefined' ? self : this);
