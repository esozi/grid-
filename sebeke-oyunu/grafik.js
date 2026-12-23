/* Çizgi ve alan grafikleri. Yatay eksen saat (0-24) ya da o.eksen ile başka bir büyüklük olabilir. */
const SVGNS = 'http://www.w3.org/2000/svg';
function el(ad, oz, ust, yazi) {
  const e = document.createElementNS(SVGNS, ad);
  for (const k in oz) e.setAttribute(k, oz[k]);
  if (yazi != null) e.textContent = yazi;
  if (ust) ust.appendChild(e);
  return e;
}
const saatYaz = h => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
const sayi = (x, b = 0) => x.toLocaleString('tr-TR', { minimumFractionDigits: b, maximumFractionDigits: b });

/** Eksen için yuvarlak adımlar. */
function adimlar(alt, ust, hedef = 4) {
  const ham = (ust - alt) / hedef, us = 10 ** Math.floor(Math.log10(ham));
  const adim = [1, 2, 2.5, 5, 10].map(k => k * us).find(a => a >= ham), cikti = [];
  for (let v = Math.ceil(alt / adim - 1e-9) * adim; v <= ust + 1e-9; v += adim) cikti.push(Math.abs(v) < 1e-9 ? 0 : v);
  return cikti;
}

/**
 * svg     : hedef eleman
 * o.saat  : saat dizisi
 * o.seri  : [{ ad, y, renk, alan (0 tabanlı), taban (alt sınır dizisi), kesik, kalin }]
 * o.sinir : [{ y, ad }] yatay sınır çizgileri
 * o.isaret: { x, y, yazi } öne çıkarılan nokta
 * o.simdi : dikey çizgi (isteğe bağlı). o.sec(x): dokunulan değer (isteğe bağlı)
 * o.eksen : { bas, bit, adim, yaz } verilirse saat yerine bu eksen kullanılır
 */
function grafikCiz(svg, o) {
  svg.replaceChildren();
  const ek = o.eksen || { bas: 0, bit: 24, adim: null, yaz: saatYaz };
  const W = svg.clientWidth || 500, H = svg.clientHeight || 230, S = { l: 44, r: 12, t: 20, b: 24 };
  const hepsi = o.seri.flatMap(s => s.y).concat(o.kapsa || []).filter(Number.isFinite);
  let alt = Math.min(...hepsi), ust = Math.max(...hepsi);
  const pay = (ust - alt || 1) * 0.08; ust += pay; if (alt !== 0) alt -= pay;
  const X = h => S.l + (W - S.l - S.r) * (h - ek.bas) / (ek.bit - ek.bas), Y = v => H - S.b - (H - S.t - S.b) * (v - alt) / (ust - alt);
  for (const v of adimlar(alt, ust)) {
    el('line', { x1: S.l, x2: W - S.r, y1: Y(v), y2: Y(v), stroke: v === 0 ? '#8A98A5' : '#E3E8ED' }, svg);
    el('text', { x: S.l - 7, y: Y(v) + 4, 'text-anchor': 'end' }, svg, sayi(v, o.basamak));
  }
  for (let h = ek.bas; h <= ek.bit + 1e-9; h += ek.adim || (W < 380 ? 6 : 4)) el('text', { x: X(h), y: H - 6, 'text-anchor': h >= ek.bit ? 'end' : h > ek.bas ? 'middle' : 'start' }, svg, sayi(h, ek.adim && ek.adim % 1 ? 1 : 0));
  // NaN: o saatte çözüm yok (gerilim çöktü), çizgi orada kesilir
  const yol = y => y.map((v, i) => (Number.isFinite(v) ? (i && Number.isFinite(y[i - 1]) ? 'L' : 'M') + X(o.saat[i]).toFixed(1) + ' ' + Y(v).toFixed(1) : '')).join('');
  for (const s of o.seri) {
    if (s.basamak) {                                    // saatlik fiyat gibi, saat boyunca sabit değer
      const p = s.y.slice(0, -1).map((v, i) => `${i ? 'L' : 'M'}${X(o.saat[i]).toFixed(1)} ${Y(v).toFixed(1)}H${X(o.saat[i + 1]).toFixed(1)}`).join('');
      el('path', { d: p, fill: 'none', stroke: s.renk, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, svg);
    } else if (s.alan) {
      const tb = s.taban || s.y.map(() => 0);
      const geri = tb.map((v, i) => 'L' + X(o.saat[i]).toFixed(1) + ' ' + Y(v).toFixed(1)).reverse().join('');
      el('path', { d: yol(s.y) + geri + 'Z', fill: s.renk, opacity: s.saydam || .75, stroke: '#fff', 'stroke-width': 1.5 }, svg);
    } else {
      if (s.kontur) el('path', { d: yol(s.y), fill: 'none', stroke: '#fff', 'stroke-width': 6, 'stroke-linejoin': 'round' }, svg);
      el('path', { d: yol(s.y), fill: 'none', stroke: s.renk, 'stroke-width': s.kesik ? 1.6 : 2.2, 'stroke-linejoin': 'round', 'stroke-dasharray': s.kesik ? '5 5' : 'none' }, svg);
    }
  }
  for (const s of o.sinir || []) {
    el('line', { x1: S.l, x2: W - S.r, y1: Y(s.y), y2: Y(s.y), stroke: '#D1432E', 'stroke-width': 1.5 }, svg);
    el('text', { x: W - S.r, y: Y(s.y) + (s.alta ? 15 : -5), 'text-anchor': 'end' }, svg, s.ad);
  }
  if (o.isaret) {
    const x = X(o.isaret.x), y = Y(o.isaret.y);
    el('circle', { cx: x, cy: y, r: 5, fill: '#14212B', stroke: '#fff', 'stroke-width': 2 }, svg);
    el('text', { x: Math.min(Math.max(x, S.l + 70), W - 75), y: y - 10, 'text-anchor': 'middle', class: 'koyu' }, svg, o.isaret.yazi);
  }
  if (o.simdi != null) el('line', { x1: X(o.simdi), x2: X(o.simdi), y1: S.t - 6, y2: H - S.b, stroke: '#1D5FD1', 'stroke-width': 2 }, svg);
  const im = el('line', { y1: S.t, y2: H - S.b, stroke: '#7A8996', visibility: 'hidden' }, svg);
  const kutu = document.getElementById('ipucuKutu');
  const yakin = e => {
    const h = ek.bas + (e.clientX - svg.getBoundingClientRect().left - S.l) / (W - S.l - S.r) * (ek.bit - ek.bas);
    return o.saat.reduce((en, x, i) => (Math.abs(x - h) < Math.abs(o.saat[en] - h) ? i : en), 0);
  };
  svg.onpointermove = e => {
    const i = yakin(e);
    im.setAttribute('x1', X(o.saat[i])); im.setAttribute('x2', X(o.saat[i])); im.setAttribute('visibility', 'visible');
    kutu.innerHTML = `<b>${ek.yaz(o.saat[i])}</b><br>` + o.seri.map(s => `${s.ad}: ${Number.isFinite(s.y[i]) ? sayi(s.deger ? s.deger[i] : s.y[i], o.basamakIpucu) : 'çöktü'}`).join('<br>');
    kutu.hidden = false;
    kutu.style.left = Math.max(4, Math.min(e.clientX + 14, innerWidth - kutu.offsetWidth - 8)) + 'px';
    kutu.style.top = Math.max(8, e.clientY - kutu.offsetHeight - 12) + 'px';
  };
  svg.onpointerleave = () => { im.setAttribute('visibility', 'hidden'); kutu.hidden = true; };
  svg.onclick = o.sec ? e => o.sec(o.saat[yakin(e)]) : null;
  svg.style.cursor = o.sec ? 'crosshair' : 'default';
}

/** Renk kutulu açıklama satırı: [[ad, renk, çizgi mi]] */
const lejant = d => d.map(([ad, renk, cizgi]) => `<span class="lj"><i${cizgi ? ' class="c"' : ''} style="background:${renk}"></i>${ad}</span>`).join('');
const id = x => document.getElementById(x);
const kopyala = x => JSON.parse(JSON.stringify(x));
const oku = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch { return v; } };
const yazKayit = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* gizli pencere */ } };
const kacir = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const SAYFA = {};                                       // her bölüm buraya kendi çizim işlevini yazar

/** Görev listesi: koşul sağlanınca işaretlenir ve açıklaması açılır. liste: [{ soru, kontrol, neden }] */
function gorevler(kutu, anahtar, liste) {
  const bitti = new Set(oku(anahtar, []));
  const ciz = () => { id(kutu).innerHTML = '<h3>Kendin dene</h3>' + liste.map((g, i) => `<div class="gorev${bitti.has(i) ? ' tamam' : ''}"><b>${bitti.has(i) ? '✓' : i + 1}</b><div>${g.soru}${bitti.has(i) ? `<p>${g.neden}</p>` : ''}</div></div>`).join(''); };
  ciz();
  return () => { let yeni = false; liste.forEach((g, i) => { if (!bitti.has(i) && g.kontrol()) { bitti.add(i); yeni = true; } }); if (yeni) { yazKayit(anahtar, [...bitti]); ciz(); } };
}
