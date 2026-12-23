/* node test/dogrula.js
 * Çözücüyü bilinen sonuçlarla sınar. Beklenen değerler pandapower 3.5.6, case33bw. */
const { gucAkisi, duzenAra } = require('../cozucu.js');
const { HATLAR, ILK_ACIK, BILINEN_EN_IYI, nominalYukler, yukler, iletkenTak, uzunluk } = require('../sehir.js');
const yuk = nominalYukler();
let hata = 0;
function esit(ad, bulunan, beklenen, tolerans) {
  const tamam = Math.abs(bulunan - beklenen) <= tolerans; if (!tamam) hata++;
  console.log(tamam ? 'TAMAM' : 'HATA ', ad, bulunan.toFixed(4), 'beklenen', beklenen);
}
const ilk = gucAkisi(HATLAR, yuk, new Set(ILK_ACIK)), iyi = gucAkisi(HATLAR, yuk, new Set(BILINEN_EN_IYI));
esit('özgün düzen kayıp (kW)', ilk.kayip, 202.6771, 0.01);
esit('özgün düzen en düşük gerilim (pu)', ilk.vmin, 0.913090, 1e-5);
esit('7, 9, 14, 32, 37 açık, kayıp (kW)', iyi.kayip, 139.55, 0.05);
esit('7, 9, 14, 32, 37 açık, en düşük gerilim', iyi.vmin, 0.9378, 1e-4);
const ara = duzenAra(HATLAR, yuk, new Set(ILK_ACIK)).acik;
esit('dal değişimi araması, kayıp (kW)', gucAkisi(HATLAR, yuk, ara).kayip, 139.55, 0.05);
const y = yukler(13, { ev: .5, gunes: .8, ruzgar: 2 }), s = gucAkisi(HATLAR, y, new Set([]));
const giren = s.hat[0].p;                       // enerji korunumu, ters akışta ve halkalı şebekede
esit('kaynak = net yük + kayıp (kW)', giren, y.reduce((t, b) => t + b.p, 0) + s.kayip, 0.01);
HATLAR.forEach((_, k) => iletkenTak(k, 'hawk'));
esit('Hat 1, Hawk direnci (ohm)', HATLAR[0].r, 0.1194 * uzunluk(0), 1e-9);
HATLAR.forEach((_, k) => iletkenTak(k, null));
esit('özgün iletkene dönünce kayıp (kW)', gucAkisi(HATLAR, yuk, new Set(ILK_ACIK)).kayip, 202.6771, 0.01);
// harmonik: aynı şebeke numpy ile ayrıca çözüldü (h = 5)
const { harmonikZ } = require('../harmonik.js'), { fatura } = require('../ev.js');
harmonikZ(5, { sk: 200, qc: 3, l1: 5, l2: 8, yuk: 2 }).forEach((z, i) => esit(`harmonik empedans, Bara ${i + 1} (ohm)`, z, [62.02533, 80.55808, 96.52223][i], 1e-4));
// fatura: 200 kWh, elle: (200*0,494065*1,05 + 200*2,4249) * 1,10
esit('200 kWh fatura (TL)', fatura({ gunduz: 80, puant: 70, gece: 50 }, 'tek').toplam, (200 * .494065 * 1.05 + 200 * 2.4249) * 1.1, 0.01);
// arızalar: abc faz düzleminde (simetrili bileşen kullanmadan) numpy ile ayrıca çözüldü
global.KAR = require('../harmonik.js').KAR; Object.assign(global, require('../sehir.js'), require('../cozucu.js'));
const { arizaCoz, arizaSonuc, notrKopuk, ASEKIL } = require('../ariza.js');
const ar = { yer: ['hat', 1], notr: 'direnc', hatTuru: 'havai', sk: 500, otomasyon: 'elle' };
for (const [tur, rf, A] of [['slg', 5, 740.7], ['ll', 0, 2756], ['llg', 5, 2922], ['lll', 0, 3183]]) esit(`radyal, A - B hattı, ${tur} (A)`, arizaCoz(ASEKIL.radyal, { ...ar, tur, rf }).Imax, A, 1);
esit('radyalde karanlık yük (MW)', arizaSonuc(ASEKIL.radyal, { ...ar, tur: 'lll', rf: 0 }).m1, 9, 1e-9);
esit('halkada karanlık yük (MW)', arizaSonuc(ASEKIL.halka, { ...ar, tur: 'lll', rf: 0 }).m1, 0, 1e-9);
esit('nötr kopuk, eşit yükte 230 V', notrKopuk([1, 1, 1])[0], 230, 1e-6);
process.exit(hata ? 1 : 0);
