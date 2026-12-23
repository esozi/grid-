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
const VMIN = 0.90, VMAX = 1.10;            // orta gerilimde +-%10 (EN 50160)

// VARSAYIM: bara türleri. k: konut, c: çarşı, s: sanayi
const TUR = [...'mkkkkkcckkkkkkkkkkkkkkksskkkkskck'];
const ADLAR = ['Trafo', 'İstasyon', 'Çınarlı', 'Yenigün', 'Bağlar', 'Köprübaşı', 'Çarşı', 'Meydan',
  'Fidanlık', 'Söğütlü', 'Kavaklı', 'Tepebaşı', 'Göztepe', 'Yamaç', 'Manzara', 'Güneşli', 'Korukent', 'Villalar',
  'Hisar', 'Kaleiçi', 'Pınar', 'Değirmen', 'Dereboyu', 'Organize 1', 'Organize 2', 'Zeytinlik', 'Papatya',
  'Karanfil', 'Lale', 'Fabrika', 'Akasya', 'Sahil', 'Fener'];

// VARSAYIM: saatlik yük çarpanları, 00:00'dan 24:00'e. 1.0 = IEEE tablosundaki yük
const EGRI = {
  k: [.50,.42,.38,.36,.36,.40,.50,.62,.60,.52,.48,.48,.52,.52,.50,.52,.58,.70,.85,1.00,1.05,1.00,.85,.65,.50],
  c: [.25,.20,.20,.20,.20,.20,.25,.35,.60,.85,1.00,1.05,1.05,1.05,1.05,1.05,1.00,1.00,1.05,1.00,.85,.60,.40,.30,.25],
  s: [.50,.50,.50,.50,.50,.50,.55,.70,.95,1.00,1.05,1.05,.95,1.05,1.05,1.05,1.00,.90,.70,.55,.50,.50,.50,.50,.50],
};

// VARSAYIM: elektrikli araçlar. Her 1.5 kW konut yükü bir hane, hane başına bir araç, 7.4 kW şarj.
// Eş zamanlılık: o saatte araçların kaçta kaçı şarjda. Gün toplamı araç başına yaklaşık 11 kWh.
const HANE_KW = 1.5, SARJ_KW = 7.4;
const ES_ZAMAN = [.05,.04,.03,.02,.01,.01,.01,.01,.01,.02,.02,.02,.02,.02,.02,.02,.04,.08,.17,.24,.25,.22,.15,.09,.05];
const GECE = [.17,.17,.17,.17,.17,.15,.10,.02,.01,.01,.01,.01,.01,.01,.01,.01,.01,.01,.01,.01,.01,.02,.08,.14,.17];
const gunToplami = e => e.slice(0, 24).reduce((a, b) => a + b, 0);
const ES_ZAMAN_AKILLI = GECE.map(g => g * gunToplami(ES_ZAMAN) / gunToplami(GECE)); // aynı enerji, geceye kaymış
const evAgirlik = i => (i >= 12 && i <= 17 ? 1.5 : i >= 18 && i <= 22 ? 0.6 : 1);   // villalarda araç çok

// VARSAYIM: çatı güneşi hane başına 5 kWp, açık bahar günü. Rüzgâr türbini 900 kW, örnek bir gün.
const CATI_KWP = 5, TURBIN_KW = 900;
const gunes = h => (h > 6 && h < 19 ? 0.8 * Math.sin(Math.PI * (h - 6) / 13) ** 1.3 : 0);
const RUZGAR = [.45,.48,.50,.47,.42,.38,.33,.28,.24,.22,.25,.28,.32,.36,.40,.42,.44,.42,.38,.35,.33,.36,.40,.43,.45];
const TURBIN_YERI = [21, 32, 14, 11];      // Değirmen, Fener, Manzara, Tepebaşı

function ara(dizi, saat) {                 // iki saat arasında doğrusal ara değer
  const s = Math.min(Math.max(saat, 0), 24), a = Math.min(Math.floor(s), 23);
  return dizi[a] + (dizi[a + 1] - dizi[a]) * (s - a);
}
const haneSayisi = i => (TUR[i] === 'k' ? YUK_VERISI[i][0] / HANE_KW : 0);

/** Bir andaki bara yükleri. p, q şebekeden istenen net güç: yük + araç - güneş - rüzgâr.
 *  sen: { ev, gunes: 0-1 hane oranı, ruzgar: türbin sayısı, akilli } */
function yukler(saat, sen) {
  return YUK_VERISI.map(([p0, q0], i) => {
    if (!i) return { p: 0, q: 0, tuketim: 0, ev: 0, gunes: 0, ruzgar: 0 };
    const c = ara(EGRI[TUR[i]], saat), hane = haneSayisi(i);
    const ev = hane * Math.min(1, sen.ev * evAgirlik(i)) * SARJ_KW * ara(sen.akilli ? ES_ZAMAN_AKILLI : ES_ZAMAN, saat);
    const gun = hane * sen.gunes * CATI_KWP * gunes(saat);
    const ruz = TURBIN_YERI.indexOf(i) >= 0 && TURBIN_YERI.indexOf(i) < sen.ruzgar ? TURBIN_KW * ara(RUZGAR, saat) : 0;
    return { p: p0 * c + ev - gun - ruz, q: q0 * c, tuketim: p0 * c, ev, gunes: gun, ruzgar: ruz };
  });
}
/** IEEE tablosundaki yükler, olduğu gibi: çözücüyü sınamak için. */
const nominalYukler = () => YUK_VERISI.map(([p, q]) => ({ p, q }));

const NOBETLER = [
  { ad: 'Sıradan akşam', bas: 17, bit: 24, sen: { ev: .1, gunes: 0, ruzgar: 0 }, ariza: null },
  { ad: 'Araçlar çoğalıyor', bas: 17, bit: 24, sen: { ev: .4, gunes: 0, ruzgar: 0 }, ariza: { saat: 19.5, hat: 25 } },
  { ad: 'Herkes elektrikli', bas: 17, bit: 24, sen: { ev: .8, gunes: 0, ruzgar: 0 }, ariza: { saat: 20, hat: 18 } },
  { ad: 'Güneş ve rüzgâr günü', bas: 9, bit: 24, sen: { ev: .5, gunes: .9, ruzgar: 3 }, ariza: { saat: 18.5, hat: 5 } },
];
const SENARYOLAR = [
  { ad: 'Bugün', sen: { ev: 0, gunes: 0, ruzgar: 0, akilli: false } },
  { ad: 'Herkes elektrikli araç aldı', sen: { ev: 1, gunes: 0, ruzgar: 0, akilli: false } },
  { ad: 'Aynı araçlar, akıllı şarj', sen: { ev: 1, gunes: 0, ruzgar: 0, akilli: true } },
  { ad: 'Her çatıda güneş paneli', sen: { ev: 0, gunes: 1, ruzgar: 0, akilli: false } },
  { ad: 'Dört rüzgâr türbini', sen: { ev: 0, gunes: 0, ruzgar: 4, akilli: false } },
  { ad: 'Araç, güneş ve rüzgâr birlikte', sen: { ev: 1, gunes: .5, ruzgar: 4, akilli: true } },
];

if (typeof module !== 'undefined')
  module.exports = { HATLAR, YUK_VERISI, ILK_ACIK, BILINEN_EN_IYI, VMIN, VMAX, TUR, ADLAR, haneSayisi, yukler, nominalYukler, NOBETLER, SENARYOLAR };
