/* Tezgâh: şebekeyi kendin çiz. Bara 0 her zaman şebeke bağlantısıdır (salınım barası).
 * Hat uzunluğu ekrandaki mesafeden gelir: barayı taşıyınca R ve X de değişir. */
{
const KM = 0.04;                                         // 1 çizim birimi = 40 m
const GEN = 900, YUK = 480;
const B = (ad, x, y, p = 0, q = 0, g = 0) => ({ ad, x, y, p, q, g });   // MW, MVAr, üretim MW
const H = (i, j, acik = false, ilt = 'pigeon') => ({ i, j, acik, ilt });
const SABLON = {
  radyal: { ad: 'Radyal', b: [B('Şebeke', 70, 240), B('A', 250, 240, 3, 1), B('B', 430, 240, 3, 1), B('C', 610, 240, 3, 1), B('D', 790, 240, 3, 1)], h: [H(0, 1), H(1, 2), H(2, 3), H(3, 4)],
    not: 'Tek yol var. Bir hat açılırsa arkasındaki herkes karanlıkta kalır. En uçtaki bara en düşük gerilimi görür.' },
  halka: { ad: 'Halka', b: [B('Şebeke', 80, 240), B('A', 300, 100, 3, 1), B('B', 600, 100, 3, 1), B('C', 600, 380, 3, 1), B('D', 300, 380, 3, 1)], h: [H(0, 1), H(1, 2), H(2, 3), H(3, 4), H(4, 0)],
    not: 'Her baraya iki yoldan gidiliyor. Bir hat açılınca kimse kesilmez, kayıp da azalır. Bedeli: kısa devre akımı büyür, koruma zorlaşır.' },
  acikHalka: { ad: 'Açık halka', b: [B('Şebeke', 80, 240), B('A', 300, 100, 3, 1), B('B', 600, 100, 3, 1), B('C', 600, 380, 3, 1), B('D', 300, 380, 3, 1)], h: [H(0, 1), H(1, 2), H(2, 3, true), H(3, 4), H(4, 0)],
    not: 'Halka kurulur, bir hat normalde açık tutulur. Dağıtımda en yaygın düzen budur: radyal kadar basit korunur, arızada açık hat kapatılıp besleme sürer.' },
  dagitik: { ad: 'Dağıtık üretim', b: [B('Şebeke', 70, 240), B('A', 250, 240, 3, 1), B('B', 430, 240, 3, 1), B('GES', 610, 130, 1, .3, 5), B('RES', 790, 350, 1, .3, 6)], h: [H(0, 1), H(1, 2), H(2, 3), H(2, 4)],
    not: 'Üretim tüketimin yanında. Güç uzaktan gelmediği için kayıp düşer. Üretim yükü aşarsa akış tersine döner ve üretim barasında gerilim yükselir.' },
  dal: { ad: 'Dal budak', b: [B('Şebeke', 70, 240), B('A', 260, 240, 1, .3), B('B', 450, 240, 1, .3), B('C', 640, 240, 2, .6), B('A1', 330, 90, 2, .6), B('B1', 520, 400, 3, 1), B('C1', 810, 130, 2, .6)], h: [H(0, 1), H(1, 2), H(2, 3), H(1, 4), H(2, 5), H(3, 6)],
    not: 'Ana hattan kollar ayrılır, kırsal şebekelerde görülür. Ana hattın ilk parçası herkesin akımını taşır.' },
};
let T = oku('atolye-tezgah', null) || { sablon: 'radyal', vn: 34.5, sk: 500, ...kopyala({ b: SABLON.radyal.b, h: SABLON.radyal.h }) };
let arac = 'sec', secili = ['bara', 1], cekilen = null, gecmis = [], adim = 0, izle = [], S, matris = 'y', tasinan = null;

const km = h => Math.max(0.1, Math.hypot(T.b[h.i].x - T.b[h.j].x, T.b[h.i].y - T.b[h.j].y) * KM);
const hatlar = () => T.h.map(h => { const c = ILETKENLER[h.ilt], L = km(h); return { i: h.i, j: h.j, r: c.r * L, x: X_KM * L, imax: c.a }; });
const acik = () => new Set(T.h.map((h, k) => (h.acik ? k : -1)).filter(k => k >= 0));
const yukler_ = () => T.b.map(b => ({ p: (b.p - b.g) * 1000, q: b.q * 1000, tuketim: b.p * 1000, ev: 0 }));
function coz() { izle = []; S = gucAkisi(hatlar(), yukler_(), acik(), { vbaz: T.vn, izle }); adim = Math.min(adim, izle.length - 1); }
const kaynak = () => T.h.reduce((t, h, k) => t + (h.i === 0 ? S.hat[k].p : h.j === 0 ? -S.hat[k].p + S.hat[k].kayip : 0), 0);
function hatirla() { gecmis.push(JSON.stringify({ b: T.b, h: T.h })); if (gecmis.length > 60) gecmis.shift(); }
function degisti() { coz(); ciz(); yazKayit('atolye-tezgah', T); }

function ciz() {
  const s = id('tzSvg'); s.replaceChildren();
  for (let x = 0; x <= GEN; x += 50) el('line', { x1: x, x2: x, y1: 0, y2: YUK, stroke: '#EEF1F4' }, s);
  for (let y = 0; y <= YUK; y += 50) el('line', { x1: 0, x2: GEN, y1: y, y2: y, stroke: '#EEF1F4' }, s);
  el('line', { x1: 20, x2: 145, y1: 464, y2: 464, stroke: '#4C5C69', 'stroke-width': 3 }, s); el('text', { x: 20, y: 456, class: 'ger' }, s, '5 km');
  T.h.forEach((h, k) => {
    const a = T.b[h.i], b = T.b[h.j], c = S.hat[k], can = S.yakinsadi && !h.acik && S.enerjili[h.i];
    const g = el('g', { class: 'hit' + (secili[0] === 'hat' && secili[1] === k ? ' sec' : ''), tabindex: 0, role: 'button', 'aria-label': `Hat ${k + 1}` }, s);
    el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'ln' + (h.acik ? ' acik' : can ? '' : ' olu'), style: can ? `stroke:${yukRengi(c.yuzde)};stroke-width:${4 + ILETKENLER[h.ilt].mm2 / 30}` : '' }, g);
    if (can && Math.abs(c.p) > 5) {                      // güç yönü oku
      const y = Math.sign(c.p), dx = (b.x - a.x) * y, dy = (b.y - a.y) * y, u = Math.hypot(dx, dy) || 1, ox = a.x + (b.x - a.x) * .28, oy = a.y + (b.y - a.y) * .28;
      el('path', { d: `M${ox + dx / u * 11} ${oy + dy / u * 11} L${ox - dx / u * 7 - dy / u * 9} ${oy - dy / u * 7 + dx / u * 9} L${ox - dx / u * 7 + dy / u * 9} ${oy - dy / u * 7 - dx / u * 9}Z`, fill: '#14212B' }, g);
    }
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'hh' }, g);
    el('circle', { cx: mx, cy: my, r: 13, class: 'cip' }, g); el('text', { x: mx, y: my + 4.5, class: 'num' }, g, k + 1);
    el('text', { x: mx, y: my - 20, class: 'ger', 'text-anchor': 'middle' }, g, h.acik ? 'açık' : can ? `${sayi(Math.abs(c.p) / 1000, 2)} MW, %${sayi(c.yuzde)}` : 'enerjisiz');
    g.addEventListener('pointerdown', e => { e.stopPropagation(); if (arac === 'sil') { hatirla(); T.h.splice(k, 1); secili = ['bara', 0]; degisti(); } else { secili = ['hat', k]; ciz(); } });
    g.addEventListener('keydown', e => { if (e.key === 'Enter') { secili = ['hat', k]; ciz(); } });
  });
  T.b.forEach((b, i) => {
    const can = S.yakinsadi && S.enerjili[i], v = S.V[i], kotu = !can || v < .95 || v > 1.05;
    const g = el('g', { class: 'hit tzb' + (secili[0] === 'bara' && secili[1] === i ? ' sec' : ''), tabindex: 0, role: 'button', 'aria-label': `Bara ${b.ad}` }, s);
    if (cekilen === i) el('circle', { cx: b.x, cy: b.y, r: 30, fill: '#1D5FD1', opacity: .2 }, g);
    if (i === 0) { el('circle', { cx: b.x - 34, cy: b.y, r: 18, fill: '#fff', stroke: '#14212B', 'stroke-width': 2.5 }, g); el('path', { d: `M${b.x - 45} ${b.y} q5.5 -12 11 0 q5.5 12 11 0`, fill: 'none', stroke: '#14212B', 'stroke-width': 2.5 }, g); el('line', { x1: b.x - 16, x2: b.x, y1: b.y, y2: b.y, stroke: '#14212B', 'stroke-width': 3 }, g); }
    if (b.p || b.q) { el('line', { x1: b.x, x2: b.x, y1: b.y + 20, y2: b.y + 38, stroke: '#4C5C69', 'stroke-width': 3 }, g); el('path', { d: `M${b.x - 9} ${b.y + 36} h18 l-9 15z`, fill: '#4C5C69' }, g); el('text', { x: b.x, y: b.y + 66, class: 'ger', 'text-anchor': 'middle' }, g, `${sayi(b.p, 1)} MW`); }
    if (b.g) { el('line', { x1: b.x, x2: b.x, y1: b.y - 20, y2: b.y - 58, stroke: '#2E8B57', 'stroke-width': 3 }, g); el('circle', { cx: b.x, cy: b.y - 72, r: 15, fill: '#fff', stroke: '#2E8B57', 'stroke-width': 3 }, g); el('text', { x: b.x, y: b.y - 67, class: 'num' }, g, 'G'); el('text', { x: b.x + 21, y: b.y - 67, class: 'ger' }, g, `${sayi(b.g, 1)} MW`); }
    el('rect', { x: b.x - 6, y: b.y - 22, width: 12, height: 44, rx: 3, class: 'bara' + (kotu ? ' kotu' : '') }, g);
    el('text', { x: b.x + 12, y: b.y + 20, class: 'ad', style: 'font-size:15px' }, g, b.ad);
    el('text', { x: b.x + 12, y: b.y + 36, class: 'ger' + (kotu ? ' kotu' : '') }, g, can ? sayi(v, 3) + ' pu' : 'enerjisiz');
    el('rect', { x: b.x - 26, y: b.y - 30, width: 52, height: 62, fill: 'transparent' }, g);
    g.addEventListener('pointerdown', e => { e.stopPropagation(); baraDokun(i, e); });
    g.addEventListener('keydown', e => { if (e.key === 'Enter') baraDokun(i); });
  });
  panel(); gosterge(); nr(); kontrol();
}
const nokta = e => { const r = id('tzSvg').getBoundingClientRect(); return [(e.clientX - r.left) / r.width * GEN, (e.clientY - r.top) / r.height * YUK]; };
function baraDokun(i, e) {
  if (arac === 'hat') {
    if (cekilen === null) cekilen = i;
    else { if (cekilen !== i) { hatirla(); T.h.push(H(cekilen, i)); secili = ['hat', T.h.length - 1]; } cekilen = null; }
    return degisti();
  }
  if (arac === 'sil') { if (i) { hatirla(); T.b.splice(i, 1); T.h = T.h.filter(h => h.i !== i && h.j !== i).map(h => ({ ...h, i: h.i - (h.i > i), j: h.j - (h.j > i) })); secili = ['bara', 0]; degisti(); } return; }
  secili = ['bara', i]; if (e) { tasinan = { i, ilk: true }; } ciz();
}
id('tzSvg').addEventListener('pointerdown', e => {
  if (arac !== 'bara') return;
  const [x, y] = nokta(e); hatirla(); T.b.push(B('B' + T.b.length, Math.round(x), Math.round(y), 2, .6)); secili = ['bara', T.b.length - 1]; degisti();
});
addEventListener('pointermove', e => {
  if (!tasinan) return;
  const [x, y] = nokta(e), b = T.b[tasinan.i];
  if (tasinan.ilk) { if (Math.hypot(x - b.x, y - b.y) < 6) return; hatirla(); tasinan.ilk = false; }
  b.x = Math.round(Math.min(GEN - 60, Math.max(56, x))); b.y = Math.round(Math.min(YUK - 70, Math.max(40, y))); degisti();
});
addEventListener('pointerup', () => { tasinan = null; });

const kaydir = (kid, ad, deger, birim, min, max, ad2) => `<label class="kayar" for="${kid}"><span>${ad}<b id="${kid}D">${sayi(deger, 1)} ${birim}</b></span><input id="${kid}" type="range" min="${min}" max="${max}" step="${ad2}" value="${deger}"></label>`;
let sonPanel = '';
function panel() {
  const [tur, k] = secili, p = id('tzPanel'), sat = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
  if (tur === 'hat' && T.h[k]) {
    const h = T.h[k], c = ILETKENLER[h.ilt], L = km(h), f = S.hat[k], can = S.yakinsadi && !h.acik && S.enerjili[h.i], sva = Math.hypot(f.p, f.q);
    const vl = S.V[h.i] * T.vn, R = c.r * L, X = X_KM * L;
    p.innerHTML = `<h3>Hat ${k + 1}: ${kacir(T.b[h.i].ad)} - ${kacir(T.b[h.j].ad)}</h3>
      <label for="tzIlt">İletken<select id="tzIlt">${Object.entries(ILETKENLER).map(([kod, i]) => `<option value="${kod}"${kod === h.ilt ? ' selected' : ''}>${i.ad} (${i.tr}), ${i.mm2} mm²</option>`).join('')}</select></label>
      <button id="tzAc" class="ana">${h.acik ? 'Hattı kapat (devreye al)' : 'Hattı aç (devreden çıkar)'}</button>
      <div class="elle"><b>Elle hesap</b><p>Uzunluk ${sayi(L, 1)} km<br>R = ${sayi(c.r, 3)} × ${sayi(L, 1)} = ${sayi(R, 2)} Ω<br>X = 0,35 × ${sayi(L, 1)} = ${sayi(X, 2)} Ω</p>` + (can ?
      `<p>S = √(P² + Q²) = √(${sayi(Math.abs(f.p) / 1000, 2)}² + ${sayi(Math.abs(f.q) / 1000, 2)}²) = ${sayi(sva / 1000, 2)} MVA</p><p>I = S / (√3 · U) = ${sayi(sva / 1000, 2)} / (1,732 × ${sayi(vl, 1)}) = <b>${sayi(f.a)} A</b>, sınır ${c.a} A</p><p>Kayıp = 3 · I² · R = 3 × ${sayi(f.a)}² × ${sayi(R, 2)} = <b>${sayi(f.kayip, 1)} kW</b></p><p>ΔU ≈ (P·R + Q·X) / U = <b>${sayi((f.p * R + f.q * X) / 1000 / vl, 2)} kV</b> (%${sayi((f.p * R + f.q * X) / 1000 / vl / vl * 100, 1)})</p>` : '<p>Bu hatta akım yok.</p>') + '</div>';
    id('tzIlt').onchange = e => { hatirla(); h.ilt = e.target.value; degisti(); };
    id('tzAc').onclick = () => { hatirla(); h.acik = !h.acik; degisti(); };
    sonPanel = ''; return;
  }
  const i = T.b[k] ? k : 0, b = T.b[i], can = S.yakinsadi && S.enerjili[i];
  const sonuc = `<table>${sat('Gerilim', can ? `${sayi(S.V[i], 4)} pu = ${sayi(S.V[i] * T.vn, 2)} kV` : 'enerjisiz')}${sat('Açı', can ? sayi(S.A[i] * 180 / Math.PI, 2) + '°' : '-')}${sat('3 faz kısa devre', can ? sayi(kisaDevre(hatlar(), T.b.length, acik(), i, T.vn, T.sk), 2) + ' kA' : '-')}${i ? '' : sat('Şebekeden çekilen', sayi(kaynak() / 1000, 2) + ' MW')}</table>`;
  if (sonPanel === 'b' + i && id('tzSonuc')) { id('tzSonuc').innerHTML = sonuc; return; }    // kaydırırken kutu yeniden kurulmasın
  sonPanel = 'b' + i;
  p.innerHTML = `<label for="tzAd">Bara adı<input id="tzAd" type="text" maxlength="12" value="${kacir(b.ad)}"></label>` + (i ? kaydir('tzP', 'Yük P', b.p, 'MW', 0, 15, .5) + kaydir('tzQ', 'Yük Q', b.q, 'MVAr', 0, 8, .1) + kaydir('tzG', 'Üretim', b.g, 'MW', 0, 20, .5) : '<p class="not">Bu bara büyük şebekeye bağlıdır. Gerilimi 1,0 pu ve açısı 0° sabittir; eksik gücü o tamamlar. Hesapta adı salınım barasıdır (slack).</p>') + `<div id="tzSonuc">${sonuc}</div>`;
  id('tzAd').onchange = e => { b.ad = e.target.value || 'Bara'; degisti(); };
  if (i) for (const [kid, alan, bir] of [['tzP', 'p', 'MW'], ['tzQ', 'q', 'MVAr'], ['tzG', 'g', 'MW']]) {
    id(kid).onpointerdown = hatirla;
    id(kid).oninput = e => { b[alan] = +e.target.value; id(kid + 'D').textContent = `${sayi(b[alan], 1)} ${bir}`; degisti(); };
  }
}
function gosterge() {
  const k = (ad, d, alt, c = '') => `<div class="${c}"><span>${ad}</span><b>${d}</b><small>${alt}</small></div>`, cok = !S.yakinsadi;
  const kar = S.enerjili.filter(e => !e).length, yuk = T.b.reduce((t, b, i) => t + (S.enerjili[i] ? b.p : 0), 0);
  id('tzGosterge').innerHTML = k('Toplam yük', sayi(yuk, 1) + ' MW', `üretim ${sayi(T.b.reduce((t, b) => t + b.g, 0), 1)} MW`) + k('Kayıp', cok ? '-' : sayi(S.kayip) + ' kW', cok || !yuk ? '' : `yükün %${sayi(S.kayip / 10 / yuk, 2)} kadarı`) +
    k('En düşük gerilim', cok ? 'çöktü' : sayi(S.vmin, 3) + ' pu', cok ? 'çözüm yok' : kacir(T.b[S.enDusuk].ad), cok || S.vmin < .95 ? 'kotu' : '') + k('En yüksek gerilim', cok ? '-' : sayi(S.vmax, 3) + ' pu', 'hedef 0,95 - 1,05', S.vmax > 1.05 ? 'kotu' : '') +
    k('En dolu hat', cok || !T.h.length ? '-' : '%' + sayi(S.yuklenme), 'akım / sınır', S.yuklenme > 100 ? 'kotu' : '') + k('Şebeke tipi', kar ? kar + ' bara karanlık' : S.halka > 0 ? 'Halkalı' : 'Radyal', `${T.b.length} bara, ${T.h.length} hat`, kar ? 'kotu' : '');
  document.querySelectorAll('[data-arac]').forEach(b => b.setAttribute('aria-pressed', b.dataset.arac === arac));
  document.querySelectorAll('[data-sablon]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sablon === T.sablon));
  id('tzNot').textContent = arac === 'hat' ? (cekilen === null ? 'Hattın başlayacağı baraya dokun.' : `${T.b[cekilen].ad} seçildi. Şimdi bağlanacağı baraya dokun.`) : arac === 'bara' ? 'Boş bir yere dokun, yeni bara oraya gelir.' : arac === 'sil' ? 'Silmek istediğin baraya ya da hatta dokun.' : SABLON[T.sablon]?.not || '';
  id('tzGeri').disabled = !gecmis.length; id('tzVn').value = T.vn; id('tzSk').value = T.sk;
}

/* Newton-Raphson'ı adım adım göster */
function nr() {
  const n = izle.length, d = izle[adim], m = d.bara.length, ad = i => kacir(T.b[i].ad), enB = Math.max(0, ...d.fark.map(Math.abs)) * SBAZ;
  id('nrAdim').textContent = `Adım ${adim} / ${n - 1}`; id('nrGeri').disabled = adim === 0; id('nrIleri').disabled = adim >= n - 1;
  id('nrYazi').textContent = adim === 0 ? `Başlangıç tahmini: bütün gerilimler 1,0 pu, açılar 0°. Bu tahminle baralardan geçmesi gereken güç ile hesaplanan güç arasında en çok ${sayi(enB, 2)} MW fark var. Jacobian matrisi bu farkı gerilim ve açı düzeltmesine çevirir.`
    : adim < n - 1 ? `Gerilimler ve açılar düzeltildi, güçler yeniden hesaplandı. En büyük fark ${enB > .01 ? sayi(enB, 3) + ' MW' : sayi(enB * 1e6, 1) + ' W'} oldu. Her adımda fark yaklaşık karesi kadar küçülür.`
    : S.yakinsadi ? 'Fark sıfır sayılacak kadar küçük: çözüm yakınsadı. Haritada gördüğün gerilimler bunlar.' : 'Fark küçülmüyor: gerilim çöktü, bu yükü bu şebeke taşıyamaz.';
  id('nrTablo').innerHTML = '<thead><tr><th>Bara</th><th>V (pu)</th><th>Açı (°)</th><th>İstenen P (MW)</th><th>Hesaplanan P</th><th>ΔP (MW)</th><th>ΔQ (MVAr)</th></tr></thead><tbody>' + d.bara.map((i, r) => `<tr><td>${ad(i)}</td><td>${sayi(d.V[i], 5)}</td><td>${sayi(d.A[i] * 180 / Math.PI, 3)}</td><td>${sayi(T.b[i].g - T.b[i].p, 2)}</td><td>${sayi(d.P[i] * SBAZ, 4)}</td><td>${sayi(d.fark[r] * SBAZ, 5)}</td><td>${sayi(d.fark[r + m] * SBAZ, 5)}</td></tr>`).join('') + '</tbody>';
  document.querySelectorAll('[data-matris]').forEach(b => b.setAttribute('aria-pressed', b.dataset.matris === matris));
  let h;
  if (T.b.length > 9) h = '<p class="not">Matrisler 9 baraya kadar gösterilir.</p>';
  else if (matris === 'y') {
    const say = (g, b) => (g || b ? `${sayi(g, 1)} ${b < 0 ? '−' : '+'} j${sayi(Math.abs(b), 1)}` : '0');
    h = `<table class="matris"><tr><th>Y (pu)</th>${T.b.map((_, i) => `<th>${ad(i)}</th>`).join('')}</tr>${T.b.map((_, i) => `<tr><th>${ad(i)}</th>${T.b.map((_, j) => `<td>${say(S.G[i][j], S.B[i][j])}</td>`).join('')}</tr>`).join('')}</table>`;
  } else if (!d.J) h = '<p class="not">Son adımda yeni Jacobian kurulmaz, çünkü düzeltilecek fark kalmadı. Bir adım geri git.</p>';
  else { const bas = [...d.bara.map(i => 'δ ' + ad(i)), ...d.bara.map(i => 'V ' + ad(i))], sol = [...d.bara.map(i => 'P ' + ad(i)), ...d.bara.map(i => 'Q ' + ad(i))]; h = `<table class="matris"><tr><th>J</th>${bas.map(x => `<th>${x}</th>`).join('')}</tr>${d.J.map((s, r) => `<tr><th>${sol[r]}</th>${s.map(x => `<td>${x ? sayi(x, 2) : '0'}</td>`).join('')}</tr>`).join('')}</table>`; }
  id('nrMatris').innerHTML = h;
  id('nrMatrisNot').textContent = matris === 'y' ? 'Y matrisi şebekenin haritasıdır: iki bara arasında hat yoksa hücre 0 olur, köşegende baraya bağlı bütün hatların admitansı toplanır. Bir hattı aç, iki hücrenin sıfırlandığını gör.' : 'Her satır bir güç dengesi, her sütun bir bilinmeyen. Sayılar "bu açı ya da gerilim biraz değişirse bu güç ne kadar değişir" sorusunun cevabıdır. P en çok açıya, Q en çok gerilime bağlıdır.';
}

const kontrol = gorevler('tzGorev', 'atolye-tz-gorev', [
  { soru: 'Radyal şablonda ortadaki bir hattı aç. Kim karanlıkta kaldı?', kontrol: () => T.sablon === 'radyal' && T.h.some(h => h.acik) && S.enerjili.some(e => !e), neden: 'Radyal şebekede her hat arkasındakilerin tek yoludur. Y matrisinde o iki hücre sıfırlanır, arkadaki baralar kaynaktan kopar.' },
  { soru: 'Halka şablonunda bir hattı aç ve herkes enerjili kalsın.', kontrol: () => T.sablon === 'halka' && T.h.filter(h => h.acik).length === 1 && S.enerjili.every(Boolean), neden: 'İkinci yol devreye girer. Buna N-1 güvenliği denir: tek eleman kaybında kimse kesilmez. Kalan hatların yüklendiğine de bak.' },
  { soru: 'Bir baraya üretim ekleyip o baranın gerilimini kaynaktan yükseğe, 1,03 pu üstüne çıkar.', kontrol: () => T.b.some((b, i) => b.g > 0 && S.enerjili[i] && S.V[i] > 1.03), neden: 'Güç ters aktığında ΔU ≈ (P·R + Q·X) / U ifadesinde P eksi olur ve gerilim yükselir. Dağıtımda R/X büyük olduğu için aktif güç de gerilimi belirgin değiştirir.' },
  { soru: 'Radyal şablonda yalnızca iletken değiştirerek kaybı yarıya indir (ilk hâli yaklaşık 712 kW).', kontrol: () => T.sablon === 'radyal' && T.h.length === 4 && !T.h.some(h => h.acik) && T.b.every((b, i) => !i || (b.p >= 3 && !b.g)) && S.kayip < 356, neden: 'İlk hatlar bütün akımı taşır. Kayıp 3·I²·R olduğu için kalın iletkeni önce oraya koymak en çok kazandırır.' },
  { soru: 'Bir barayı kaynağa yaklaştır ve kısa devre akımının nasıl büyüdüğünü izle: kaynak dışındaki bir barada 5 kA üstüne çık.', kontrol: () => T.b.some((_, i) => i && S.enerjili[i] && kisaDevre(hatlar(), T.b.length, acik(), i, T.vn, T.sk) > 5), neden: 'Ik = c·Un / (√3·Zk). Hat kısalınca Zk küçülür, akım büyür. Kesicilerin gücü bu akıma göre seçilir.' },
]);

id('tzSablonlar').innerHTML = Object.entries(SABLON).map(([k, s]) => `<button data-sablon="${k}">${s.ad}</button>`).join('');
id('tzSablonlar').onclick = e => { const k = e.target.dataset.sablon; if (!k) return; hatirla(); T = { ...T, sablon: k, ...kopyala({ b: SABLON[k].b, h: SABLON[k].h }) }; secili = ['bara', 1]; cekilen = null; sonPanel = ''; adim = 0; degisti(); };
id('tzAraclar').onclick = e => { const a = e.target.dataset.arac; if (a) { arac = a; cekilen = null; ciz(); } };
id('tzGeri').onclick = () => { Object.assign(T, JSON.parse(gecmis.pop())); secili = ['bara', 0]; sonPanel = ''; degisti(); };
id('tzVn').onchange = e => { T.vn = +e.target.value; degisti(); }; id('tzSk').onchange = e => { T.sk = +e.target.value; degisti(); };
id('nrGeri').onclick = () => { adim--; nr(); }; id('nrIleri').onclick = () => { adim++; nr(); };
id('nrMatrisler').onclick = e => { if (e.target.dataset.matris) { matris = e.target.dataset.matris; nr(); } };
SAYFA.tezgah = () => { coz(); ciz(); yazKayit('atolye-tezgah', T); };   // çizimi Arıza bölümü de okur
}
