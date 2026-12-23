/* Harmonik laboratuvarı: kaynak - Bara 1 - kablo/hat - Bara 2 (sürücü) - hat - Bara 3 (kondansatör ve yük), 34.5 kV.
 * Her harmonik h için ayrı bir Y(h) matrisi kurulur ve V(h) = Z(h) * I(h) çözülür. */
const KAR = {                                            // karmaşık sayı: [gerçek, sanal]
  top: (a, b) => [a[0] + b[0], a[1] + b[1]], cik: (a, b) => [a[0] - b[0], a[1] - b[1]],
  carp: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  bol: (a, b) => { const m = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / m, (a[1] * b[0] - a[0] * b[1]) / m]; },
  boy: a => Math.hypot(a[0], a[1]),
};
const HRM = { U: 34.5, dizi: [5, 7, 11, 13, 17, 19, 23, 25] };
/** Bara 2'den 1 A harmonik akım basınca üç barada oluşan gerilim, yani Z12, Z22, Z32 (ohm). */
function harmonikZ(h, a) {
  const K = KAR, U2 = HRM.U ** 2, ters = z => K.bol([1, 0], z);
  const deri = Math.sqrt(h);                             // direnç frekansla artar (deri etkisi, yaklaşık)
  const xk = U2 / a.sk, ys = ters([0.1 * xk * deri, xk * h]);
  const hat = km => ters([0.2140 * km * deri, 0.35 * km * h]);   // Partridge
  const y12 = hat(a.l1), y23 = hat(a.l2);
  const yuk = a.yuk ? [a.yuk / U2, -0.33 * a.yuk / U2 / h] : [0, 0];   // paralel R ve L: sönüm
  const kap = [0, a.qc / U2 * h];
  const Y = [[K.top(ys, y12), [-y12[0], -y12[1]], [0, 0]], [[-y12[0], -y12[1]], K.top(y12, y23), [-y23[0], -y23[1]]], [[0, 0], [-y23[0], -y23[1]], K.top(y23, K.top(yuk, kap))]];
  const b = [[0, 0], [1, 0], [0, 0]];
  for (let k = 0; k < 3; k++) for (let r = k + 1; r < 3; r++) { const f = K.bol(Y[r][k], Y[k][k]); for (let c = k; c < 3; c++) Y[r][c] = K.cik(Y[r][c], K.carp(f, Y[k][c])); b[r] = K.cik(b[r], K.carp(f, b[k])); }
  for (let k = 2; k >= 0; k--) { for (let c = k + 1; c < 3; c++) b[k] = K.cik(b[k], K.carp(Y[k][c], b[c])); b[k] = K.bol(b[k], Y[k][k]); }
  return b.map(K.boy);
}
/** Harmonik yük akışı: 6 darbeli sürücü, I(h) = I1 / h. Sonuç: her bara için gerilim bozulması, % */
function harmonikAkis(a) {
  const i1 = a.surucu * 1000 / (Math.sqrt(3) * HRM.U), faz = HRM.U * 1000 / Math.sqrt(3);
  const satir = HRM.dizi.map(h => ({ h, i: i1 / h, v: harmonikZ(h, a).map(z => 100 * z * i1 / h / faz) }));
  return { i1, satir, thd: [0, 1, 2].map(b => Math.sqrt(satir.reduce((t, s) => t + s.v[b] ** 2, 0))) };
}

if (typeof document !== 'undefined') {
const HB = { sk: 200, surucu: 6, qc: 3, l1: 5, l2: 8, yuk: 2 };
const h = { ...HB, ...oku('atolye-harmonik', {}) };
const ALAN = [['sk', 'Kısa devre gücü', 'MVA', 50, 800, 10], ['surucu', 'Sürücü (harmonik kaynağı)', 'MVA', 1, 15, .5], ['qc', 'Kondansatör, Bara 3', 'MVAr', 0, 12, .25], ['l1', 'Hat 1-2', 'km', 1, 25, 1], ['l2', 'Hat 2-3', 'km', 1, 25, 1], ['yuk', 'Yük, Bara 3', 'MW', 0, 15, .5]];
const DENE = [['Başlangıç', HB], ['Kondansatör yok', { ...HB, qc: 0 }], ['Rezonans 5. harmonikte', { ...HB, qc: 4.5 }], ['Uzak bara daha kötü', { ...HB, qc: 2.5, l2: 16, yuk: .5 }], ['Yük artınca sönüm', { ...HB, qc: 4.5, yuk: 15 }]];
id('hrAyar').innerHTML = ALAN.map(([k, ad, , a, b, s]) => `<label class="kayar" for="hr_${k}"><span>${ad}<b id="hr_${k}D"></b></span><input id="hr_${k}" type="range" min="${a}" max="${b}" step="${s}"></label>`).join('');
id('hrDene').innerHTML = DENE.map(([ad], i) => `<button data-i="${i}">${ad}</button>`).join('');
const kontrol = gorevler('hrGorev', 'atolye-hr-gorev', [
  { soru: 'Kondansatörü sıfırla. Empedans eğrisi neye dönüştü?', kontrol: () => h.qc === 0, neden: 'Kapasite yokken şebeke yalnızca endüktiftir: Z frekansla düz bir çizgi gibi artar. Tepe (paralel rezonans) için L ve C birlikte gerekir.' },
  { soru: 'Rezonans tepesini 5. harmoniğe getir (4,8 ile 5,2 arası).', kontrol: () => h.qc > 0 && Math.abs(tara().tepe - 5) <= .2, neden: 'Sürücünün en büyük akımı 5. harmoniktedir. Tepe tam oraya gelince V5 = Z5 · I5 fırlar. Yaklaşık formül h_r = √(Sk / Qc) hattı saymaz; hat empedansı eklenince gerçek tepe formülün verdiğinden aşağıda çıkar.' },
  { soru: 'Akım Bara 2’den basılıyor. Bara 3 bozulmasını Bara 2 değerinin en az 1,4 katına çıkar.', kontrol: () => { const t = harmonikAkis(h).thd; return t[2] >= t[1] * 1.4; }, neden: 'Akım Bara 2’den basılır ama gerilim V = Z(k,2) · I ile her barada ayrı oluşur. Kondansatörün bulunduğu baraya giden aktarım empedansı büyükse en kötü bara orasıdır.' },
  { soru: 'Bütün baralarda THD’yi %5’in altına indir, kondansatör en az 3 MVAr kalsın.', kontrol: () => h.qc >= 3 && h.surucu >= 6 && Math.max(...harmonikAkis(h).thd) < 5, neden: 'Kısa devre gücünü artırmak rezonansı yukarı iter, yükü artırmak tepeyi söndürür. Pratikte kondansatöre seri reaktör eklenir (detuned filtre).' },
]);
const TARAMA = Array.from({ length: 241 }, (_, i) => 1 + i / 10);
function tara() {
  const z = TARAMA.map(x => harmonikZ(x, h)), z22 = z.map(v => v[1]), z32 = z.map(v => v[2]);
  let t = 0; for (let i = 1; i < z22.length - 1; i++) if (z22[i] > z22[i - 1] && z22[i] >= z22[i + 1] && (!t || z22[i] > z22[t])) t = i;
  return { z22, z32, tepe: t ? TARAMA[t] : null, zTepe: z22[t] };
}
SAYFA.harmonik = () => {
  for (const [k, , bir, , , s] of ALAN) { id('hr_' + k).value = h[k]; id('hr_' + k + 'D').textContent = `${sayi(h[k], s < 1 ? 2 : 0)} ${bir}`; }
  document.querySelectorAll('#hrDene button').forEach((b, i) => b.setAttribute('aria-pressed', Object.keys(HB).every(k => DENE[i][1][k] === h[k])));
  const t = tara(), a = harmonikAkis(h), enS = a.satir.reduce((m, s) => (Math.max(...s.v) > Math.max(...m.v) ? s : m)), enB = a.thd.indexOf(Math.max(...a.thd));
  id('hrSonuc').textContent = (t.tepe ? `Taramadaki tepe h = ${sayi(t.tepe, 1)} noktasında (${sayi(t.zTepe)} Ω). ` : 'Bu aralıkta rezonans tepesi yok. ') +
    `En büyük tek harmonik gerilimi ${enS.h}. harmonikte, %${sayi(Math.max(...enS.v), 1)}. ` + (t.tepe && Math.abs(t.tepe - enS.h) > .6 ? 'Yani en yüksek tepe ile en kötü harmonik aynı yerde değil: tepe, sürücünün akım basmadığı bir frekansa denk geliyor. ' : t.tepe ? 'Tepe, sürücünün akım bastığı bir harmoniğe yakın: tehlikeli durum bu. ' : '') +
    `En çok bozulan bara Bara ${enB + 1}` + (enB !== 1 ? ', oysa akım Bara 2’den basılıyor.' : ', akımın basıldığı bara.');
  id('hrGrafO').innerHTML = lejant([['Z22: Bara 2’den görünen', '#257de0', 1], ['Z32: Bara 3’e aktarım', '#D98E04', 1]]);
  grafikCiz(id('hrGraf'), { saat: TARAMA, eksen: { bas: 1, bit: 25, adim: 4, yaz: x => `h = ${sayi(x, 1)} (${sayi(x * 50)} Hz)` }, basamak: 0, basamakIpucu: 1, kapsa: [0], isaret: t.tepe ? { x: t.tepe, y: t.zTepe, yazi: `tepe h = ${sayi(t.tepe, 1)}` } : null, seri: [{ ad: 'Z32 (Ω)', y: t.z32, renk: '#D98E04' }, { ad: 'Z22 (Ω)', y: t.z22, renk: '#257de0' }] });
  const td = (x, s) => `<td${x > s ? ' class="asim"' : ''}>%${sayi(x, 2)}</td>`;
  id('hrTablo').tBodies[0].innerHTML = a.satir.map(s => `<tr><td>${s.h}. (${s.h * 50} Hz)</td><td>${sayi(s.i, 1)} A</td>${s.v.map(v => td(v, 3)).join('')}</tr>`).join('') + `<tr><td>THD</td><td></td>${a.thd.map(v => td(v, 5)).join('')}</tr>`;
  kontrol(); yazKayit('atolye-harmonik', h);
};
id('hrAyar').oninput = () => { for (const [k] of ALAN) h[k] = +id('hr_' + k).value; SAYFA.harmonik(); };
id('hrDene').onclick = e => { const i = e.target.dataset.i; if (i) { Object.assign(h, DENE[i][1]); SAYFA.harmonik(); } };
}
if (typeof module !== 'undefined') module.exports = { KAR, harmonikZ, harmonikAkis };
