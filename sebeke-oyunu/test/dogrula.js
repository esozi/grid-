/* node test/dogrula.js
 * Çözücüyü bilinen sonuçlarla sınar. Beklenen değerler pandapower 3.5.6, case33bw. */
const { gucAkisi, duzenAra } = require('../cozucu.js');
const { HATLAR, ILK_ACIK, BILINEN_EN_IYI, nominalYukler, yukler } = require('../sehir.js');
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
process.exit(hata ? 1 : 0);
