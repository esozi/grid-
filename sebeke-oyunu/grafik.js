/* 24 saatlik çizgi grafikleri. Bütün grafikler aynı saat eksenini ve imleci paylaşır. */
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
 * o.simdi : haritadaki saat. o.sec(h): dokunulan saat
 */
function grafikCiz(svg, o) {
  svg.replaceChildren();
  const W = svg.clientWidth || 500, H = svg.clientHeight || 230, S = { l: 44, r: 12, t: 20, b: 24 };
  const hepsi = o.seri.flatMap(s => s.y).concat(o.kapsa || []);
  let alt = Math.min(...hepsi), ust = Math.max(...hepsi);
  const pay = (ust - alt || 1) * 0.08; ust += pay; if (alt !== 0) alt -= pay;
  const X = h => S.l + (W - S.l - S.r) * h / 24, Y = v => H - S.b - (H - S.t - S.b) * (v - alt) / (ust - alt);
  for (const v of adimlar(alt, ust)) {
    el('line', { x1: S.l, x2: W - S.r, y1: Y(v), y2: Y(v), stroke: v === 0 ? '#6C7B89' : '#26303C' }, svg);
    el('text', { x: S.l - 7, y: Y(v) + 4, 'text-anchor': 'end' }, svg, sayi(v, o.basamak));
  }
  for (let h = 0; h <= 24; h += W < 380 ? 6 : 4) el('text', { x: X(h), y: H - 6, 'text-anchor': h === 24 ? 'end' : h ? 'middle' : 'start' }, svg, h);
  const yol = y => y.map((v, i) => (i ? 'L' : 'M') + X(o.saat[i]).toFixed(1) + ' ' + Y(v).toFixed(1)).join('');
  for (const s of o.seri) {
    if (s.alan) {
      const tb = s.taban || s.y.map(() => 0);
      const geri = tb.map((v, i) => 'L' + X(o.saat[i]).toFixed(1) + ' ' + Y(v).toFixed(1)).reverse().join('');
      el('path', { d: yol(s.y) + geri + 'Z', fill: s.renk, opacity: s.saydam || .75, stroke: '#151B24', 'stroke-width': 2 }, svg);
    } else {
      if (s.kontur) el('path', { d: yol(s.y), fill: 'none', stroke: '#0E1117', 'stroke-width': 6, 'stroke-linejoin': 'round' }, svg);
      el('path', { d: yol(s.y), fill: 'none', stroke: s.renk, 'stroke-width': s.kesik ? 1.6 : 2.2, 'stroke-linejoin': 'round', 'stroke-dasharray': s.kesik ? '5 5' : 'none' }, svg);
    }
  }
  for (const s of o.sinir || []) {
    el('line', { x1: S.l, x2: W - S.r, y1: Y(s.y), y2: Y(s.y), stroke: '#F26B55', 'stroke-width': 1.5 }, svg);
    el('text', { x: W - S.r, y: Y(s.y) + (s.alta ? 15 : -5), 'text-anchor': 'end' }, svg, s.ad);
  }
  if (o.isaret) {
    const x = X(o.isaret.x), y = Y(o.isaret.y);
    el('circle', { cx: x, cy: y, r: 5, fill: '#E6EDF3', stroke: '#151B24', 'stroke-width': 2 }, svg);
    el('text', { x: Math.min(Math.max(x, S.l + 70), W - 75), y: y - 10, 'text-anchor': 'middle', class: 'koyu' }, svg, o.isaret.yazi);
  }
  el('line', { x1: X(o.simdi), x2: X(o.simdi), y1: S.t - 6, y2: H - S.b, stroke: '#6AA3FF', 'stroke-width': 2 }, svg);
  const im = el('line', { y1: S.t, y2: H - S.b, stroke: '#9FB0BE', visibility: 'hidden' }, svg);
  const kutu = document.getElementById('ipucuKutu');
  const yakin = e => {
    const h = (e.clientX - svg.getBoundingClientRect().left - S.l) / (W - S.l - S.r) * 24;
    return Math.min(Math.max(Math.round(h * 2), 0), o.saat.length - 1);
  };
  svg.onpointermove = e => {
    const i = yakin(e);
    im.setAttribute('x1', X(o.saat[i])); im.setAttribute('x2', X(o.saat[i])); im.setAttribute('visibility', 'visible');
    kutu.innerHTML = `<b>${saatYaz(o.saat[i])}</b><br>` + o.seri.map(s => `${s.ad}: ${sayi(s.deger ? s.deger[i] : s.y[i], o.basamakIpucu)}`).join('<br>');
    kutu.hidden = false;
    kutu.style.left = Math.max(4, Math.min(e.clientX + 14, innerWidth - kutu.offsetWidth - 8)) + 'px';
    kutu.style.top = Math.max(8, e.clientY - kutu.offsetHeight - 12) + 'px';
  };
  svg.onpointerleave = () => { im.setAttribute('visibility', 'hidden'); kutu.hidden = true; };
  svg.onclick = e => o.sec(Math.min(o.saat[yakin(e)], 23.5));
}
