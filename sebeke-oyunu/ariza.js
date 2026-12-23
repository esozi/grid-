/* Arıza laboratuvarı. Kısa devreler simetrili bileşenlerle çözülür:
 * dengesiz üç faz = doğru (1) + ters (2) + sıfır (0) bileşen. Her arıza türü bu üç devreyi başka türlü bağlar.
 * Sonra koruma, tekrar kapama ve bağlantı hattıyla besleme taklit edilir: kim, ne kadar süre karanlıkta kaldı? */
const ARZ = {
  U: 34.5, c: 1.1,                                       // kV, IEC 60909 gerilim katsayısı
  R0: .148, X0: 1.2,                                     // VARSAYIM: havai hat, toprak dönüşü ek direnci ve sıfır bileşen reaktansı, ohm/km
  XT: 2.86,                                              // VARSAYIM: 50 MVA, %12 trafo, sıfır bileşen reaktansı, ohm
  C0: { havai: 5e-9, kablo: 250e-9 },                    // VARSAYIM: toprağa kapasite, F/km
  toprakEsik: 40, toprakSure: .5, kesici: .06, tms: .1,  // VARSAYIM: röle ayarları (A, s)
  onarim: { havai: 180, kablo: 480, bara: 240 }, manevra: { elle: 45, uzaktan: 1 },   // VARSAYIM: dakika
};
const ATUR = {
  slg: { ad: 'Faz-toprak (tek faz)', kisa: 'tek faz-toprak', pay: '%65-80', neden: 'Yıldırım, dal, kuş, çatlak izolatör', bag: 'Üç devre seri' },
  ll: { ad: 'Faz-faz', kisa: 'faz-faz', pay: '%5-20', neden: 'Rüzgârda tellerin birbirine çarpması, büyük kuş', bag: 'Doğru ve ters devre paralel' },
  llg: { ad: 'İki faz-toprak', kisa: 'iki faz-toprak', pay: '%5-20', neden: 'Hattın üstüne ağaç, buz yükü', bag: 'Üç devre paralel' },
  lll: { ad: 'Üç faz', kisa: 'üç faz', pay: '%2-5', neden: 'Kepçenin kabloyu koparması, unutulan topraklama teli', bag: 'Yalnız doğru devre' },
  kopuk: { ad: 'Kopuk tel (açık faz)', kisa: 'kopuk tel', pay: 'kaynakta yok', neden: 'Gevşek klemens, tek fazda atan sigorta', bag: 'Seri arıza, kısa devre yok' },
};
const NOTR = {
  izole: { ad: 'İzole', acik: 'nötr toprağa bağlı değil' }, petersen: { ad: 'Petersen bobini', acik: 'bobin kapasitif akımı söndürür' },
  direnc: { ad: 'Direnç, 20 Ω', acik: "Türkiye'de 34,5 kV için yaygın" }, dogrudan: { ad: 'Doğrudan', acik: 'nötr direkt toprakta' },
};
const aB = (ad, x, y, p = 0, g = 0) => ({ ad, x, y, p, q: p / 3, g }), aH = (i, j, acik = false) => ({ i, j, acik, ilt: 'partridge' });
const AHALKA = [aB('TM', 80, 190), aB('A', 300, 80, 3), aB('B', 640, 80, 3), aB('C', 640, 300, 3), aB('D', 300, 300, 3)];
const ASEKIL = {
  radyal: { ad: 'Radyal', b: [aB('TM', 70, 190), aB('A', 250, 190, 3), aB('B', 430, 190, 3), aB('C', 610, 190, 3), aB('D', 790, 190, 3)], h: [aH(0, 1), aH(1, 2), aH(2, 3), aH(3, 4)] },
  acikHalka: { ad: 'Açık halka', b: AHALKA, h: [aH(0, 1), aH(1, 2), aH(2, 3, true), aH(3, 4), aH(4, 0)] },
  halka: { ad: 'Kapalı halka (ring)', b: AHALKA, h: [aH(0, 1), aH(1, 2), aH(2, 3), aH(3, 4), aH(4, 0)] },
  dagitik: { ad: 'Radyal + yerel santral', b: [aB('TM', 70, 190), aB('A', 250, 190, 3), aB('B', 430, 190, 3), aB('C', 610, 190, 3, 5), aB('D', 790, 190, 3)], h: [aH(0, 1), aH(1, 2), aH(2, 3), aH(3, 4)] },
};
const aKm = (N, h) => Math.max(.1, Math.hypot(N.b[h.i].x - N.b[h.j].x, N.b[h.i].y - N.b[h.j].y) * .04);
const ters = z => KAR.bol([1, 0], z);

/** Karmaşık Yx = 1 (bara f): empedans matrisinin f sütunu */
function zSutun(Y, f) {
  const n = Y.length, A = Y.map(s => s.map(x => [...x])), b = Y.map((_, i) => [i === f ? 1 : 0, 0]);
  for (let k = 0; k < n; k++) {
    let p = k; for (let r = k + 1; r < n; r++) if (KAR.boy(A[r][k]) > KAR.boy(A[p][k])) p = r;
    [A[k], A[p]] = [A[p], A[k]]; [b[k], b[p]] = [b[p], b[k]];
    for (let r = k + 1; r < n; r++) { const m = KAR.bol(A[r][k], A[k][k]); if (!m[0] && !m[1]) continue; for (let c = k; c < n; c++) A[r][c] = KAR.cik(A[r][c], KAR.carp(m, A[k][c])); b[r] = KAR.cik(b[r], KAR.carp(m, b[k])); }
  }
  for (let k = n - 1; k >= 0; k--) { for (let c = k + 1; c < n; c++) b[k] = KAR.cik(b[k], KAR.carp(A[k][c], b[c])); b[k] = KAR.bol(b[k], A[k][k]); }
  return b;
}
/** Simetrili bileşenlerden faza: [0, 1, 2] -> [a, b, c] */
const A1 = [-.5, Math.sqrt(3) / 2], A2 = [-.5, -Math.sqrt(3) / 2];
const faza = ([o, d, t]) => [KAR.top(o, KAR.top(d, t)), KAR.top(o, KAR.top(KAR.carp(A2, d), KAR.carp(A1, t))), KAR.top(o, KAR.top(KAR.carp(A1, d), KAR.carp(A2, t)))];

/** N: şebeke, a: { yer: ['hat'|'bara', no], tur, notr, hatTuru, rf, sk }. Hat arızası hattın ortasındadır.
 *  Akım A, gerilim nominal faz gerilimine oran. */
function arizaCoz(N, a) {
  const K = KAR, hatta = a.yer[0] === 'hat', n = N.b.length + (hatta ? 1 : 0), f = hatta ? n - 1 : a.yer[1], sifir = () => Array.from({ length: n }, () => Array.from({ length: n }, () => [0, 0]));
  const Y1 = sifir(), Y0 = sifir(), ekle = (Y, i, j, y) => { Y[i][i] = K.top(Y[i][i], y); if (j !== null) { Y[j][j] = K.top(Y[j][j], y); Y[i][j] = K.cik(Y[i][j], y); Y[j][i] = K.cik(Y[j][i], y); } };
  let km = 0;
  N.h.forEach((h, k) => {
    const L = aKm(N, h), c = ILETKENLER[h.ilt], z1 = [c.r * L, X_KM * L], z0 = [(c.r + ARZ.R0) * L, ARZ.X0 * L];
    if (h.acik) return; km += L;
    const par = hatta && k === a.yer[1] ? [[h.i, f, .5], [f, h.j, .5]] : [[h.i, h.j, 1]];
    for (const [i, j, o] of par) { ekle(Y1, i, j, ters([z1[0] * o, z1[1] * o])); ekle(Y0, i, j, ters([z0[0] * o, z0[1] * o])); }
  });
  const zk = ARZ.c * ARZ.U ** 2 / a.sk; ekle(Y1, 0, null, ters([.0995 * zk, .995 * zk]));
  N.b.forEach((b, i) => { if (i && b.g) ekle(Y1, i, null, ters([0, .2 * ARZ.U ** 2 / (b.g / .9)])); });   // senkron generatör, x'' = 0,2
  const wc = 2 * Math.PI * 50 * ARZ.C0[a.hatTuru] * Math.max(km, 1), icap = 3 * wc * ARZ.U * 1000 / Math.sqrt(3);
  ekle(Y0, 0, null, a.notr === 'izole' ? [0, wc] : a.notr === 'petersen' ? [.05 * wc, 0] : K.top([0, wc], ters([a.notr === 'direnc' ? 60 : 0, ARZ.XT])));   // 3 x 20 ohm
  // enerjisiz kalan baralar matrisi tekil yapmasın
  for (const Y of [Y1, Y0]) for (let i = 0; i < n; i++) if (K.boy(Y[i][i]) < 1e-9) Y[i][i] = [1, 0];
  const s1 = zSutun(Y1, f), s0 = zSutun(Y0, f), Z1 = s1[f], Z0 = s0[f], E = [ARZ.c * ARZ.U * 1000 / Math.sqrt(3), 0], Rf = [a.rf, 0], rf3 = [3 * a.rf, 0];
  let I0 = [0, 0], I1 = [0, 0], I2 = [0, 0]; const eksi = z => [-z[0], -z[1]];
  if (a.tur === 'lll') I1 = K.bol(E, K.top(Z1, Rf));
  if (a.tur === 'll') { I1 = K.bol(E, K.top(K.top(Z1, Z1), Rf)); I2 = eksi(I1); }
  if (a.tur === 'slg') { I1 = K.bol(E, K.top(K.top(K.top(Z1, Z1), Z0), rf3)); I0 = I2 = I1; }
  if (a.tur === 'llg') { const zg = K.top(Z0, rf3), t = K.top(Z1, zg); I1 = K.bol(E, K.top(Z1, K.bol(K.carp(Z1, zg), t))); I2 = eksi(K.bol(K.carp(I1, zg), t)); I0 = eksi(K.bol(K.carp(I1, Z1), t)); }
  const I = faza([I0, I1, I2]), ger = i => faza([eksi(K.carp(s0[i], I0)), K.cik(E, K.carp(s1[i], I1)), eksi(K.carp(s1[i], I2))]).map(v => [v[0] / E[0], v[1] / E[0]]);
  const V = ger(f), toprak = K.boy(I0) * 3;
  return { Z1, Z0, I, V, Iseq: [I0, I1, I2], Imax: Math.max(...I.map(K.boy)), toprak, Ue: toprak * a.rf, icap, km, bara: N.b.map((_, i) => Math.min(...ger(i).map(K.boy))) };
}

/** Koruma ne yapar, kim karanlıkta kalır, ne zaman geri gelir? */
function arizaSonuc(N, a) {
  const c = a.tur === 'kopuk' ? null : arizaCoz(N, a), hatta = a.yer[0] === 'hat', k = a.yer[1], amp = hatta ? ILETKENLER[N.h[k].ilt].a : ILETKENLER.partridge.a;
  const top = a.tur === 'slg' || a.tur === 'llg', halkada = hatta && !N.h[k].acik && enerjiliBaralar(N.b.length, N.h, new Set(N.h.map((h, i) => (h.acik || i === k ? i : -1))))[N.h[k].j] && enerjiliBaralar(N.b.length, N.h, new Set(N.h.map((h, i) => (h.acik || i === k ? i : -1))))[N.h[k].i];
  let sure = Infinity, role = '';
  if (c) {
    const Is = 1.2 * amp;
    if (a.tur !== 'slg') { if (halkada) { sure = .03; role = 'diferansiyel (87)'; } else if (c.Imax > 1.05 * Is) { sure = Math.max(.05, .14 * ARZ.tms / ((c.Imax / Is) ** .02 - 1)); role = 'aşırı akım (51)'; } }
    if (top && c.toprak >= ARZ.toprakEsik && ARZ.toprakSure < sure && a.notr !== 'izole' && a.notr !== 'petersen') { sure = halkada ? .03 : ARZ.toprakSure; role = halkada ? 'diferansiyel (87)' : 'toprak aşırı akım (51N)'; }
  }
  const yuzer = a.tur === 'slg' && (a.notr === 'izole' || a.notr === 'petersen');
  const olay = a.tur === 'kopuk' ? 'kopuk' : yuzer ? 'surer' : sure === Infinity ? 'gormez' : a.gecici && a.hatTuru === 'havai' && hatta ? 'tekrar' : 'acar';
  const n = N.b.length, kes = new Set(N.h.map((h, i) => (h.acik || (hatta ? i === k : h.i === k || h.j === k) ? i : -1)).filter(i => i >= 0));
  const lit = s => { const e = enerjiliBaralar(n, N.h, s); if (!hatta && k === 0) e.fill(false); if (!hatta) e[k] = false; return e; };
  const ilk = lit(kes), son = new Set(kes), kapanan = [];
  for (let degisti = true; degisti;) { degisti = false; N.h.forEach((h, i) => { if (degisti || !h.acik || !son.has(i) || (hatta ? i === k : h.i === k || h.j === k)) return; const e = lit(son); if (e[h.i] !== e[h.j]) { son.delete(i); kapanan.push(i); degisti = true; } }); }
  const sonra = lit(son), yukler = N.b.map((b, i) => ({ p: sonra[i] ? (b.p - b.g) * 1000 : 0, q: sonra[i] ? b.q * 1000 : 0 }));
  const g = k === 0 && !hatta ? null : gucAkisi(N.h.map(h => { const c0 = ILETKENLER[h.ilt], L = aKm(N, h); return { i: h.i, j: h.j, r: c0.r * L, x: X_KM * L, imax: c0.a }; }), yukler, son, { vbaz: ARZ.U });
  const kesilir = olay === 'acar' || olay === 'kopuk', t1 = ARZ.manevra[a.otomasyon], t2 = ARZ.onarim[hatta ? a.hatTuru : 'bara'];
  const mw = e => N.b.reduce((t, b, i) => t + (i && !e[i] ? b.p : 0), 0), m1 = kesilir ? mw(ilk) : 0, m2 = kesilir ? mw(sonra) : 0;
  const mwh = kapanan.length ? (m1 * t1 + m2 * (t2 - t1)) / 60 : m1 * t2 / 60;
  return { c, olay, sure: sure + ARZ.kesici, role, halkada, ilk, sonra, kapanan, m1, m2, mwh, t1, t2, enUzun: m2 ? t2 : m1 ? t1 : 0, guc: g, adlar: e => N.b.filter((_, i) => i && !e[i]).map(b => b.ad) };
}
/** Nötr teli kopunca yıldız noktası kayar: V_N = toplam(E.G) / toplam(G). kw: üç fazdaki ev yükü */
function notrKopuk(kw) {
  const E = [0, -120, 120].map(d => [230 * Math.cos(d * Math.PI / 180), 230 * Math.sin(d * Math.PI / 180)]), G = kw.reduce((a, b) => a + b, 0), N = [0, 1].map(x => E.reduce((t, e, i) => t + e[x] * kw[i], 0) / G);
  return E.map(e => KAR.boy(KAR.cik(e, N)));
}
if (typeof module !== 'undefined') module.exports = { arizaCoz, arizaSonuc, notrKopuk, ASEKIL, ARZ };

if (typeof document !== 'undefined') {
const F = { sekil: 'radyal', yer: ['hat', 1], tur: 'slg', notr: 'direnc', hatTuru: 'havai', rf: 5, sk: 500, gecici: false, otomasyon: 'elle', defter: [], kw: [.2, 2, 3], ...oku('atolye-ariza', {}) };
const HAZIR = [
  ['Radyal hatta ağaç devrildi', { sekil: 'radyal', yer: ['hat', 1], tur: 'llg', rf: 5 }], ['Aynı ağaç, halka şebekede', { sekil: 'halka', yer: ['hat', 1], tur: 'llg', rf: 5 }],
  ['Kuş kondu, uçtu', { yer: ['hat', 0], tur: 'slg', gecici: true }], ['Rüzgârda teller çarpıştı', { yer: ['hat', 2], tur: 'll', gecici: true }],
  ['Kepçe kabloyu kopardı', { sekil: 'acikHalka', yer: ['hat', 0], tur: 'lll', hatTuru: 'kablo' }], ['İzole nötrde bir tel toprağa değdi', { tur: 'slg', notr: 'izole' }],
  ['Tel kuru toprağa düştü', { tur: 'slg', rf: 600 }], ['Tel koptu, havada kaldı', { tur: 'kopuk' }], ['Barada üç faz arıza', { yer: ['bara', 1], tur: 'lll' }], ['Santralin olduğu hatta arıza', { sekil: 'dagitik', yer: ['hat', 1], tur: 'lll' }],
];
const VARSAYILAN = { sekil: 'radyal', yer: ['hat', 1], tur: 'slg', notr: 'direnc', hatTuru: 'havai', rf: 5, sk: 500, gecici: false, otomasyon: 'elle' };
const kopuk = () => F.tur === 'kopuk', dk = x => (x >= 120 ? sayi(x / 60, x % 60 ? 1 : 0) + ' saat' : sayi(x) + ' dk'), evler = mw => sayi(mw * 1000), B2 = K => KAR.boy(K);
function sebeke(ad) {
  if (ad !== 'benim') return ASEKIL[ad];
  const T = oku('atolye-tezgah', null); return T?.h?.length ? { ad: 'Benim çizimim', b: T.b, h: T.h } : null;
}
/** Aynı arızayı başka bir şebekede dene: aynı sıradaki hat, o hat açıksa ya da yoksa ikinci hat */
const yerTasi = (N, yer) => (yer[0] === 'bara' ? ['bara', Math.min(yer[1], N.b.length - 1)] : ['hat', N.h[yer[1]] && !N.h[yer[1]].acik ? yer[1] : 1]);
const yerAdi = (N, y) => (y[0] === 'hat' ? `${N.b[N.h[y[1]].i].ad} - ${N.b[N.h[y[1]].j].ad} hattı` : `${N.b[y[1]].ad} barası`);
const ayar = () => ({ ...F, rf: F.tur === 'slg' || F.tur === 'llg' ? F.rf : 0, gecici: F.gecici && F.hatTuru === 'havai' && F.yer[0] === 'hat' && !kopuk() });

/* ---------- bilgi notu ve sebep sonuç ---------- */
function notYaz(N, a, r) {
  const T = ATUR[a.tur], yer = yerAdi(N, a.yer), kar = r.adlar(r.ilk), hatta = a.yer[0] === 'hat', gen = N.b.some((b, i) => i && b.g), kesik = r.m1 > 0, c = r.c, saglam = c ? Math.max(...c.V.map(B2)) : 0;
  const halkali = r.halkada, tie = r.kapanan.length, n = { baslik: `${F.sekil === 'benim' ? 'Kendi çiziminde' : F.sekil === 'dagitik' ? 'Yerel santralli radyal şebekede' : N.ad + ' şebekede'}, ${yer} üzerinde ${T.kisa} arızası` };
  const akim = c ? (a.tur === 'slg' ? c.toprak : c.Imax) : 0;
  n.ne = a.tur === 'kopuk' ? 'Bir faz iletkeni koptu ama toprağa değmedi. Akım artmadığı için aşırı akım rölesi bir şey görmez. Arkadaki evler dengesiz gerilim alır, üç fazlı motorlar tek faza kalıp ısınır.'
    : r.olay === 'surer' ? `Yalnız ${sayi(akim, 1)} A aktı. Nötr toprağa ${a.notr === 'izole' ? 'bağlı olmadığı' : 'bobinle bağlı olduğu'} için arıza akımının dönecek düşük empedanslı bir yolu yok. Hat açılmadı, kimse kesilmedi. Ama sağlam fazların toprağa gerilimi ${sayi(saglam, 2)} katına çıktı.`
    : r.olay === 'gormez' ? `Arıza akımı yalnız ${sayi(akim, 1)} A. Rölenin ayarının altında kaldı, hat açılmadı. Yerdeki tel hâlâ gerilim altında: en tehlikeli durum bu.`
    : r.olay === 'tekrar' ? `Arıza noktasından ${sayi(akim)} A geçti, ${r.role} rölesi hattı ${sayi(r.sure, 2)} saniyede açtı. Yarım saniye sonra kesici yeniden kapandı. Neden ortadan kalktığı için hat ayakta kaldı.`
    : `Arıza noktasından ${sayi(akim)} A geçti. ${r.role[0].toLocaleUpperCase('tr') + r.role.slice(1)} rölesi arızayı ${sayi(r.sure, 2)} saniyede ayırdı.`;
  const sebepler = !hatta ? 'İzolatör delinmesi, unutulan topraklama teli, bara üstüne düşen iletken ya da hayvan' : a.hatTuru === 'kablo' && a.tur !== 'kopuk' ? 'Kepçe darbesi, nemlenen ek yeri, yaşlanan yalıtım' : a.tur === 'slg' && a.rf >= 200 ? 'Kopan tel kuru toprağa, kuma ya da asfalta düştü' : a.tur === 'lll' ? 'Ağır fırtına, devrilen direk, unutulan topraklama teli' : T.neden;
  n.neden = `${sebepler}. ` + (a.gecici ? 'Neden geçicidir: ark sönünce hat yeniden sağlamdır.' : a.hatTuru === 'kablo' && hatta ? 'Yer altı kablosunda yalıtım kendini onarmaz, arıza kalıcıdır.' : 'Neden kalıcıdır: ekip gidip onarmadan hat kapanmaz.');
  n.sonuc = r.olay === 'surer' ? 'Kesinti yok. İkinci fazda da yalıtım delinirse iş iki faz-toprak arızasına döner.' : r.olay === 'gormez' ? 'Kesinti yok, can güvenliği yok. İhbar gelince hat elle açılır.' : r.olay === 'tekrar' ? 'Işıklar bir an söndü. Sayaçta kayda değer enerji kaybı yok.' :
    !kesik ? `${kar.length ? kar.join(', ') + ' enerjisiz ama yükü yok.' : 'Kimse elektriksiz kalmadı: güç diğer koldan geldi.'}` : `${a.tur === 'kopuk' ? 'Hat onarım için açılınca ' : ''}${kar.join(', ')} karanlıkta kaldı: ${sayi(r.m1, 1)} MW, yaklaşık ${evler(r.m1)} ev. ${tie ? `${dk(r.t1)} sonra bağlantı hattı kapatıldı` + (r.m2 ? `, ${r.adlar(r.sonra).join(', ')} onarım bitene kadar bekledi (${dk(r.t2)}).` : ', herkes geri geldi. Onarım arkada sürdü.') : `Onarım bitene kadar, ${dk(r.t2)} beklediler.`} Verilemeyen enerji ${sayi(r.mwh, 1)} MWh.`;
  n.cozum = r.olay === 'surer' ? ['Açık üçgen gerilim trafosu nötr kaymasını görür ve alarm verir.', 'Yönlü toprak rölesiyle hangi hatta olduğu bulunur.', 'O hattın yükü başka yoldan beslenir, hat planlı açılıp onarılır.'] :
    r.olay === 'gormez' ? ['İhbar gelir gelmez hattı uzaktan aç, çevreyi boşalt.', 'Hassas toprak rölesi (SEF) ya da harmonik izleyen yüksek empedans koruması ekle.', 'Teli onar, izolatörleri ve klemensleri kontrol et.'] :
    r.olay === 'kopuk' ? ['Ters bileşen koruması (I₂/I₁ oranı) kopuk fazı akım artmadan fark eder.', 'Hattı aç, üç fazlı motorları koru.', 'Kopan teli ya da atan sigortayı değiştir.'] :
    r.olay === 'tekrar' ? ['Otomatik tekrar kapama kesiciyi yarım saniye sonra kapattı, işlem bitti.', 'Olay sık yineleniyorsa ağaçları buda, kuş koruyucu tak, izolatörü yenile.'] :
    [hatta ? `${yer}: iki ucundaki ayırıcıları aç, arızayı izole et.` : `${yer}: bağlı bütün hatları aç, barayı izole et.`, tie ? `${r.kapanan.map(k => `${N.b[N.h[k].i].ad} - ${N.b[N.h[k].j].ad}`).join(', ')} bağlantı hattını kapat, sağlam baraları oradan besle.` : halkali || !kesik ? 'Yük kalan koldan sürer. Kalan hattın dolduğuna ve gerilime bak.' : 'Başka besleme yolu yok: mobil jeneratör ya da onarım.', 'Topraklayıp güvene al, onar, yalıtımı ölç.', 'Önce arızalı hattı, sonra eski düzeni geri getir.'];
  const uyari = !kesik && !tie && !halkali ? '' : r.guc && (!r.guc.yakinsadi || r.guc.vmin < .9 || r.guc.yuklenme > 100) ? ` Dikkat: bu durumda ${!r.guc.yakinsadi ? 'gerilim çöküyor, kalan yol yükü taşıyamıyor' : `en düşük gerilim ${sayi(r.guc.vmin, 3)} pu, en dolu hat %${sayi(r.guc.yuklenme)}`}.` : r.guc?.yakinsadi && (halkali || tie) ? ` Kalan yol yükü taşıyor: en düşük gerilim ${sayi(r.guc.vmin, 3)} pu, en dolu hat %${sayi(r.guc.yuklenme)}.` : '';
  n.sonuc += uyari;
  n.eger = eger(N, a, r); n.sebep = sebepSonuc(N, a, r, { yer, kar, halkali, tie, gen, saglam, kesik });
  return n;
}
/** "Başka türlü kursaydın ne olurdu?" cümlesi, aynı arızayı gerçekten yeniden çözerek yazılır */
function eger(N, a, r) {
  const dene = (ek, ad) => { const M = ek.sekil ? ASEKIL[ek.sekil] : N; return { ad, r: arizaSonuc(M, { ...a, ...ek, yer: yerTasi(M, a.yer) }) }; }, L = [];
  if (r.olay === 'surer') { const d = dene({ notr: 'direnc' }).r; L.push(`Nötrü 20 Ω dirençle topraklasaydın ${sayi(d.c.toprak)} A akardı${d.olay === 'acar' ? `, röle hattı hemen açardı ve ${d.m1 ? evler(d.m1) + ' ev karanlıkta kalırdı' : 'yine kimse kesilmezdi'}` : ''}. Buna karşılık sağlam fazlardaki gerilim ${sayi(Math.max(...d.c.V.map(B2)), 2)} katta kalırdı.`); return L; }
  if (r.olay === 'gormez') { L.push(`Tel ıslak toprağa ya da topraklı direğe değseydi (5 Ω) ${sayi(dene({ rf: 5 }).r.c.toprak)} A akardı ve röle açardı. Yani arızayı tehlikeli yapan şey akımın büyüklüğü değil, küçüklüğü.`); return L; }
  if (a.yer[0] === 'bara') { L.push('Halka da olsa bu baradakiler karanlıkta kalırdı: arıza hatta değil, barada. Halka yalnız arkadaki baraları kurtarır.'); }
  if (r.m1 && F.sekil === 'benim') {                    // kendi çiziminde: en son karanlık baraya yedek hat ekleyip yeniden çöz
    const son = r.ilk.reduce((e, x, i) => (x || (a.yer[0] === 'bara' && i === a.yer[1]) ? e : i), 0);
    if (son && !r.kapanan.length) { const d = arizaSonuc({ ...N, h: [...N.h, { i: 0, j: son, acik: true, ilt: 'partridge' }] }, a); L.push(`${N.b[0].ad} ile ${N.b[son].ad} arasında normalde açık bir yedek hattın olsaydı en uzun kesinti ${dk(r.enUzun)} yerine ${dk(d.enUzun)}, verilemeyen enerji ${sayi(r.mwh, 1)} yerine ${sayi(d.mwh, 1)} MWh olurdu.`); }
  } else if (r.m1 && F.sekil !== 'halka') { const h = dene({ sekil: 'halka' }).r, o = dene({ sekil: 'acikHalka' }).r; if (F.sekil !== 'acikHalka') L.push(`${a.yer[0] === 'bara' ? 'Arkadaki baraların kararmasının' : 'Bunun böyle olmasının'} nedeni tek besleme yolu (radyal şebeke). Açık halka kursaydın ${o.m1 ? evler(o.m1) : 0} ev en çok ${dk(o.enUzun)} beklerdi, verilemeyen enerji ${sayi(r.mwh, 1)} yerine ${sayi(o.mwh, 1)} MWh olurdu.`); L.push(h.m1 ? `Kapalı halkada (ring) ${evler(h.m1)} ev kesilirdi.` : 'Kapalı halka (ring) kursaydın hiç kesinti olmazdı: iki uçtaki kesiciler yalnız arızalı hattı ayırırdı.'); }
  if (F.sekil === 'halka' && a.yer[0] === 'hat' && r.halkada) { const d = dene({ sekil: 'radyal' }).r; L.push(`Radyal kursaydın aynı arıza ${evler(d.m1)} evi ${d.enUzun ? dk(d.enUzun) : '0 dk'} karanlıkta bırakırdı. Bu şebekede kurtaran, ikinci yol.`); }
  if (r.kapanan.length && a.otomasyon === 'elle') { const d = dene({ otomasyon: 'uzaktan' }).r; L.push(`Bağlantı hattı uzaktan kumandalı olsaydı kesinti ${dk(r.t1)} yerine ${dk(d.t1)} sürerdi.`); }
  if (a.hatTuru === 'kablo' && a.yer[0] === 'hat' && r.m2) L.push(`Havai hat olsaydı onarım ${dk(ARZ.onarim.kablo)} yerine ${dk(ARZ.onarim.havai)} sürerdi. Kablo ise rüzgârdan, daldan ve kuştan etkilenmez.`);
  if (r.olay === 'tekrar') { const d = dene({ gecici: false }).r; L.push(`Tekrar kapama olmasaydı ekip gelene kadar ${d.m1 ? evler(d.m1) + ' ev' : 'hat'} boşuna devre dışı kalırdı.`); }
  return L;
}
function sebepSonuc(N, a, r, x) {
  const S = [], c = r.c, hatta = a.yer[0] === 'hat', amp = hatta ? ILETKENLER[N.h[a.yer[1]].ilt] : null;
  if (r.m1) S.push([r.kapanan.length ? 'Halka var ama bir hattı açık işletiliyor' : hatta ? 'Tek besleme yolu (radyal kol)' : 'Arıza barada, hattın kendisinde değil', `${x.kar.join(', ')} karanlıkta, en çok ${dk(r.enUzun)}`, r.kapanan.length ? 'Arızayı ayır, bağlantı hattını kapat' : 'Arızayı ayır, onar', r.kapanan.length ? 'Uzaktan kumandalı ayırıcı; kapalı halka ve diferansiyel koruma' : hatta ? 'Açık halka, kapalı halka ya da çift devre hat' : 'Çift bara, bara bölücü kesici']);
  else if (x.halkali) S.push(['İki yönden besleme (kapalı halka)', 'Kimse kesilmedi, ama arızayı iki taraf birden besledi', 'İki uçta diferansiyel ya da yönlü röle', 'Açık halka: daha ucuz koruma, kısa kesinti']);
  if (a.tur === 'slg' && a.notr === 'izole') S.push(['Nötr toprağa bağlı değil', `Akım küçük (${sayi(c.toprak, 1)} A), sağlam fazlar ${sayi(x.saglam, 2)} kat gerilimde`, 'Arızalı hattı bul, planlı aç', 'Petersen bobini ya da 20 Ω direnç']);
  if (a.tur === 'slg' && a.notr === 'petersen') S.push(['Bobin, hattın kapasitif akımını dengeliyor', `${sayi(c.icap, 1)} A yerine ${sayi(c.toprak, 1)} A aktı, ark kendi söner`, 'Hassas yönlü röleyle hattı bul', 'Şebeke büyüdükçe kendini ayarlayan bobin']);
  if ((a.tur === 'slg' || a.tur === 'llg') && a.notr === 'direnc') S.push(['Nötr 20 Ω dirençle topraklı', r.olay === 'gormez' ? `Toprak akımı ${sayi(c.toprak)} A, röle ayarının altında` : `Toprak akımı ${sayi(c.toprak)} A ile sınırlı, röle görebiliyor`, r.olay === 'gormez' ? 'Ayarı düşük hassas toprak rölesi' : 'Toprak aşırı akım rölesi hattı açar', 'Petersen: kesinti azalır, koruma zorlaşır']);
  if ((a.tur === 'slg' || a.tur === 'llg') && a.notr === 'dogrudan') S.push(['Nötr doğrudan toprakta', `Toprak akımı büyük: ${sayi(c.toprak)} A. Sağlam faz gerilimi en çok ${sayi(x.saglam, 2)} kat`, r.olay === 'gormez' ? 'Ayarı düşük hassas toprak rölesi' : 'Hızlı açma şart', 'Direnç: akım ve toprak gerilimi düşer, yalıtım zorlanır']);
  if (a.tur === 'slg' || a.tur === 'llg') S.push([`Arıza yerinde toprağa geçiş direnci ${sayi(a.rf)} Ω`, `Orada toprak gerilimi ${c.Ue >= 1000 ? sayi(c.Ue / 1000, 1) + ' kV' : sayi(c.Ue) + ' V'}${c.Ue > 75 ? ': adım ve dokunma tehlikesi' : ', 75 V sınırının altında'}`, 'Yaklaşma, hattı açtır; direk topraklamasını iyileştir', 'Topraklama ağı, koruma iletkeni, akımı sınırlayan nötr']);
  if (a.tur === 'll') S.push(['İki faz birbirine değdi, toprak devrede değil', `Akım ${sayi(c.Imax)} A. Toprak rölesi görmez, faz rölesi açar`, 'Faz aşırı akım rölesi', 'Ara tutucu, daha geniş travers, kaplı iletken']);
  if (a.tur === 'lll') S.push(['Üç faz birden kısa devre', `En ağır durum: ${sayi(c.Imax)} A, arıza yerinde gerilim sıfır`, 'Kesiciyi ve barayı bu akıma göre seç', 'Akım sınırlayıcı reaktör, daha yüksek empedanslı trafo']);
  if (a.tur === 'kopuk') S.push(['Bir fazın yolu açık', 'Arkadaki evlerde iki faz yarı gerilimde (yaklaşık 115 V), biri 230 V', 'Hattı aç, teli onar', 'Ters bileşen rölesi, üç fazı birlikte açan sigorta']);
  if (a.gecici) S.push(['Neden geçici', 'Yarım saniyelik göz kırpma', 'Otomatik tekrar kapama', 'Ağaç budama, kuş koruyucu, parafudr']); else if (a.hatTuru === 'kablo' && hatta) S.push(['Yer altı kablosu', `Tekrar kapama yapılmaz, onarım ${dk(ARZ.onarim.kablo)}`, 'Arıza yerini ölçerek bul, ek yap', 'Yedek kablo ya da halka']);
  if (r.role.startsWith('aşırı')) S.push(['Röle ters zamanlı', `Akım büyüdükçe hızlanır, burada ${sayi(r.sure, 2)} s`, 'Rölelerin arasında 0,3 s kademe bırak', 'Mesafe ya da diferansiyel koruma']);
  if (amp && c && Number.isFinite(r.sure) && c.Imax > 94 * amp.mm2 / Math.sqrt(r.sure)) S.push([`${amp.ad} bu akım için ince`, 'İletken tavlanır, uzar ya da kopar', 'Daha hızlı açma', 'Daha kalın iletken']);
  if (x.gen) S.push(['Hatta yerel santral var', 'Hat açılınca santral arızayı ve karanlık bölgeyi beslemeye devam edebilir', 'Ada koruması santrali ayırır', 'İzinli ada işletmesi: yük ve üretim dengelenirse bölge ayakta kalır']);
  return S;
}
const notMetni = n => `${n.baslik}\n\nNe oldu? ${n.ne}\nNeden? ${n.neden}\nSonuç: ${n.sonuc}\nÇözüm:\n${n.cozum.map((x, i) => `${i + 1}. ${x}`).join('\n')}\n${n.eger.length ? 'Başka türlü kursaydın: ' + n.eger.join(' ') + '\n' : ''}\nSebep | Sonuç | Çözüm | Alternatif\n${n.sebep.map(s => s.join(' | ')).join('\n')}`;

/* ---------- çizim ---------- */
function arCiz(N, a, r) {
  const v = id('arSvg'); v.replaceChildren(); v.setAttribute('viewBox', `0 0 925 ${F.sekil === 'benim' ? 480 : 390}`);
  const acti = r && (r.olay === 'acar' || r.olay === 'kopuk');
  N.h.forEach((h, k) => {
    const p = N.b[h.i], q = N.b[h.j], sec = F.yer[0] === 'hat' && F.yer[1] === k, olu = h.acik || (acti && (sec || !r.ilk[h.i] || !r.ilk[h.j])), kap = acti && r.kapanan.includes(k);
    const g = el('g', h.acik ? {} : { class: 'hit', tabindex: 0, role: 'button', 'aria-label': `${p.ad} - ${q.ad} hattında arıza` }, v);
    el('line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, stroke: kap ? '#1D5FD1' : sec ? '#D1432E' : olu ? '#9AA8B4' : '#2E8B57', 'stroke-width': h.acik && !kap ? 3 : 7, 'stroke-dasharray': h.acik ? '5 9' : 'none', 'stroke-linecap': 'round' }, g);
    el('line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, class: 'hh' }, g);
    const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
    if (h.acik) el('text', { x: mx + 12, y: my - 6, style: 'font-size:13px' }, g, kap ? 'sonra kapanan hat' : 'açık hat');
    if (sec) simsek(g, mx, my);
    if (!h.acik) { const f = () => { F.yer = ['hat', k]; SAYFA.ariza(); }; g.addEventListener('click', f); g.addEventListener('keydown', e => { if (e.key === 'Enter') f(); }); }
  });
  N.b.forEach((b, i) => {
    const sec = F.yer[0] === 'bara' && F.yer[1] === i, kar = acti && !r.ilk[i], geri = kar && r.sonra[i], g = el('g', { class: 'hit', tabindex: 0, role: 'button', 'aria-label': `${b.ad} barasında arıza` }, v);
    el('rect', { x: b.x - 7, y: b.y - 26, width: 14, height: 52, rx: 3, fill: sec ? '#D1432E' : kar ? '#7A8996' : '#14212B', class: 'bara', style: `fill:${sec ? '#D1432E' : kar ? '#9AA8B4' : '#14212B'}` }, g);
    el('text', { x: i ? b.x + 14 : b.x - 40, y: i ? b.y + 24 : b.y - 52, style: 'font-weight:700' }, g, b.ad);
    if (i && b.p) el('text', { x: b.x + 14, y: b.y + 41, style: 'font-size:13px;fill:#4C5C69' }, g, `${sayi(b.p, 1)} MW yük`);
    if (i && b.g) { el('circle', { cx: b.x, cy: b.y - 46, r: 15, fill: '#fff', stroke: '#2E8B57', 'stroke-width': 3 }, g); el('text', { x: b.x, y: b.y - 41, 'text-anchor': 'middle', style: 'font-weight:700' }, g, 'G'); }
    if (kar || (r?.c && r.enerji !== false)) el('text', { x: i ? b.x + 14 : b.x - 40, y: i ? b.y + 58 : b.y - 34, style: `font-size:13px;font-weight:600;fill:${kar ? '#B02F1C' : '#4C5C69'}` }, g, kar ? (geri ? `karanlık, ${dk(r.t1)}` : `karanlık, ${dk(r.t2)}`) : `o an gerilim %${sayi(100 * Math.min(1, r.c.bara[i]))}`);
    if (sec) simsek(g, b.x, b.y);
    el('rect', { x: b.x - 20, y: b.y - 32, width: 80, height: 92, fill: 'transparent' }, g);
    const f = () => { F.yer = ['bara', i]; SAYFA.ariza(); }; g.addEventListener('click', f); g.addEventListener('keydown', e => { if (e.key === 'Enter') f(); });
  });
}
const simsek = (g, x, y) => { el('circle', { cx: x, cy: y, r: 20, fill: '#fff', stroke: '#D1432E', 'stroke-width': 3 }, g); el('path', { d: `M${x + 3} ${y - 14} L${x - 8} ${y + 3} H${x - 1} L${x - 4} ${y + 14} L${x + 8} ${y - 4} H${x + 1}Z`, fill: '#D1432E' }, g); };
/** Fazörler: soluk kesikli olan arızadan önce, dolu olan arıza anında, toprağa göre */
function arFazor(r) {
  const v = id('arFaz'), O = [190, 170], ol = 85; v.replaceChildren(); if (!r?.c) { el('text', { x: 20, y: 40 }, v, 'Kopuk telde kısa devre fazörü yok.'); return; }
  el('circle', { cx: O[0], cy: O[1], r: ol, fill: 'none', stroke: '#C5CED6', 'stroke-dasharray': '5 5' }, v);
  const R = ['#7A4A22', '#14212B', '#8494A3'], ok = (z, renk, ad) => { const x = O[0] + z[0] * ol, y = O[1] - z[1] * ol, u = Math.atan2(y - O[1], x - O[0]), b = KAR.boy(z); if (b < .04) { el('circle', { cx: O[0], cy: O[1], r: 5, fill: renk }, v); return; } el('line', { x1: O[0], y1: O[1], x2: x, y2: y, stroke: renk, 'stroke-width': 4 }, v); el('path', { d: `M${x} ${y} L${x - 12 * Math.cos(u - .4)} ${y - 12 * Math.sin(u - .4)} L${x - 12 * Math.cos(u + .4)} ${y - 12 * Math.sin(u + .4)}Z`, fill: renk }, v); el('text', { x: x + 22 * Math.cos(u), y: y + 20 * Math.sin(u) + 5, 'text-anchor': 'middle', style: 'font-weight:600' }, v, ad); };
  [0, -120, 120].forEach(d => el('line', { x1: O[0], y1: O[1], x2: O[0] + ol * Math.cos(d * Math.PI / 180), y2: O[1] - ol * Math.sin(d * Math.PI / 180), stroke: '#C5CED6', 'stroke-width': 2, 'stroke-dasharray': '5 5' }, v));
  r.c.V.forEach((z, i) => ok(z, R[i], 'L' + (i + 1)));
}
function elle(a, c) {
  if (!c) return '<b>Elle hesap</b><p>Kopan L1 fazının ucu üçgen sargı üzerinden diğer iki fazın ortasına düşer: V = (V₂ + V₃) / 2 = −0,5·V₁.</p><p>Alçak gerilimde fazlar yüksek taraftaki faz arası gerilimleri izler (Dyn trafo): birinde 230 V, ikisinde 230 × 0,5 = <b>115 V</b>.</p>';
  const z = Z => `${sayi(Z[0], 1)} ${Z[1] < 0 ? '−' : '+'} j${sayi(Math.abs(Z[1]), 1)} Ω`, E = ARZ.c * ARZ.U / Math.sqrt(3), [i0, i1] = c.Iseq.map(KAR.boy), f = { lll: ['I = E / Z₁', c.Imax], ll: ['I = √3·E / (Z₁ + Z₂)', c.Imax], slg: ['I = 3·E / (Z₁ + Z₂ + Z₀ + 3·R)', 3 * i1], llg: ['I₁ = E / (Z₁ + Z₂ ∥ (Z₀ + 3·R)), I₀ toprağa üç kat akar', 3 * i0] }[a.tur];
  return `<b>Elle hesap</b><p>E = 1,1 × 34,5 / √3 = ${sayi(E, 1)} kV</p><p>Z₁ = Z₂ = ${z(c.Z1)}<br>Z₀ = ${z(c.Z0)}${a.rf ? `<br>R = ${sayi(a.rf)} Ω` : ''}</p><p>${f[0]}</p><p>${a.tur === 'llg' ? 'Toprağa akan' : 'Sonuç'}: <b>${sayi(f[1], f[1] < 100 ? 1 : 0)} A</b></p><p class="not" style="margin:0">Z₀ büyükse bak: nötr direnci oraya üç katıyla girer. İzole nötrde Z₀ çok büyük ve kapasitiftir.</p>`;
}

SAYFA.ariza = () => {
  if (F.sekil === 'benim' && !sebeke('benim')) F.sekil = 'radyal';
  const N = sebeke(F.sekil); if (F.yer[0] === 'hat' ? !N.h[F.yer[1]] || N.h[F.yer[1]].acik : !N.b[F.yer[1]]) F.yer = yerTasi(N, F.yer); if (F.yer[0] === 'hat' && N.h[F.yer[1]]?.acik !== false && N.h[F.yer[1]]?.acik) F.yer = ['bara', 0];
  if (F.yer[0] === 'hat' && !N.h[F.yer[1]]) F.yer = ['bara', 0];
  const a = ayar(), canli = enerjiliBaralar(N.b.length, N.h, new Set(N.h.map((h, i) => (h.acik ? i : -1)))), olu = !canli[F.yer[0] === 'hat' ? N.h[F.yer[1]].i : F.yer[1]];
  for (const [d, val] of [['sekil', F.sekil], ['tur', F.tur], ['notr', F.notr], ['hattur', F.hatTuru], ['gecici', String(+F.gecici)], ['oto', F.otomasyon]]) document.querySelectorAll(`#ariza [data-${d}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[d] === val));
  id('arRf').value = F.rf; id('arRfD').textContent = sayi(F.rf) + ' Ω'; id('arRf').disabled = !(F.tur === 'slg' || F.tur === 'llg'); id('arSk').value = F.sk;
  document.querySelectorAll('#ariza [data-gecici="1"]').forEach(b => { b.disabled = F.hatTuru === 'kablo' || F.yer[0] === 'bara' || kopuk(); });
  document.querySelector('#ariza [data-sekil="benim"]').disabled = !sebeke('benim');
  if (olu) { arCiz(N, a, null); id('arGosterge').innerHTML = ''; id('arNot').innerHTML = '<h3>Bu nokta zaten enerjisiz</h3><p>Enerjili bir hatta ya da baraya dokun.</p>'; id('arSebep').tBodies[0].innerHTML = id('arEger').tBodies[0].innerHTML = id('arNotr').tBodies[0].innerHTML = id('arElle').innerHTML = ''; id('arFaz').replaceChildren(); return; }
  const r = arizaSonuc(N, a), c = r.c, n = notYaz(N, a, r); D_son = n; arCiz(N, a, r); arFazor(r); id('arElle').innerHTML = elle(a, c);
  const k = (ad, d, alt, s = '') => `<div class="${s}"><span>${ad}</span><b>${d}</b><small>${alt}</small></div>`, akim = c ? (a.tur === 'slg' ? c.toprak : c.Imax) : 0, sg = c ? Math.max(...c.V.map(KAR.boy)) : 0;
  id('arGosterge').innerHTML = k('Arıza akımı', c ? (akim < 100 ? sayi(akim, 1) + ' A' : sayi(akim / 1000, 2) + ' kA') : 'artmaz', ATUR[a.tur].kisa) + k('En yüksek faz gerilimi', c ? sayi(sg, 2) + ' kat' : '1 kat', 'toprağa göre', sg > 1.5 ? 'kotu' : sg > 1.2 ? 'dikkat' : '') + k('Arıza yerinde toprak gerilimi', c && c.toprak > 1 && a.rf ? (c.Ue >= 1000 ? sayi(c.Ue / 1000, 1) + ' kV' : sayi(c.Ue) + ' V') : '-', 'uzun sürerse sınır 75 V', c && c.Ue > 75 ? 'kotu' : '') +
    k('Koruma', { acar: sayi(r.sure, 2) + ' s', tekrar: sayi(r.sure, 2) + ' s', surer: 'alarm', gormez: 'görmüyor', kopuk: 'görmüyor' }[r.olay], r.role || (r.olay === 'surer' ? 'hat açılmaz' : r.olay === 'kopuk' ? 'akım artmıyor' : 'akım çok küçük'), r.olay === 'gormez' || r.olay === 'kopuk' ? 'kotu' : '') + k('Karanlıkta kalan', evler(r.m1) + ' ev', r.m1 ? `en çok ${dk(r.enUzun)}` : r.olay === 'tekrar' ? 'yarım saniyelik göz kırpma' : 'kesinti yok', r.m1 ? 'kotu' : '') + k('Verilemeyen enerji', sayi(r.mwh, 1) + ' MWh', 'onarım bitene kadar', r.mwh ? 'dikkat' : '');
  id('arNot').innerHTML = `<h3>${kacir(n.baslik)}</h3><dl><dt>Ne oldu?</dt><dd>${kacir(n.ne)}</dd><dt>Neden?</dt><dd>${n.neden}</dd><dt>Sonuç</dt><dd>${kacir(n.sonuc)}</dd><dt>Çözüm</dt><dd><ol>${n.cozum.map(x => `<li>${kacir(x)}</li>`).join('')}</ol></dd>${n.eger.length ? `<dt>Başka türlü kursaydın</dt><dd>${n.eger.map(x => `<p>${kacir(x)}</p>`).join('')}</dd>` : ''}</dl>`;
  id('arSebep').tBodies[0].innerHTML = n.sebep.map(s => `<tr>${s.map(x => `<td>${kacir(x)}</td>`).join('')}</tr>`).join('');
  const sonuc = x => (x.olay === 'surer' || x.olay === 'gormez' || x.olay === 'tekrar' ? '0' : evler(x.m1)), koru = { acar: 'açar', tekrar: 'açar, yeniden kapar', surer: 'alarm verir', gormez: 'görmez', kopuk: 'görmez' };
  const bedel = { radyal: 'En ucuz. Koruması basit.', acikHalka: 'Fazladan hat ve ayırıcı. Koruması radyal kadar basit.', halka: 'Kısa devre akımı artar, diferansiyel ya da yönlü koruma ister.', dagitik: 'Ada koruması ister, akış iki yönlü olur.', benim: 'Senin tasarımın.' };
  id('arEger').tBodies[0].innerHTML = [...(F.sekil === 'benim' ? [['benim', N]] : []), ...Object.entries(ASEKIL)].map(([ad, M]) => { const x = arizaSonuc(M, { ...a, yer: ad === F.sekil ? F.yer : yerTasi(M, F.yer) }); return `<tr${ad === F.sekil ? ' class="secili"' : ''}><td>${M.ad}</td><td>${x.c ? sayi((a.tur === 'slg' ? x.c.toprak : x.c.Imax)) + ' A' : 'artmaz'}</td><td class="${x.m1 ? 'asim' : ''}">${sonuc(x)}</td><td>${x.m1 ? dk(x.enUzun) : 'yok'}</td><td>${sayi(x.mwh, 1)} MWh</td><td>${bedel[ad]}</td></tr>`; }).join('');
  id('arNotr').tBodies[0].innerHTML = Object.entries(NOTR).map(([ad, M]) => { const x = arizaSonuc(N, { ...a, tur: 'slg', rf: F.rf, notr: ad }), s = Math.max(...x.c.V.map(KAR.boy)); return `<tr${ad === F.notr ? ' class="secili"' : ''}><td>${M.ad}</td><td>${M.acik}</td><td>${sayi(x.c.toprak, x.c.toprak < 100 ? 1 : 0)} A</td><td class="${s > 1.5 ? 'asim' : ''}">${sayi(s, 2)} kat</td><td>${x.c.Ue >= 1000 ? sayi(x.c.Ue / 1000, 1) + ' kV' : sayi(x.c.Ue) + ' V'}</td><td>${koru[x.olay]}</td><td>${sonuc(x)}</td></tr>`; }).join('');
  defter(); notrCiz(); kontrol(r, a); yazKayit('atolye-ariza', F);
};
let D_son = null, sonDurum = null;
const kontrolG = gorevler('arGorev', 'atolye-ar-gorev', [
  { soru: 'Aynı hat arızasını önce radyalde, sonra kapalı halkada dene. Kaç ev kurtuldu?', kontrol: () => sonDurum && F.sekil === 'halka' && F.yer[0] === 'hat' && sonDurum.r.m1 === 0 && !F.gecici, neden: 'Halkada her baranın iki yolu var. İki uçtaki röle yalnız arızalı parçayı ayırır, güç öbür koldan gelir. Buna N-1 güvenliği denir.' },
  { soru: 'Halka bile olsa birilerinin karanlıkta kaldığı bir arıza bul.', kontrol: () => sonDurum && F.sekil === 'halka' && sonDurum.r.m1 > 0, neden: 'Bara arızasında o baraya bağlı bütün hatlar açılır. Halka hattı yedekler, barayı yedeklemez. Çözüm çift bara ve bara bölücüdür.' },
  { soru: 'Tek faz-toprak arızasında kimsenin kesilmediği ama sağlam fazların 1,7 katına çıktığı durumu kur.', kontrol: () => sonDurum && sonDurum.r.olay === 'surer', neden: 'İzole ya da Petersen nötrde akımın dönüş yolu yoktur. Faz arası gerilimler bozulmadığı için yük beslenmeye devam eder, bedeli yalıtımın √3 kat zorlanmasıdır.' },
  { soru: 'Rölenin görmediği bir toprak arızası kur.', kontrol: () => sonDurum && sonDurum.r.olay === 'gormez', neden: 'Kuru toprak, kum ve asfalt büyük dirençtir. Akım yük akımından bile küçük kalır, aşırı akım rölesi ayırt edemez. Yerdeki tele bu yüzden asla yaklaşılmaz.' },
]);
const kontrol = (r, a) => { sonDurum = { r, a }; kontrolG(); };
/* ---------- defter ---------- */
function defter() {
  id('arDefterKap').hidden = !F.defter.length;
  id('arDefter').tBodies[0].innerHTML = F.defter.map((d, i) => `<tr><td>${kacir(d.ad)}</td><td>${kacir(d.sebep)}</td><td>${kacir(d.sonuc)}</td><td>${kacir(d.cozum)}</td><td>${kacir(d.alt)}</td><td><button data-sil="${i}">Sil</button></td></tr>`).join('');
}
async function kopyalaYaz(yazi, dugme) {
  const eski = dugme.textContent; let tamam = false;
  try { await navigator.clipboard.writeText(yazi); tamam = true; } catch { const t = document.createElement('textarea'); t.value = yazi; document.body.append(t); t.select(); try { tamam = document.execCommand('copy'); } catch { /* izin yok */ } t.remove(); }
  dugme.textContent = tamam ? 'Kopyalandı' : 'Kopyalanamadı'; setTimeout(() => { dugme.textContent = eski; }, 1800);
}
/* ---------- nötr kopması ---------- */
function notrCiz() {
  const V = notrKopuk(F.kw);
  F.kw.forEach((k, i) => { id('nk' + i).value = k; id('nk' + i + 'D').textContent = sayi(k, 1) + ' kW'; });
  id('nkSonuc').innerHTML = V.map((v, i) => `<div class="${v > 253 || v < 207 ? 'kotu' : ''}"><span>Ev ${i + 1}, L${i + 1}</span><b>${sayi(v)} V</b><small>${v > 253 ? 'cihazlar yanar' : v < 207 ? 'cihaz çalışmaz, motor ısınır' : 'sınırlar içinde'}</small></div>`).join('');
  id('nkYazi').textContent = Math.max(...V) > 253 ? 'Az yük çeken evin gerilimi yükseldi. Nötr teli sağlam olsaydı üç evde de 230 V kalırdı.' : 'Yükler birbirine yakın olduğu için gerilim şimdilik kaymadı. Bir evin yükünü azalt.';
}

id('arHazir').innerHTML = HAZIR.map(([ad], i) => `<button data-i="${i}">${ad}</button>`).join('');
id('arHazir').onclick = e => { const i = e.target.dataset.i; if (i) { Object.assign(F, VARSAYILAN, kopyala(HAZIR[i][1])); SAYFA.ariza(); } };
id('arSekil').innerHTML = Object.entries(ASEKIL).map(([k, s]) => `<button data-sekil="${k}">${s.ad}</button>`).join('') + '<button data-sekil="benim">Tezgâhtaki çizimim</button>';
id('arTur').innerHTML = Object.entries(ATUR).map(([k, t]) => `<button data-tur="${k}">${t.ad}</button>`).join('');
id('arNotrSec').innerHTML = Object.entries(NOTR).map(([k, t]) => `<button data-notr="${k}">${t.ad}</button>`).join('');
id('arTurTablo').tBodies[0].innerHTML = Object.values(ATUR).map(t => `<tr><td>${t.ad}</td><td>${t.pay}</td><td>${t.neden}</td><td>${t.bag}</td></tr>`).join('');
id('ariza').addEventListener('click', e => {
  const d = e.target.dataset; if (!d) return;
  if (d.sekil) F.sekil = d.sekil; else if (d.tur) F.tur = d.tur; else if (d.notr) F.notr = d.notr; else if (d.hattur) { F.hatTuru = d.hattur; if (d.hattur === 'kablo') F.gecici = false; } else if (d.gecici) F.gecici = d.gecici === '1'; else if (d.oto) F.otomasyon = d.oto; else return;
  SAYFA.ariza();
});
id('arRf').oninput = e => { F.rf = +e.target.value; SAYFA.ariza(); }; id('arSk').onchange = e => { F.sk = +e.target.value; SAYFA.ariza(); };
[0, 1, 2].forEach(i => { id('nk' + i).oninput = e => { F.kw[i] = +e.target.value; notrCiz(); yazKayit('atolye-ariza', F); }; });
id('arKopya').onclick = e => D_son && kopyalaYaz(notMetni(D_son), e.target);
id('arEkle').onclick = () => { if (!D_son) return; const s = D_son.sebep[0] || ['', '', '', '']; F.defter.push({ ad: D_son.baslik, sebep: s[0], sonuc: D_son.sonuc, cozum: s[2], alt: s[3] }); if (F.defter.length > 12) F.defter.shift(); defter(); yazKayit('atolye-ariza', F); };
id('arDefter').onclick = e => { const i = e.target.dataset.sil; if (i !== undefined) { F.defter.splice(+i, 1); defter(); yazKayit('atolye-ariza', F); } };
}
