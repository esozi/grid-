/* İlçe haritası: bir kez çizilir, sonra her çözümde yalnızca renkler ve yazılar güncellenir. */
const KONUM = [[0,1],[1,1],[2,1],[3,1],[4,1],[5,1],[6,1],[7,1],[8,1],[9,1],[10.25,1],[11.2,0],[11.2,1],[10,2],[8,2],[8,3],[9,3],[10,3],
  [1,0],[3,0],[7,0],[9,0],[2,2],[2,3],[2,4],[5,2],[5,3],[4,3],[4,4],[6,4],[7,4],[8,4],[10,4]]
  .map(([s, r]) => [40 + s * 84, 72 + r * 116]);
const SOLA = new Set([10, 13]);            // binası sola çizilenler
const harita = { hat: [], bara: [], faz: 0 };

function haritaKur(svg, sec) {
  const kat = ['hal', 'ln', 'flow', 'bara', 'cip'].map(() => el('g', {}, svg));
  const tikla = (g, f) => { g.addEventListener('click', f); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }); };
  HATLAR.forEach((h, k) => {
    const [a, b] = [KONUM[h.i], KONUM[h.j]], d = `M${a} L${b}`, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const g = el('g', { class: 'hit', tabindex: 0, role: 'button' }, kat[4]);
    el('path', { d, class: 'hh' }, g);
    el('circle', { cx: m[0], cy: m[1], r: 11, class: 'cip' }, g);
    el('text', { x: m[0], y: m[1] + 4.5, class: 'num' }, g, k + 1);
    tikla(g, () => sec('hat', k));
    harita.hat.push({ hal: el('path', { d, class: 'hal' }, kat[0]), ln: el('path', { d, class: 'ln' }, kat[1]), flow: el('path', { d, class: 'flow' }, kat[2]), g, hiz: 0 });
  });
  KONUM.forEach(([x, y], i) => {
    const g = el('g', { class: 'hit', tabindex: 0, role: 'button', 'aria-label': ADLAR[i] }, kat[3]);
    const b = el('g', { transform: `translate(${SOLA.has(i) ? x - 42 : x + 8} ${y - 12})` }, g);
    const kutu = (bx, w, h) => el('rect', { x: bx, y: -h, width: w, height: h, class: 'bina' }, b);
    const cam = (cx, cy) => el('rect', { x: cx, y: cy, width: 4, height: 5, class: 'cam' }, b);
    const cati = [];
    if (TUR[i] === 'k') for (const [hx, hh] of [[0, 14], [18, 18]]) {
      kutu(hx, 15, hh); el('path', { d: `M${hx - 2} ${-hh} l9.5 -9 l9.5 9z`, class: 'bina' }, b); cam(hx + 3, -hh + 4); cam(hx + 9, -hh + 4);
      cati.push(el('path', { d: `M${hx + 9} ${-hh - 7.5} l7 6.6 l-3 0 l-6 -5.6z`, class: 'panel' }, b));
    } else if (TUR[i] === 'c') { kutu(0, 14, 34); kutu(17, 16, 24); for (let c = 0; c < 4; c++) { cam(3, -30 + c * 7); if (c < 3) { cam(20, -20 + c * 7); cam(26, -20 + c * 7); } }
    } else if (TUR[i] === 's') { kutu(0, 34, 15); kutu(3, 5, 34); kutu(11, 5, 28); for (let c = 0; c < 4; c++) cam(4 + c * 8, -10);
    } else { el('circle', { cx: -8, cy: -30, r: 13, fill: 'none', stroke: '#14212B', 'stroke-width': 2.5 }, b); el('circle', { cx: 8, cy: -30, r: 13, fill: 'none', stroke: '#14212B', 'stroke-width': 2.5 }, b); }
    let kanat = null;
    if (TURBIN_YERI.includes(i)) {
      kanat = el('g', {}, b);
      el('line', { x1: 48, y1: 0, x2: 48, y2: -34, class: 'direk' }, kanat);
      kanat.pervane = el('g', {}, kanat);
      for (const a of [0, 120, 240]) el('line', { x1: 48, y1: -34, x2: 48, y2: -49, class: 'kanat', transform: `rotate(${a} 48 -34)` }, kanat.pervane);
    }
    const sarj = [0, 1, 2].map(c => el('circle', { cx: 5 + c * 11, cy: -2, r: 3.6, class: 'sarj' }, b));
    const r = el('rect', { x: x - 4, y: y - 17, width: 8, height: 34, rx: 3, class: 'bara' }, g);
    const yx = SOLA.has(i) ? x - 8 : x + 8, yon = yx < x ? 'end' : 'start';
    el('text', { x: yx, y: y + 27, 'text-anchor': yon, class: 'ad' }, g, ADLAR[i]);
    const ger = el('text', { x: yx, y: y + 42, 'text-anchor': yon, class: 'ger' }, g);
    const yuk = el('text', { x: yx < x ? x - 13 : x + 13, y: y + 57, 'text-anchor': yon, class: 'ger' }, g);
    el('rect', { x: x - 14, y: y - 40, width: 58, height: 86, fill: 'transparent' }, g);
    tikla(g, () => sec('bara', i));
    harita.bara.push({ g, r, ger, yuk, cati, kanat, sarj });
  });
  let onceki = performance.now();
  const sakin = matchMedia('(prefers-reduced-motion: reduce)');
  (function don(t) {
    const dt = Math.min(0.1, Math.max(0, (t - onceki) / 1000)); onceki = t;
    if (!sakin.matches && !document.hidden) {
      harita.faz += dt;
      for (const h of harita.hat) if (h.hiz) { h.ofs = ((h.ofs || 0) - h.hiz * dt) % 22; h.flow.setAttribute('stroke-dashoffset', h.ofs.toFixed(1)); }
      for (const b of harita.bara) if (b.kanat && b.donme) b.kanat.pervane.setAttribute('transform', `rotate(${(harita.faz * b.donme) % 360} 48 -34)`);
    }
    requestAnimationFrame(don);
  })(onceki);
}

const yukRengi = y => (y > 90 ? 'var(--bd)' : y > 60 ? 'var(--wr)' : 'var(--ok)');

/** d: { acik, arizali, cozum, yuk, sen, halka: [hat...], ipucu: Set, secili: [tur, no] } */
function haritaGuncelle(d) {
  const { cozum: s } = d;
  harita.hat.forEach((h, k) => {
    const acik = d.acik.has(k), hat = s.hat[k], canli = !acik && s.yakinsadi && s.enerjili[HATLAR[k].i];
    h.ln.setAttribute('class', 'ln' + (acik ? ' acik' : canli ? '' : ' olu'));
    h.ln.style.stroke = canli ? yukRengi(hat.yuzde) : '';
    const c0 = ILETKENLER[HATLAR[k].iletken];           // kalın iletken haritada da kalın
    h.ln.style.strokeWidth = c0 && !acik ? 4 + c0.mm2 / 30 : '';
    const guc = canli ? hat.p : 0;
    h.hiz = Math.abs(guc) < 5 ? 0 : Math.sign(guc) * (14 + 60 * Math.min(1, Math.abs(guc) / 3000));
    h.flow.style.display = h.hiz ? '' : 'none';
    h.hal.classList.toggle('var', d.halka.includes(k));
    const c = h.g.classList;
    c.toggle('ipucu', d.ipucu.has(k)); c.toggle('ariza', d.arizali.has(k)); c.toggle('sec', d.secili[0] === 'hat' && d.secili[1] === k);
    h.g.setAttribute('aria-label', `Hat ${k + 1}, ${ADLAR[HATLAR[k].i]} ile ${ADLAR[HATLAR[k].j]} arası, ` + (d.arizali.has(k) ? 'arızalı' : acik ? 'açık' : `kapalı, yüklenme yüzde ${Math.round(hat.yuzde)}`));
  });
  harita.bara.forEach((b, i) => {
    const canli = s.yakinsadi && s.enerjili[i], v = s.V[i], kotu = canli && (v < VMIN || v > VMAX), y = d.yuk[i];
    b.g.classList.toggle('karanlik', !canli); b.g.classList.toggle('sec', d.secili[0] === 'bara' && d.secili[1] === i);
    b.r.setAttribute('class', 'bara' + (kotu || !canli ? ' kotu' : ''));
    b.ger.setAttribute('class', 'ger' + (kotu || !canli ? ' kotu' : ''));
    b.ger.textContent = canli ? sayi(v, 3) : 'enerjisiz';
    if (i) {                                               // ne kadar ev, ne kadar güç
      const kw = y.tuketim + y.ev, dolu = trafoDoluluk(y, i) > 100;
      b.yuk.textContent = sayi(kw) + ' kW';
      b.yuk.setAttribute('class', 'ger' + (dolu && canli ? ' kotu' : ''));
    }
    b.cati.forEach((c, n) => { c.style.display = d.sen.gunes > n * 0.5 ? '' : 'none'; c.style.opacity = y.gunes > 0 ? 1 : .45; });
    if (b.kanat) { const var_ = TURBIN_YERI.indexOf(i) < d.sen.ruzgar; b.kanat.style.display = var_ ? '' : 'none'; b.donme = var_ && canli ? 60 + y.ruzgar * .5 : 0; }
    const oran = haneSayisi(i) ? y.ev / haneSayisi(i) : 0;       // hane başına şarj, kW
    b.sarj.forEach((c, n) => { c.style.display = canli && oran > [0.02, 0.3, 0.7][n] ? '' : 'none'; });
  });
}
