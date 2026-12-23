/* Ev: hangi cihaz ne zaman çalışıyor, fatura hangi tarifede ne tutuyor. */
// EPDK, 4 Nisan 2026'dan beri geçerli mesken tarifesi, kuruş/kWh, vergisiz
const TARIFE = { dusuk: 49.4065, yuksek: 189.5808, sinir: 8, gunduz: 195.0640, puant: 374.7551, gece: 51.3656, dagitim: 242.4900 };
const BTV = .05, KDV = .10;                              // BTV yalnız enerji bedelinden, KDV hepsinden
const bant = h => (h >= 6 && h < 17 ? 'gunduz' : h >= 17 && h < 22 ? 'puant' : 'gece');
const AMPUL = { led: { ad: 'LED', w: 8 }, halojen: { ad: 'Halojen', w: 53 }, akkor: { ad: 'Akkor', w: 60 } };   // üçü de yaklaşık 800 lümen
// VARSAYIM: güç (W), başlama saati, günde kaç saat. kayar: saati seçilebilir
const ALET = [
  { k: 'isik', ad: 'Aydınlatma', w: 0, bas: 18, sure: 5, x: 40, y: 140 }, { k: 'tv', ad: 'TV, modem', w: 100, bas: 18, sure: 5, x: 200, y: 140 },
  { k: 'klima', ad: 'Klima', w: 1000, bas: 19, sure: 4, x: 360, y: 140 }, { k: 'buz', ad: 'Buzdolabı', w: 35, bas: 0, sure: 24, x: 40, y: 230 },
  { k: 'firin', ad: 'Fırın', w: 2200, bas: 19, sure: .6, x: 200, y: 230 }, { k: 'su', ad: 'Kettle, ütü', w: 2000, bas: 8, sure: .3, x: 360, y: 230 },
  { k: 'camasir', ad: 'Çamaşır mak.', w: 1000, sure: .6, kayar: 1, x: 40, y: 320 }, { k: 'bulasik', ad: 'Bulaşık mak.', w: 1000, sure: .9, kayar: 1, x: 200, y: 320 },
  { k: 'sofben', ad: 'Termosifon', w: 2000, sure: 1.5, kayar: 1, x: 360, y: 320 }, { k: 'arac', ad: 'Araç şarjı', w: 7400, sure: .9, kayar: 1, x: 542, y: 320 },
];
const KAYDIR = { gunduz: 11, puant: 19, gece: 23 };
/** 24 saatlik kWh dizisi (cihaz başına) */
function evProfil(d) {
  return ALET.filter(a => d.acik.includes(a.k)).map(a => {
    const w = a.k === 'isik' ? d.ampul * AMPUL[d.tip].w : a.w, bas = a.kayar ? KAYDIR[d.zaman] : a.bas, y = Array(24).fill(0);
    for (let t = 0; t < a.sure - 1e-9; t++) y[(bas + t) % 24] += w / 1000 * Math.min(1, a.sure - t);
    return { ...a, w, bas, y };
  });
}
/** Aylık fatura, TL. tur: 'tek' ya da 'uc'. bantlar: { gunduz, puant, gece } kWh/ay */
function fatura(bantlar, tur) {
  const top = bantlar.gunduz + bantlar.puant + bantlar.gece, dusuk = Math.min(top, TARIFE.sinir * 30);
  const enerji = (tur === 'tek' ? dusuk * TARIFE.dusuk + (top - dusuk) * TARIFE.yuksek : bantlar.gunduz * TARIFE.gunduz + bantlar.puant * TARIFE.puant + bantlar.gece * TARIFE.gece) / 100;
  const dagitim = top * TARIFE.dagitim / 100, btv = enerji * BTV, kdv = (enerji + dagitim + btv) * KDV;
  return { enerji, dagitim, btv, kdv, toplam: enerji + dagitim + btv + kdv };
}
function evBant(d) { const b = { gunduz: 0, puant: 0, gece: 0 }; for (const a of evProfil(d)) a.y.forEach((x, h) => { b[bant(h)] += x * 30; }); return b; }
if (typeof module !== 'undefined') module.exports = { fatura, evBant, evProfil, TARIFE };

if (typeof document !== 'undefined') {
const E = { acik: ['isik', 'tv', 'buz', 'firin', 'su', 'camasir', 'bulasik'], ampul: 10, tip: 'led', zaman: 'puant', tarife: 'tek', faz: 1, ulke: 'HU', ...oku('atolye-ev', {}) };
const kontrol = gorevler('evGorev', 'atolye-ev-gorev', [
  { soru: 'LED ampulleri akkor yap. Fatura ne kadar arttı?', kontrol: () => E.tip === 'akkor' && E.acik.includes('isik'), neden: 'Akkor ampul aynı ışık için yaklaşık 7,5 kat güç çeker, gerisi ısıdır. Tüketim günde 8 kWh üstüne çıkarsa eklenen her kWh yüksek kademeden ücretlenir.' },
  { soru: 'Araç şarjını aç, geceye al ve üç zamanlı tarifenin tek zamanlıdan ucuz olduğu bir düzen bul.', kontrol: () => { const b = evBant(E); return E.acik.includes('arac') && E.zaman === 'gece' && fatura(b, 'uc').toplam < fatura(b, 'tek').toplam; }, neden: 'Üç zamanlı tarifede gece enerjisi ucuz, 17-22 arası çok pahalıdır. Tüketimin çoğunu geceye alabilirsen kazandırır. Alamazsan tek zamanlı, düşük kademesi yüzünden daha ucuz kalır.' },
  { soru: 'Tek fazda ana sigortayı aşır, sonra üç faza geçerek kurtar.', kontrol: () => { const a = akim(); if (E.faz === 1 && a.en > a.sinir) E.asti = true; return E.asti && E.faz === 3 && a.en <= a.sinir; }, neden: 'Üç fazlı bağlantıda cihazlar fazlara paylaştırılır, araç şarjı üçüne birden bölünür. Aynı ev, faz başına daha az akım çeker.' },
]);
function akim() {                                        // aynı anda çalışan cihazların faz akımı
  const L = evProfil(E); let en = 0, saat = 0;
  for (let h = 0; h < 24; h++) {
    const f = [0, 0, 0];
    L.filter(a => a.y[h] > 0).sort((a, b) => b.w - a.w).forEach(a => { if (E.faz === 3 && a.k === 'arac') f.forEach((_, i) => { f[i] += a.w / 3 / 230; }); else f[E.faz === 3 ? f.indexOf(Math.min(...f)) : 0] += a.w / 230; });
    if (Math.max(...f) > en) { en = Math.max(...f); saat = h; }
  }
  return { en, saat, sinir: E.faz === 3 ? 25 : 40 };
}
function evCiz() {
  const v = id('evSvg'); v.replaceChildren(); const L = evProfil(E);
  el('path', { d: 'M10 112 L273 18 L536 112Z', fill: '#7C8C99' }, v); el('rect', { x: 28, y: 112, width: 490, height: 276, fill: '#F3F5F7', stroke: '#7C8C99', 'stroke-width': 3 }, v);
  el('path', { d: 'M530 292 H700 V388 H530Z', fill: '#fff', stroke: '#C5CED6', 'stroke-width': 2 }, v);
  for (const a of ALET) {
    const on = L.find(x => x.k === a.k), g = el('g', { class: 'hit', tabindex: 0, role: 'switch', 'aria-checked': !!on, 'aria-label': a.ad }, v), w = a.k === 'isik' ? E.ampul * AMPUL[E.tip].w : a.w;
    el('rect', { x: a.x, y: a.y - 14, width: 146, height: 76, rx: 6, class: 'cip', style: `fill:${on ? '#FFF1C2' : '#fff'};stroke:${on ? '#D98E04' : '#C5CED6'}` }, g);
    el('circle', { cx: a.x + 128, cy: a.y + 4, r: 7, fill: on ? '#2E8B57' : '#C5CED6' }, g);
    el('text', { x: a.x + 12, y: a.y + 9, style: 'font-weight:600' }, g, a.ad); el('text', { x: a.x + 12, y: a.y + 29, style: 'font-size:13px;fill:#4C5C69' }, g, `${sayi(w)} W`);
    el('text', { x: a.x + 12, y: a.y + 48, style: 'font-size:13px;fill:#4C5C69' }, g, on ? `ayda ${sayi(on.y.reduce((x, y) => x + y, 0) * 30)} kWh` : 'kapalı');
    const f = () => { E.acik = on ? E.acik.filter(k => k !== a.k) : [...E.acik, a.k]; SAYFA.ev(); }; g.addEventListener('click', f); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } });
  }
}
SAYFA.ev = () => {
  evCiz(); const b = evBant(E), top = b.gunduz + b.puant + b.gece, t = fatura(b, 'tek'), u = fatura(b, 'uc'), f = E.tarife === 'tek' ? t : u, a = akim(), tl = x => sayi(x) + ' TL';
  for (const [k, d] of [['tip', E.tip], ['zaman', E.zaman], ['tarife', E.tarife], ['evfaz', String(E.faz)]]) document.querySelectorAll(`[data-${k}]`).forEach(x => x.setAttribute('aria-pressed', x.dataset[k] === d));
  id('evAmpul').value = E.ampul; id('evAmpulD').textContent = E.ampul + ' adet'; id('evUlke').value = E.ulke;
  const k = (ad, d, alt, c = '') => `<div class="${c}"><span>${ad}</span><b>${d}</b><small>${alt}</small></div>`;
  id('evGosterge').innerHTML = k('Aylık tüketim', sayi(top) + ' kWh', `günde ${sayi(top / 30, 1)} kWh`) + k('Aylık fatura', tl(f.toplam), E.tarife === 'tek' ? 'tek zamanlı' : 'üç zamanlı') + k('kWh başına', top ? sayi(f.toplam / top, 2) + ' TL' : '-', 'vergiler dahil') + k('Diğer tarifede', tl(E.tarife === 'tek' ? u.toplam : t.toplam), (E.tarife === 'tek' ? u : t).toplam < f.toplam ? 'daha ucuz' : 'daha pahalı', (E.tarife === 'tek' ? u : t).toplam < f.toplam - 1 ? 'dikkat' : '') +
    k('En yüksek akım', sayi(a.en, 1) + ' A', `saat ${saatYaz(a.saat)}, sınır ${a.sinir} A`, a.en > a.sinir ? 'kotu' : '') + k('Yıllık', sayi(top * 12) + ' kWh', top * 12 > 3000 ? 'son kaynak tarifesi sınırı aşıldı' : 'sınır 3.000 kWh', top * 12 > 3000 ? 'dikkat' : '');
  const sat = (ad, x, y) => `<tr><td>${ad}</td><td>${x}</td><td>${y}</td></tr>`, dus = Math.min(top, 240);
  id('evFatura').innerHTML = '<thead><tr><th></th><th>Tek zamanlı</th><th>Üç zamanlı</th></tr></thead><tbody>' + sat('Enerji', tl(t.enerji), tl(u.enerji)) + sat('Dağıtım bedeli', tl(t.dagitim), tl(u.dagitim)) + sat('Elektrik tüketim vergisi %5', tl(t.btv), tl(u.btv)) + sat('KDV %10', tl(t.kdv), tl(u.kdv)) + sat('Ödenecek', `<b>${tl(t.toplam)}</b>`, `<b>${tl(u.toplam)}</b>`) + '</tbody>';
  id('evElle').innerHTML = `<b>Elle hesap</b><p>Tek zamanlı: ${sayi(dus)} kWh × 0,494 + ${sayi(top - dus)} kWh × 1,896 = ${sayi(t.enerji)} TL</p><p>Üç zamanlı: gündüz ${sayi(b.gunduz)} × 1,951 + puant ${sayi(b.puant)} × 3,748 + gece ${sayi(b.gece)} × 0,514 = ${sayi(u.enerji)} TL</p><p>Dağıtım: ${sayi(top)} × 2,425 = ${sayi(t.dagitim)} TL. Tüketim vergisi yalnız enerjiden, KDV hepsinin toplamından alınır.</p>`;
  const tipler = Object.keys(AMPUL).map(tip => { const d = { ...E, tip, acik: [...new Set([...E.acik, 'isik'])] }; return [AMPUL[tip].ad, AMPUL[tip].w, fatura(evBant(d), E.tarife).toplam, E.ampul * AMPUL[tip].w * 5 * 30 / 1000]; }), enT = Math.max(...tipler.map(x => x[2]));
  id('evLed').innerHTML = tipler.map(x => `<div class="bar"><span>${x[0]}, ${x[1]} W</span><i style="width:${100 * x[2] / enT}%"></i><b>${tl(x[2])}</b></div>`).join('') + `<p class="sonuc">LED, akkora göre ayda ${sayi(tipler[2][3] - tipler[0][3])} kWh ve ${sayi(tipler[2][2] - tipler[0][2])} TL kazandırıyor.</p>`;
  const L = evProfil(E), saat = Array.from({ length: 25 }, (_, i) => i), y = saat.map(h => L.reduce((s, x) => s + x.y[h % 24], 0)), fy = saat.map(h => (E.tarife === 'tek' ? (top / 30 > 8 ? TARIFE.yuksek : TARIFE.dusuk) : TARIFE[bant(h % 24)]) / 100);
  grafikCiz(id('evGraf'), { saat, seri: [{ ad: 'Tüketim, kWh', y, renk: '#257de0', basamak: 1 }], kapsa: [0], basamak: 1, basamakIpucu: 2 });
  grafikCiz(id('evGrafF'), { saat, seri: [{ ad: 'Enerji, TL/kWh', y: fy, renk: '#D98E04', basamak: 1 }], kapsa: [0, 4], basamak: 1, basamakIpucu: 2 });
  const x = ULKELER[E.ulke], tr = ULKELER.TR; id('evUlkeSonuc').innerHTML = `Aynı ${sayi(top)} kWh: Türkiye ortalamasıyla <b>${sayi(top * tr.ev)} €</b>, ${x.ad} ortalamasıyla <b>${sayi(top * x.ev)} €</b>. ${x.ad} elektriği ${sayi(x.karbon / 1000 * top)} kg, Türkiye elektriği ${sayi(tr.karbon / 1000 * top)} kg CO₂ demek.`;
  kontrol(); yazKayit('atolye-ev', E);
};
id('evUlke').innerHTML = Object.entries(ULKELER).filter(([k, u]) => u.ev && k !== 'TR').sort((a, b) => a[1].ad.localeCompare(b[1].ad, 'tr')).map(([k, u]) => `<option value="${k}">${u.ad}, ${sayi(u.ev, 3)} €/kWh</option>`).join('');
id('evUlke').onchange = e => { E.ulke = e.target.value; SAYFA.ev(); };
id('evAmpul').oninput = e => { E.ampul = +e.target.value; SAYFA.ev(); };
id('evAyar').onclick = e => { const d = e.target.dataset; if (d.tip) E.tip = d.tip; else if (d.zaman) E.zaman = d.zaman; else if (d.tarife) E.tarife = d.tarife; else if (d.evfaz) E.faz = +d.evfaz; else return; SAYFA.ev(); };
}
