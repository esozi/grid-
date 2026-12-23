/* Güç akışı çözücüsü: Newton-Raphson, kutupsal koordinatlar.
 *
 * Bilinen   : her baranın çektiği P ve Q, kaynak barasının gerilimi (1.0 pu, 0 derece)
 * Bilinmeyen: diğer baraların gerilim genliği V ve açısı A
 * Yöntem    : hesaplanan güç ile istenen güç arasındaki fark sıfırlanana kadar
 *             [H N; M L] * [dA; dV/V] = [dP; dQ] sistemi çözülür.
 *
 * Çözücü hem radyal hem halkalı şebekede çalışır. Kaynağa bağlı olmayan
 * baralar hesaba katılmaz, "enerjisiz" olarak işaretlenir.
 */
const SBAZ = 10;       // MVA
const VBAZ = 12.66;    // kV, faz arası (IEEE 33 baralı şebeke; başka gerilim gucAkisi'na verilebilir)

/** Kaynaktan (bara 0) kapalı hatlarla ulaşılabilen baralar. */
function enerjiliBaralar(n, hatlar, acik) {
  const var_ = new Array(n).fill(false);
  var_[0] = true;
  for (let degisti = true; degisti;) {
    degisti = false;
    hatlar.forEach((h, k) => {
      if (!acik.has(k) && var_[h.i] !== var_[h.j]) { var_[h.i] = var_[h.j] = true; degisti = true; }
    });
  }
  return var_;
}

/** Ax = b, kısmi pivotlu Gauss eleme. A ve b değiştirilir. Tekil ise null döner. */
function gauss(A, b) {
  const n = b.length;
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let r = k + 1; r < n; r++) if (Math.abs(A[r][k]) > Math.abs(A[p][k])) p = r;
    if (Math.abs(A[p][k]) < 1e-12) return null;
    [A[k], A[p]] = [A[p], A[k]]; [b[k], b[p]] = [b[p], b[k]];
    for (let r = k + 1; r < n; r++) {
      const f = A[r][k] / A[k][k];
      if (f === 0) continue;
      for (let c = k; c < n; c++) A[r][c] -= f * A[k][c];
      b[r] -= f * b[k];
    }
  }
  for (let k = n - 1; k >= 0; k--) {
    for (let c = k + 1; c < n; c++) b[k] -= A[k][c] * b[c];
    b[k] /= A[k][k];
  }
  return b;
}

/**
 * hatlar: [{i, j, r, x, imax}]  r, x ohm; imax amper
 * yuk   : [{p, q}]              kW, kvar (bara sırasıyla)
 * acik  : Set                   açık hatların sıra numaraları
 * vbaz  : kV, faz arası
 * izle  : dizi verilirse her adımın V, A, fark ve Jacobian değerleri içine yazılır
 */
function gucAkisi(hatlar, yuk, acik, { vbaz = VBAZ, izle = null } = {}) {
  const ZBAZ = vbaz * vbaz / SBAZ;                   // ohm
  const IBAZ = SBAZ * 1000 / (Math.sqrt(3) * vbaz);  // A
  const n = yuk.length;
  const enerjili = enerjiliBaralar(n, hatlar, acik);
  const kapali = (h, k) => !acik.has(k) && enerjili[h.i];

  // 1) Bara admitans matrisi: Y = G + jB
  const G = Array.from({ length: n }, () => new Float64Array(n));
  const B = Array.from({ length: n }, () => new Float64Array(n));
  hatlar.forEach((h, k) => {
    if (!kapali(h, k)) return;
    const r = h.r / ZBAZ, x = h.x / ZBAZ, m = r * r + x * x, g = r / m, b = -x / m;
    G[h.i][h.i] += g; G[h.j][h.j] += g; G[h.i][h.j] -= g; G[h.j][h.i] -= g;
    B[h.i][h.i] += b; B[h.j][h.j] += b; B[h.i][h.j] -= b; B[h.j][h.i] -= b;
  });

  // 2) Newton-Raphson: düz başlangıç (V = 1, A = 0)
  const V = new Float64Array(n).fill(1), A = new Float64Array(n);
  const bara = [];                                  // bilinmeyen baralar
  for (let i = 1; i < n; i++) if (enerjili[i]) bara.push(i);
  const m = bara.length;
  let yakinsadi = false, iterasyon = 0;
  for (; iterasyon <= 20; iterasyon++) {
    const P = new Float64Array(n), Q = new Float64Array(n);
    for (const i of bara) for (let j = 0; j < n; j++) {
      if (!G[i][j] && !B[i][j]) continue;
      const a = A[i] - A[j], c = Math.cos(a), s = Math.sin(a);
      P[i] += V[i] * V[j] * (G[i][j] * c + B[i][j] * s);
      Q[i] += V[i] * V[j] * (G[i][j] * s - B[i][j] * c);
    }
    const fark = new Float64Array(2 * m);           // istenen - hesaplanan
    bara.forEach((i, r) => {
      fark[r] = -yuk[i].p / 1000 / SBAZ - P[i];
      fark[r + m] = -yuk[i].q / 1000 / SBAZ - Q[i];
    });
    if (izle) izle.push({ V: [...V], A: [...A], P: [...P], Q: [...Q], fark: [...fark], bara: [...bara], J: null });
    if (fark.every(f => Math.abs(f) < 1e-8)) { yakinsadi = true; break; }

    const J = Array.from({ length: 2 * m }, () => new Float64Array(2 * m));
    bara.forEach((i, r) => bara.forEach((j, k) => {
      if (i === j) {
        J[r][r] = -Q[i] - B[i][i] * V[i] * V[i];           // H: dP/dA
        J[r][r + m] = P[i] + G[i][i] * V[i] * V[i];        // N: V dP/dV
        J[r + m][r] = P[i] - G[i][i] * V[i] * V[i];        // M: dQ/dA
        J[r + m][r + m] = Q[i] - B[i][i] * V[i] * V[i];    // L: V dQ/dV
      } else if (G[i][j] || B[i][j]) {
        const a = A[i] - A[j], c = Math.cos(a), s = Math.sin(a), vv = V[i] * V[j];
        const h = vv * (G[i][j] * s - B[i][j] * c), nn = vv * (G[i][j] * c + B[i][j] * s);
        J[r][k] = h; J[r][k + m] = nn; J[r + m][k] = -nn; J[r + m][k + m] = h;
      }
    }));
    if (izle) izle[izle.length - 1].J = J.map(s => [...s]);
    const dx = gauss(J, fark);
    if (!dx) break;
    bara.forEach((i, r) => { A[i] += dx[r]; V[i] *= 1 + dx[r + m]; });
    if (bara.some(i => !(V[i] > 0.05 && V[i] < 3))) break;  // gerilim çökmesi
  }

  // 3) Hat akımları, güçleri ve kayıplar
  const hat = hatlar.map((h, k) => {
    if (!kapali(h, k)) return { a: 0, yuzde: 0, p: 0, q: 0, kayip: 0 };
    const r = h.r / ZBAZ, x = h.x / ZBAZ, m2 = r * r + x * x;
    const re = V[h.i] * Math.cos(A[h.i]) - V[h.j] * Math.cos(A[h.j]);
    const im = V[h.i] * Math.sin(A[h.i]) - V[h.j] * Math.sin(A[h.j]);
    const ir = (re * r + im * x) / m2, ii = (im * r - re * x) / m2;    // I = dV / z
    const akim2 = ir * ir + ii * ii, amper = Math.sqrt(akim2) * IBAZ;
    const vr = V[h.i] * Math.cos(A[h.i]), vi = V[h.i] * Math.sin(A[h.i]);
    return {
      a: amper, yuzde: 100 * amper / h.imax,
      p: (vr * ir + vi * ii) * SBAZ * 1000,                            // kW, i ucundan
      q: (vi * ir - vr * ii) * SBAZ * 1000,
      kayip: akim2 * r * SBAZ * 1000,                                  // kW, I^2 R
    };
  });
  const canli = [...V.keys()].filter(i => enerjili[i]);
  const enDusuk = canli.reduce((a, b) => (V[b] < V[a] ? b : a), 0);
  let hatSayisi = 0;
  hatlar.forEach((h, k) => { if (kapali(h, k)) hatSayisi++; });
  return {
    yakinsadi, iterasyon, G, B, V, A, hat, enerjili, enDusuk,
    vmin: V[enDusuk],
    vmax: Math.max(...canli.map(i => V[i])),
    kayip: hat.reduce((t, h) => t + h.kayip, 0),
    yuklenme: Math.max(...hat.map(h => h.yuzde)),
    halka: hatSayisi - (canli.length - 1),                             // 0 ise radyal
    karanlik: yuk.reduce((t, y, i) => t + (enerjili[i] ? 0 : y.tuketim === undefined ? y.p : y.tuketim + y.ev), 0), // kW, verilemeyen
  };
}

/**
 * Üç faz kısa devre, IEC 60909 başlangıç akımı: Ik'' = c * Un / (sqrt(3) * |Zk|).
 * Zk, arıza noktasından görülen empedanstır: Y matrisi arıza barası için ters çözülür.
 * Yükler ihmal edilir. sk: kaynağın kısa devre gücü, MVA; kaynakta R/X = 0.1. Sonuç kA.
 */
function kisaDevre(hatlar, n, acik, bara, vbaz, sk, c = 1.1) {
  const enerjili = enerjiliBaralar(n, hatlar, acik);
  if (!enerjili[bara]) return 0;
  const bar = [...Array(n).keys()].filter(i => enerjili[i]), sira = new Map(bar.map((b, r) => [b, r])), m = bar.length;
  const M = Array.from({ length: 2 * m }, () => new Float64Array(2 * m));   // [G -B; B G]
  const ekle = (i, j, g, b) => { M[i][j] += g; M[i + m][j + m] += g; M[i][j + m] -= b; M[i + m][j] += b; };
  hatlar.forEach((h, k) => {
    if (acik.has(k) || !enerjili[h.i]) return;
    const z2 = h.r * h.r + h.x * h.x, g = h.r / z2, b = -h.x / z2, i = sira.get(h.i), j = sira.get(h.j);
    ekle(i, i, g, b); ekle(j, j, g, b); ekle(i, j, -g, -b); ekle(j, i, -g, -b);
  });
  const zk = c * vbaz * vbaz / sk, xk = zk / Math.sqrt(1 + 0.01), rk = 0.1 * xk;
  ekle(sira.get(0), sira.get(0), rk / (zk * zk), -xk / (zk * zk));
  const sag = new Float64Array(2 * m), a = sira.get(bara); sag[a] = 1;       // 1 A bas, gerilimi oku
  const v = gauss(M, sag);
  return c * vbaz / (Math.sqrt(3) * Math.hypot(v[a], v[a + m]));
}

/** Verilen hattın üzerinde bulunduğu halkanın hatları (hat halkada değilse boş). */
function halkaHatlari(hatlar, acik, k0) {
  const { i: bas, j: son } = hatlar[k0], onceki = new Map([[bas, null]]), sira = [bas];
  while (sira.length) {
    const u = sira.shift();
    hatlar.forEach((h, k) => {
      if (k === k0 || acik.has(k) || (h.i !== u && h.j !== u)) return;
      const v = h.i === u ? h.j : h.i;
      if (!onceki.has(v)) { onceki.set(v, [u, k]); sira.push(v); }
    });
  }
  if (!onceki.has(son)) return [];
  const yol = [k0];
  for (let u = son; onceki.get(u); u = onceki.get(u)[0]) yol.push(onceki.get(u)[1]);
  return yol;
}

/* Düzen arama: dal değişimi (branch exchange).
 * Her açık hat için: kapat, oluşan halkadaki hatları tek tek açmayı dene, en ucuzunu seç.
 * Sezgisel bir yöntemdir; bulduğu düzenin mutlak en iyi olduğu garanti değildir. */
function maliyet(s, vmin) {
  if (!s.yakinsadi) return 1e9;
  return s.kayip + 50 * s.karanlik + 2e4 * Math.max(0, vmin - s.vmin, s.vmax - (2 - vmin)) + 20 * Math.max(0, s.yuklenme - 100);
}
function enIyiDegisim(hatlar, yuk, acik, arizali, vmin) {
  const simdi = maliyet(gucAkisi(hatlar, yuk, acik), vmin);
  let en = null;
  for (const kapat of acik) {
    if (arizali.has(kapat)) continue;
    const aday = new Set(acik); aday.delete(kapat);
    const halka = halkaHatlari(hatlar, aday, kapat);
    const denenecek = halka.length ? halka.filter(k => k !== kapat) : [null]; // null: karanlığı besle
    for (const ac of denenecek) {
      const d = new Set(aday); if (ac !== null) d.add(ac);
      const s = gucAkisi(hatlar, yuk, d), m = maliyet(s, vmin);
      if (m < simdi - 0.05 && (!en || m < en.m)) en = { kapat, ac, m, s, acik: d };
    }
  }
  return en;
}
function duzenAra(hatlar, yuk, acik, arizali = new Set(), vmin = 0.9) {
  let adim = 0;
  for (let e; adim < 15 && (e = enIyiDegisim(hatlar, yuk, acik, arizali, vmin)); adim++) acik = e.acik;
  return { acik, adim };
}

if (typeof module !== 'undefined')
  module.exports = { gucAkisi, kisaDevre, halkaHatlari, enIyiDegisim, duzenAra, enerjiliBaralar };
