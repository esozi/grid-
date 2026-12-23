/* Şehrin verisi: şebeke, saatlik yükler, elektrikli araçlar, güneş ve rüzgâr.
 * Hat dirençleri ve bara yükleri: IEEE 33 baralı dağıtım şebekesi (Baran ve Wu, 1989),
 * değerler pandapower case33bw ile aynı. Aşağıda VARSAYIM yazan her şey oyuna aittir. */

// [bara, bara, R ohm, X ohm]. Sıra numarası + 1 = literatürdeki hat numarası. 33-37 bağlantı hatları.
const HAT_VERISI = [
  [0, 1, 0.0922, 0.047], [1, 2, 0.493, 0.2511], [2, 3, 0.366, 0.1864], [3, 4, 0.3811, 0.1941],
  [4, 5, 0.819, 0.707], [5, 6, 0.1872, 0.6188], [6, 7, 0.7114, 0.2351], [7, 8, 1.03, 0.74],
  [8, 9, 1.044, 0.74], [9, 10, 0.1966, 0.065], [10, 11, 0.3744, 0.1238], [11, 12, 1.468, 1.155],
  [12, 13, 0.5416, 0.7129], [13, 14, 0.591, 0.526], [14, 15, 0.7463, 0.545], [15, 16, 1.289, 1.721],
  [16, 17, 0.732, 0.574], [1, 18, 0.164, 0.1565], [18, 19, 1.5042, 1.3554], [19, 20, 0.4095, 0.4784],
  [20, 21, 0.7089, 0.9373], [2, 22, 0.4512, 0.3083], [22, 23, 0.898, 0.7091], [23, 24, 0.896, 0.7011],
  [5, 25, 0.203, 0.1034], [25, 26, 0.2842, 0.1447], [26, 27, 1.059, 0.9337], [27, 28, 0.8042, 0.7006],
  [28, 29, 0.5075, 0.2585], [29, 30, 0.9744, 0.963], [30, 31, 0.3105, 0.3619], [31, 32, 0.341, 0.5302],
  [20, 7, 2.0, 2.0], [8, 14, 2.0, 2.0], [11, 21, 2.0, 2.0], [17, 32, 0.5, 0.5],
  [24, 28, 0.5, 0.5],
];
// [kW, kvar], bara 0 trafo merkezi
const YUK_VERISI = [
  [0, 0], [100, 60], [90, 40], [120, 80], [60, 30], [60, 20], [200, 100], [200, 100], [60, 20], [60,
  20], [45, 30], [60, 35], [60, 35], [120, 80], [60, 10], [60, 20], [60, 20], [90, 40], [90, 40],
  [90, 40], [90, 40], [90, 40], [90, 50], [420, 200], [420, 200], [60, 25], [60, 25], [60, 20],
  [120, 70], [200, 600], [150, 70], [210, 100], [60, 40]
];
const ILK_ACIK = [32, 33, 34, 35, 36];     // özgün düzen: 33-37 açık
const BILINEN_EN_IYI = [6, 8, 13, 31, 36]; // literatür: 7, 9, 14, 32, 37 açık

// VARSAYIM: akım sınırları (özgün veride sınır yok)
const HATLAR = HAT_VERISI.map(([i, j, r, x], k) => ({ i, j, r, x, imax: k < 2 ? 300 : k < 5 ? 180 : 120 }));

// Havai hat iletkenleri. r: 20 derecede en yüksek DC direnç, ohm/km (Öznur Kablo kataloğu, TS EN 50182).
// a: akım kapasitesi, A (Prysmian kataloğu: iletken 75, hava 25 derece, hafif rüzgâr). mm2: alüminyum kesiti.
const ILETKENLER = {
  sparrow: { ad: 'Sparrow', tr: 'serçe', tur: 'kuş', mm2: 34, r: 0.8540, a: 185 },
  raven: { ad: 'Raven', tr: 'kuzgun', tur: 'kuş', mm2: 54, r: 0.5360, a: 240 },
  pigeon: { ad: 'Pigeon', tr: 'güvercin', tur: 'kuş', mm2: 85, r: 0.3366, a: 315 },
  partridge: { ad: 'Partridge', tr: 'keklik', tur: 'kuş', mm2: 135, r: 0.2140, a: 460 },
  hawk: { ad: 'Hawk', tr: 'şahin', tur: 'kuş', mm2: 242, r: 0.1194, a: 660 },
  rose: { ad: 'Rose', tr: 'gül', tur: 'çiçek', mm2: 21, r: 1.3558, a: 140 },
  pansy: { ad: 'Pansy', tr: 'hercai menekşe', tur: 'çiçek', mm2: 42, r: 0.6743, a: 215 },
  poppy: { ad: 'Poppy', tr: 'gelincik', tur: 'çiçek', mm2: 53, r: 0.5354, a: 250 },
  aster: { ad: 'Aster', tr: 'yıldızpatı', tur: 'çiçek', mm2: 67, r: 0.4254, a: 285 },
  oxlip: { ad: 'Oxlip', tr: 'çuha çiçeği', tur: 'çiçek', mm2: 107, r: 0.2662, a: 385 },
};
// VARSAYIM: IEEE verisinde hat uzunluğu yok. Reaktans iletkene az bağlı olduğundan 0.35 ohm/km alınır,
// uzunluk = X / 0.35. İletken değişince R ve akım sınırı değişir, X aynı kalır.
const X_KM = 0.35;
const uzunluk = k => HAT_VERISI[k][3] / X_KM;
const OZGUN_SINIR = HATLAR.map(h => h.imax);
/** Hat k'ye iletken takar. kod null ise IEEE tablosundaki özgün değerlere döner. */
function iletkenTak(k, kod) {
  const c = ILETKENLER[kod], h = HATLAR[k];
  h.iletken = c ? kod : null;
  h.r = c ? c.r * uzunluk(k) : HAT_VERISI[k][2];
  h.imax = c ? c.a : OZGUN_SINIR[k];
}

const VMIN = 0.90, VMAX = 1.10;            // orta gerilimde +-%10 (EN 50160)

// İlçe: 32 dağıtım trafosunun her biri bir bölgeyi besler. Hane sayıları, IEEE tablosundaki konut
// baralarının yük payına göre dağıtıldı. Çarşı ve fabrika güçleri (kW, gündüz) VARSAYIM.
// k: konut, c: çarşı, s: sanayi, m: indirici merkez
const TUR = [...'mkkkkkcckkkkkkkkkkkkkkksskkkkskck'];
const ADLAR = ['İndirici TM', 'İstasyon', 'Çınarlı', 'Yenigün', 'Bağlar', 'Köprübaşı', 'Çarşı', 'Meydan',
  'Fidanlık', 'Söğütlü', 'Kavak', 'Tepebaşı', 'Göztepe', 'Yamaç', 'Manzara', 'Güneşli', 'Korukent', 'Villalar',
  'Hisar', 'Kaleiçi', 'Pınar', 'Değirmen', 'Dereboyu', 'Un fabrikası', 'Tekstil', 'Zeytinlik', 'Papatya',
  'Karanfil', 'Lale', 'Süt fabrikası', 'Akasya', 'Sahil', 'Fener'];
const ISYERI_KW = { 6: 250, 7: 250, 31: 200, 23: 900, 24: 900, 29: 600 };
const HANELER = YUK_VERISI.map(([p], i) => (TUR[i] === 'k' ? Math.round(p * 1.065 / 5) * 5 : 0));
const haneSayisi = i => HANELER[i];

// VARSAYIM: saatlik tüketim eğrileri, 00:00'dan 24:00'e (yalnızca biçimleri kullanılır)
const EGRI = {
  k: [.50,.42,.38,.36,.36,.40,.50,.62,.60,.52,.48,.48,.52,.52,.50,.52,.58,.70,.85,1.00,1.05,1.00,.85,.65,.50],
  c: [.25,.20,.20,.20,.20,.20,.25,.35,.60,.85,.95,1.00,1.00,1.00,1.00,1.00,.97,.97,1.00,.95,.80,.55,.38,.30,.25],
  s: [.40,.40,.40,.40,.40,.42,.50,.70,.95,1.00,1.00,1.00,.92,1.00,1.00,1.00,.95,.80,.62,.52,.48,.45,.42,.40,.40],
};
const gunToplami = e => e.slice(0, 24).reduce((a, b) => a + b, 0);
const olcekle = (egri, toplam) => egri.map(x => x * toplam / gunToplami(egri));

// Mesken abonesi ortalaması ayda yaklaşık 200 kWh (EPDK verisine dayanan haber, 2025).
const HANE_KWH_GUN = 200 * 12 / 365;
const HANE_KW = olcekle(EGRI.k, HANE_KWH_GUN);           // hane başına kW, saat saat
// Reaktif güç / aktif güç. VARSAYIM: fabrikalar kompanzasyonlu
const TAN_FI = { k: .33, c: .25, s: .20 };

// Elektrikli araç: otomobil başına yılda 13.581 km (TÜİK 2025), 0,18 kWh/km VARSAYIM, 7,4 kW ev şarjı.
const SARJ_KW = 7.4, ARAC_KWH_GUN = 13581 / 365 * 0.18;
const evSarj = olcekle([.05,.04,.03,.02,.01,.01,.01,.01,.01,.02,.02,.02,.02,.02,.02,.02,.04,.08,.17,.24,.25,.22,.15,.09,.05], ARAC_KWH_GUN);
const evSarjGece = olcekle([.17,.17,.17,.17,.17,.15,.10,.02,.01,.01,.01,.01,.01,.01,.01,.01,.01,.01,.01,.01,.01,.02,.08,.14,.17], ARAC_KWH_GUN);
const evAgirlik = i => (i >= 12 && i <= 17 ? 1.3 : i >= 18 && i <= 22 ? 0.7 : 1);

// EPİAŞ günlük bültenleri. TL/MWh, saat 0-23. poz, neg: pozitif ve negatif dengesizlik fiyatı.
// ruzgar: bültendeki YEKDEM rüzgâr üretim programı (MWh), burada yalnızca gün içi biçimi kullanılır.
const GUNLER = {
  kis: {
    ad: '5 Aralık 2026', gunes: [8, 17, .40],
    ptf: [3100,3064.68,2450,2449.99,2400,2446.04,2749.99,2901.99,3252,3100,2600,2450,1500.01,2446.04,2901.99,2740,3252,3999.99,4000,3399.99,2876.01,3450.01,2980.01,2526.75],
    smf: [4000,3897,2591.66,2449.99,2591.66,2446.04,4000,4000,4000,4000.02,2600,3897,3897,4000.01,4000.02,3698,3698,4497.20,3110,3047,2876.01,4000,3897,1000],
    poz: [3007,2972.74,2376.50,2376.49,2328,2372.66,2667.49,2814.93,3154.44,3007,2522,2376.50,1455.01,2372.66,2814.93,2657.80,3154.44,3879.99,2923.40,2864.18,2789.73,3346.51,2890.61,940],
    neg: [4240,4130.82,2747.16,2523.49,2747.16,2592.80,4240,4240,4240,4240.02,2756,4130.82,4130.82,4240.01,4240.02,3919.88,3919.88,4767.03,4120,3501.99,2962.29,4240,4130.82,2602.55],
    ruzgar: [4736,4708,4655,4583,4540,4484,4376,4254,4222,4200,4249,4240,4320,4310,4375,4401,4422,4453,4525,4539,4672,4639,4580,4504],
  },
  bahar: {
    ad: '20 Mayıs 2026', gunes: [6, 19, .80],
    ptf: [328.01,250,210.28,210.73,299.99,250.01,199.01,200,249.99,200,177,174.99,128.01,169.90,171.01,199,300,500.01,745,3190,4245,4142.01,1749.99,500.01],
    smf: [3750,1500,.10,0,0,0,0,1,1767,2075,3750,3750,1298,1767,3950,3950,3100,4437,4437,1999,400,4437,99.99,0],
    poz: [318.17,242.50,-106,-106,-106,-106,-106,-106,242.49,194,171.69,169.74,-103,164.80,165.88,193.03,291,485.01,722.65,1879.06,376,4017.75,-106,-106],
    neg: [3975,1590,216.59,217.05,308.99,257.51,204.98,206,1873.02,2199.50,3975,3975,1375.88,1873.02,4187,4187,3286,4703.22,4703.22,3285.70,4372.35,4703.22,1802.49,515.01],
    ruzgar: [1904,1858,1954,2029,2118,2228,2213,2546,2731,2861,3283,3598,3576,3910,4026,4031,4003,3886,3610,3639,3472,3438,3370,3214],
  },
};
const fiyat = (gun, tur, saat) => GUNLER[gun][tur][Math.floor(saat) % 24];

// VARSAYIM: çatı güneşi hane başına 5 kWp, açık gün. Türbin 900 kW, gün ortalaması gücünün %35'i.
const CATI_KWP = 5, TURBIN_KW = 900, RUZGAR_ORT = .35;
function gunes(gun, h) {
  const [dogus, batis, tepe] = GUNLER[gun].gunes;
  return h > dogus && h < batis ? tepe * Math.sin(Math.PI * (h - dogus) / (batis - dogus)) ** 1.3 : 0;
}
for (const g of Object.values(GUNLER)) { g.ruzgarOran = olcekle(g.ruzgar, 24 * RUZGAR_ORT); g.ruzgarOran.push(g.ruzgarOran[0]); }
const TURBIN_YERI = [21, 32, 14, 11];      // Değirmen, Fener, Manzara, Tepebaşı

function ara(dizi, saat) {                 // iki saat arasında doğrusal ara değer
  const s = Math.min(Math.max(saat, 0), 24), a = Math.min(Math.floor(s), 23);
  return dizi[a] + (dizi[a + 1] - dizi[a]) * (s - a);
}

/** Bir andaki bara yükleri, kW ve kvar. p, q şebekeden istenen net güç: tüketim + araç - güneş - rüzgâr.
 *  sen: { ev, gunes: 0-1 hane oranı, ruzgar: türbin sayısı, akilli, gun: 'kis' | 'bahar' } */
function yukler(saat, sen) {
  const gun = sen.gun || 'kis';
  return TUR.map((tur, i) => {
    if (!i) return { p: 0, q: 0, tuketim: 0, ev: 0, gunes: 0, ruzgar: 0 };
    const hane = HANELER[i];
    const tuketim = tur === 'k' ? hane * ara(HANE_KW, saat) : ISYERI_KW[i] * ara(EGRI[tur], saat);
    const ev = hane * Math.min(1, sen.ev * evAgirlik(i)) * ara(sen.akilli ? evSarjGece : evSarj, saat);
    const g = hane * sen.gunes * CATI_KWP * gunes(gun, saat);
    const t = TURBIN_YERI.indexOf(i), r = t >= 0 && t < sen.ruzgar ? TURBIN_KW * ara(GUNLER[gun].ruzgarOran, saat) : 0;
    return { p: tuketim + ev - g - r, q: tuketim * TAN_FI[tur], tuketim, ev, gunes: g, ruzgar: r };
  });
}
/** IEEE tablosundaki yükler, olduğu gibi: çözücüyü sınamak için. */
const nominalYukler = () => YUK_VERISI.map(([p, q]) => ({ p, q }));

// VARSAYIM: dağıtım trafosu, bölgenin bugünkü en büyük yükünün %25 fazlasını karşılayan ilk standart güç
const TRAFO_BOYLARI = [50, 100, 160, 250, 400, 630, 800, 1000, 1250, 1600];
const TRAFO_KVA = TUR.map((_, i) => {
  if (!i) return Infinity;
  const tepe = Math.max(...EGRI.k.map((_, h) => { const y = yukler(h, { ev: 0, gunes: 0, ruzgar: 0 })[i]; return Math.hypot(y.p, y.q); }));
  return TRAFO_BOYLARI.find(b => b >= tepe * 1.25);
});
/** Dağıtım trafosunun doluluğu, %. Türbinler kendi trafosuyla bağlı sayılır. */
const trafoDoluluk = (y, i) => 100 * Math.hypot(y.p + y.ruzgar, y.q) / TRAFO_KVA[i];

const NOBETLER = [
  { ad: 'Sıradan akşam', bas: 15, bit: 24, sen: { ev: .1, gunes: 0, ruzgar: 0, gun: 'kis' }, ariza: null },
  { ad: 'Araçlar çoğalıyor', bas: 16, bit: 24, sen: { ev: .6, gunes: 0, ruzgar: 0, gun: 'kis' }, ariza: { saat: 19.5, hat: 25 } },
  { ad: 'Herkes elektrikli', bas: 16, bit: 24, sen: { ev: 1, gunes: 0, ruzgar: 0, gun: 'kis' }, ariza: { saat: 20, hat: 18 } },
  { ad: 'Güneş ve rüzgâr günü', bas: 9, bit: 24, sen: { ev: .8, gunes: .8, ruzgar: 3, gun: 'bahar' }, ariza: { saat: 18.5, hat: 5 } },
];
// Üst üste seçilebilen değişiklikler
const KATMANLAR = [
  { ad: 'Herkes elektrikli araç aldı', alan: 'ev', deger: 1 },
  { ad: 'Araçlar gece şarj oluyor', alan: 'akilli', deger: true },
  { ad: 'Her çatıda güneş paneli', alan: 'gunes', deger: 1 },
  { ad: 'Dört rüzgâr türbini', alan: 'ruzgar', deger: 4 },
];
const BUGUN = { ev: 0, gunes: 0, ruzgar: 0, akilli: false };
const SENARYOLAR = [
  { ad: 'Bugün', sen: BUGUN },
  { ad: 'Elektrikli araçlar', sen: { ...BUGUN, ev: 1 } },
  { ad: 'Araçlar, gece şarj', sen: { ...BUGUN, ev: 1, akilli: true } },
  { ad: 'Güneş', sen: { ...BUGUN, gunes: 1 } },
  { ad: 'Rüzgâr', sen: { ...BUGUN, ruzgar: 4 } },
  { ad: 'Araçlar + güneş', sen: { ...BUGUN, ev: 1, gunes: 1 } },
  { ad: 'Güneş + rüzgâr', sen: { ...BUGUN, gunes: 1, ruzgar: 4 } },
  { ad: 'Hepsi, gece şarj', sen: { ev: 1, gunes: 1, ruzgar: 4, akilli: true } },
];

if (typeof module !== 'undefined')
  module.exports = { X_KM, HATLAR, ILETKENLER, iletkenTak, uzunluk, YUK_VERISI, ILK_ACIK, BILINEN_EN_IYI, VMIN, VMAX, TUR, ADLAR, haneSayisi, yukler, nominalYukler, NOBETLER, SENARYOLAR, GUNLER, HANELER, TRAFO_KVA, trafoDoluluk };
