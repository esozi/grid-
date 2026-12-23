/* Sokak: 400/230 V, dört telli (L1, L2, L3, nötr) hat. 6 direk, 12 ev.
 * İleri geri süpürme: evlerin akımı bulunur, uçtan başa toplanır, gerilim baştan uca düşürülür. */
const SOKAK = { direk: 6, aralik: .035, U: 230.94, alt: 207, ust: 253 };   // km, V, EN 50160 için 230 V +-%10
/** evler: [{ kw, arac, faz: 1|2|3|0 (0 = üç faz) }], c: iletken. V: direk başına üç fazın nötre göre gerilimi */
function sokakCoz(evler, c) {
  const K = KAR, n = SOKAK.direk, z = [c.r * SOKAK.aralik, .3 * SOKAK.aralik], faz0 = [0, -120, 120].map(a => [SOKAK.U * Math.cos(a * Math.PI / 180), SOKAK.U * Math.sin(a * Math.PI / 180)]);
  let V = Array.from({ length: n }, () => [...faz0, [0, 0]]), I;
  for (let t = 0; t < 60; t++) {
    I = Array.from({ length: n }, () => [[0, 0], [0, 0], [0, 0]]);
    evler.forEach((e, k) => {
      const d = Math.floor(k / 2), kw = e.kw + (e.arac ? 7.4 : 0), hangi = e.faz ? [e.faz - 1] : [0, 1, 2];
      for (const f of hangi) { const S = [kw * 1000 / hangi.length, .2 * e.kw * 1000 / hangi.length], u = K.cik(V[d][f], V[d][3]), i = K.bol(S, u); I[d][f] = K.top(I[d][f], [i[0], -i[1]]); }
    });
    for (let d = n - 2; d >= 0; d--) for (let f = 0; f < 3; f++) I[d][f] = K.top(I[d][f], I[d + 1][f]);   // artık hat akımı
    const Y = []; let once = [...faz0, [0, 0]];
    for (let d = 0; d < n; d++) { const N = I[d].reduce(K.top); Y.push([0, 1, 2].map(f => K.cik(once[f], K.carp(z, I[d][f]))).concat([K.top(once[3], K.carp(z, N))])); once = Y[d]; }
    const fark = Math.max(...Y.flatMap((y, d) => y.map((v, f) => K.boy(K.cik(v, V[d][f]))))); V = Y; if (fark < 1e-6) break;
    if (!Number.isFinite(fark) || t === 59) return null;
  }
  const notr = I.map(x => x.reduce(K.top)), kayip = I.reduce((t, x, d) => t + [...x, notr[d]].reduce((a, i) => a + K.boy(i) ** 2, 0) * z[0], 0) / 1000;
  return { V: V.map(v => [0, 1, 2].map(f => K.boy(K.cik(v[f], v[3])))), I: I.map(x => x.map(K.boy)), N: notr.map(K.boy), Iv: I[0], Nv: notr[0], Vv: V[n - 1], kayip };
}
if (typeof module !== 'undefined') module.exports = { sokakCoz, SOKAK };

if (typeof document !== 'undefined') {
const RENK = ['#7A4A22', '#14212B', '#8494A3', '#257de0'];
const YUKLER = [[.3, 'Gece, herkes uyuyor'], [1, 'Sakin'], [3, 'Akşam'], [6, 'Fırın ve klima'], [9, 'Her şey açık']];
const ILK = [3, 1, 3, 3, 1, 6, 3, 1, 3, 6, 1, 3].map((kw, i) => ({ kw, arac: false, faz: [1, 1, 1, 2, 1, 1, 2, 1, 3, 1, 1, 2][i] }));
const S = { ev: kopyala(ILK), ilt: 'aster', sec: 9, ...oku('atolye-sokak', {}) };
let s;
const kontrol = gorevler('skGorev', 'atolye-sk-gorev', [
  { soru: 'Bütün evleri L1 fazına bağla. Nötr akımı ne oldu?', kontrol: () => S.ev.every(e => e.faz === 1), neden: 'Dönüş akımının tamamı nötrden geçer. Hem faz teli hem nötr ısınır, gerilim iki kez düşer. Bu yüzden abone fazları sırayla dağıtılır.' },
  { soru: 'Evleri fazlara elle dağıtıp nötr akımını 5 A altına indir (toplam yük en az 30 kW).', kontrol: () => s && S.ev.reduce((t, e) => t + e.kw + (e.arac ? 7.4 : 0), 0) >= 30 && s.N[0] < 5 && S.ev.some(e => e.faz), neden: 'Üç faz akımı eşit ve aralarında 120° varsa toplamları sıfırdır. Nötr telinde akım kalmaz, kayıp düşer.' },
  { soru: 'Son direkteki bir eve tek fazlı araç şarjı ekle, sonra aynı evi üç faza geçir. Farkı gör.', kontrol: () => S.ev.slice(10).some(e => e.arac && e.faz === 0), neden: '7,4 kW tek fazda 7400 / 230 = 32 A çeker. Üç fazda 7400 / (3 × 230) = 10,7 A. Aynı güç, üçte bir akım; nötr de boşalır.' },
  { soru: 'En düşük gerilimi 207 V altına düşür, sonra yalnız iletken değiştirerek kurtar.', kontrol: () => { if (s && Math.min(...s.V.flat()) < 207) S.dustu = true; return S.dustu && s && Math.min(...s.V.flat()) >= 207 && S.ilt === 'oxlip'; }, neden: 'Kesit büyüyünce R küçülür, ΔU ve kayıp azalır. Gerçekte önce faz dengesi denenir, çünkü bedavadır.' },
]);
function skCiz() {
  s = sokakCoz(S.ev, ILETKENLER[S.ilt]); const v = id('skSvg'); v.replaceChildren();
  const X = d => 170 + d * 134, Yt = f => 196 + f * 16, c = ILETKENLER[S.ilt];
  el('rect', { x: 0, y: 262, width: 900, height: 34, fill: '#EEF1F4' }, v); el('line', { x1: 0, x2: 900, y1: 279, y2: 279, stroke: '#fff', 'stroke-width': 3, 'stroke-dasharray': '18 14' }, v);
  el('rect', { x: 14, y: 176, width: 66, height: 86, rx: 4, fill: '#F3F5F7', stroke: '#14212B', 'stroke-width': 2 }, v);
  el('circle', { cx: 47, cy: 205, r: 14, fill: 'none', stroke: '#14212B', 'stroke-width': 2.5 }, v); el('circle', { cx: 47, cy: 224, r: 14, fill: 'none', stroke: '#14212B', 'stroke-width': 2.5 }, v);
  el('text', { x: 14, y: 166 }, v, 'Trafo'); el('text', { x: 14, y: 312, style: 'font-size:12.5px;fill:#4C5C69' }, v, '34,5 / 0,4 kV');
  for (let d = 0; d < SOKAK.direk; d++) el('line', { x1: X(d), x2: X(d), y1: 184, y2: 256, stroke: '#B9A48C', 'stroke-width': 7 }, v);
  for (let f = 0; f < 4; f++) {
    for (let d = 0; d < SOKAK.direk; d++) { const a = s ? (f < 3 ? s.I[d][f] : s.N[d]) : 0; el('line', { x1: d ? X(d - 1) : 80, x2: X(d), y1: Yt(f), y2: Yt(f), stroke: a > c.a ? '#D1432E' : RENK[f], 'stroke-width': 1.5 + Math.min(7, a / 22) }, v); }
    el('text', { x: 88, y: Yt(f) - 4, style: 'font-size:12.5px;font-weight:600' }, v, `${['L1', 'L2', 'L3', 'N'][f]} ${s ? sayi(f < 3 ? s.I[0][f] : s.N[0]) + ' A' : ''}`);
  }
  S.ev.forEach((e, k) => {
    const d = Math.floor(k / 2), ustte = k % 2 === 0, x = X(d) - 32, y = ustte ? 62 : 324, hangi = e.faz ? [e.faz - 1] : [0, 1, 2];
    const kw = e.kw + (e.arac ? 7.4 : 0), V = s ? Math.min(...hangi.map(f => s.V[d][f])) : 0, kotu = V < SOKAK.alt || V > SOKAK.ust;
    const g = el('g', { class: 'hit' + (S.sec === k ? ' sec' : ''), tabindex: 0, role: 'button', 'aria-label': `Ev ${k + 1}` }, v);
    [...hangi, 3].forEach((f, i) => { const xx = X(d) - 14 + i * 9; el('line', { x1: xx, x2: xx, y1: Yt(f), y2: ustte ? y + 46 : y, stroke: RENK[f], 'stroke-width': 2.2 }, g); el('circle', { cx: xx, cy: Yt(f), r: 3.5, fill: RENK[f] }, g); });
    el('rect', { x, y, width: 64, height: 46, fill: '#fff', class: 'cip' }, g); el('path', { d: `M${x - 7} ${y} L${x + 32} ${y - 24} L${x + 71} ${y}Z`, fill: '#7C8C99' }, g);
    el('text', { x: x + 32, y: y - 5, 'text-anchor': 'middle', style: 'fill:#fff;font-weight:700;font-size:13px' }, g, k + 1);
    el('text', { x: x + 32, y: y + 19, 'text-anchor': 'middle', style: 'font-weight:600' }, g, sayi(kw, 1) + ' kW'); el('text', { x: x + 32, y: y + 37, 'text-anchor': 'middle', style: `font-size:13px;font-weight:600${kotu ? ';fill:#B02F1C' : ''}` }, g, s ? sayi(V) + ' V' : '-');
    if (e.arac) { el('rect', { x: x + 72, y: y + 24, width: 34, height: 12, rx: 4, fill: '#d6417f' }, g); el('rect', { x: x + 79, y: y + 16, width: 18, height: 10, rx: 3, fill: '#d6417f' }, g); el('circle', { cx: x + 80, cy: y + 38, r: 4, fill: '#14212B' }, g); el('circle', { cx: x + 98, cy: y + 38, r: 4, fill: '#14212B' }, g); }
    const f = () => { S.sec = k; SAYFA.sokak(); }; g.addEventListener('click', f); g.addEventListener('keydown', x => { if (x.key === 'Enter') f(); });
  });
}
function fazorCiz() {
  const v = id('fzSvg'), O = [190, 165]; v.replaceChildren(); if (!s) return;
  el('circle', { cx: O[0], cy: O[1], r: 130, fill: 'none', stroke: '#E3E8ED' }, v);
  const mI = Math.max(10, ...s.Iv.map(KAR.boy), KAR.boy(s.Nv)), ok = (z, olcek, renk, kalin, ad, kes) => {
    const b = KAR.boy(z); if (b * olcek < 6) return; const x = O[0] + z[0] * olcek, y = O[1] - z[1] * olcek, a = Math.atan2(y - O[1], x - O[0]);
    el('line', { x1: O[0], y1: O[1], x2: x, y2: y, stroke: renk, 'stroke-width': kalin, 'stroke-dasharray': kes ? '6 5' : 'none' }, v); el('path', { d: `M${x} ${y} L${x - 12 * Math.cos(a - .4)} ${y - 12 * Math.sin(a - .4)} L${x - 12 * Math.cos(a + .4)} ${y - 12 * Math.sin(a + .4)}Z`, fill: renk }, v);
    el('text', { x: O[0] + (z[0] * olcek) + 20 * Math.cos(a), y: y + 20 * Math.sin(a) + 5, 'text-anchor': 'middle', style: 'font-size:13px;font-weight:600' }, v, ad);
  };
  for (let f = 0; f < 3; f++) ok(KAR.cik(s.Vv[f], s.Vv[3]), 130 / 231, '#C5CED6', 2, 'U' + (f + 1), 1);
  for (let f = 0; f < 3; f++) ok(s.Iv[f], 95 / mI, RENK[f], 4, 'I' + (f + 1)); ok(s.Nv, 95 / mI, RENK[3], 5, 'N');
}
SAYFA.sokak = () => {
  skCiz(); fazorCiz();
  const k = (ad, d, alt, c = '') => `<div class="${c}"><span>${ad}</span><b>${d}</b><small>${alt}</small></div>`, c = ILETKENLER[S.ilt], e = S.ev[S.sec];
  const top = S.ev.reduce((t, x) => t + x.kw + (x.arac ? 7.4 : 0), 0), vm = s && Math.min(...s.V.flat());
  id('skGosterge').innerHTML = s ? [0, 1, 2].map(f => k(`L${f + 1} akımı`, sayi(s.I[0][f]) + ' A', `${S.ev.filter(x => x.faz === f + 1 || !x.faz).length} ev`, s.I[0][f] > c.a ? 'kotu' : '')).join('') + k('Nötr akımı', sayi(s.N[0]) + ' A', s.N[0] < 5 ? 'dengeli' : 'dengesizlik', s.N[0] > c.a ? 'kotu' : s.N[0] > .4 * Math.max(...s.I[0]) ? 'dikkat' : '') + k('En düşük gerilim', sayi(vm) + ' V', 'sınır 207 - 253', vm < 207 ? 'kotu' : '') + k('Hat kaybı', sayi(s.kayip, 2) + ' kW', `yükün %${sayi(100 * s.kayip / top, 1)} kadarı`) : k('Gerilim', 'çöktü', 'yük bu hatta taşınamıyor', 'kotu');
  id('skIlt').value = S.ilt;
  const kw = e.kw + (e.arac ? 7.4 : 0);
  id('skPanel').innerHTML = `<h3>Ev ${S.sec + 1}</h3><div class="dugmeler">${[1, 2, 3, 0].map(f => `<button data-faz="${f}" aria-pressed="${e.faz === f}">${f ? 'L' + f : 'Üç faz'}</button>`).join('')}</div>
    <label for="skKw">Evde ne açık?<select id="skKw">${YUKLER.map(([x, ad]) => `<option value="${x}"${x === e.kw ? ' selected' : ''}>${ad}, ${sayi(x, 1)} kW</option>`).join('')}</select></label>
    <label class="secenek"><input type="checkbox" id="skArac"${e.arac ? ' checked' : ''}><span>Araç şarjda, 7,4 kW</span></label>
    <div class="elle"><b>Elle hesap</b><p>${e.faz ? `Tek faz: I ≈ P / U = ${sayi(kw * 1000)} / 230 = <b>${sayi(kw * 1000 / 230, 1)} A</b>` : `Üç faz: I ≈ P / (3 · U) = ${sayi(kw * 1000)} / 690 = <b>${sayi(kw * 1000 / 690, 1)} A</b> her fazda`}</p><p>Bir direk aralığı: R = ${sayi(c.r, 3)} × 0,035 = ${sayi(c.r * .035 * 1000, 1)} mΩ</p></div>`;
  id('skKw').onchange = x => { e.kw = +x.target.value; SAYFA.sokak(); }; id('skArac').onchange = x => { e.arac = x.target.checked; SAYFA.sokak(); };
  kontrol(); yazKayit('atolye-sokak', S);
};
id('skIlt').innerHTML = ['rose', 'pansy', 'aster', 'oxlip'].map(k => `<option value="${k}">${ILETKENLER[k].ad} (${ILETKENLER[k].tr}), ${ILETKENLER[k].mm2} mm², ${ILETKENLER[k].a} A</option>`).join('');
id('skIlt').onchange = e => { S.ilt = e.target.value; SAYFA.sokak(); };
id('skPanel').onclick = e => { const f = e.target.dataset.faz; if (f !== undefined) { S.ev[S.sec].faz = +f; SAYFA.sokak(); } };
id('skHazir').onclick = e => {
  const h = e.target.dataset.h; if (!h) return;
  if (h === 'ilk') S.ev = kopyala(ILK);
  if (h === 'l1') S.ev.forEach(x => { x.faz = 1; });
  if (h === 'uc') S.ev.forEach(x => { x.faz = 0; });
  if (h === 'arac') { const v = !S.ev.every(x => x.arac); S.ev.forEach(x => { x.arac = v; }); }
  if (h === 'denge') { const t = [0, 0, 0]; S.ev.map((x, i) => [x.kw + (x.arac ? 7.4 : 0), i]).sort((a, b) => b[0] - a[0]).forEach(([kw, i]) => { const f = t.indexOf(Math.min(...t)); t[f] += kw; S.ev[i].faz = f + 1; }); }
  SAYFA.sokak();
};
}
