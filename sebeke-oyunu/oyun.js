/* Oyunun kendisi: durum, senaryo modu, nöbet modu.
 * Akış hep aynı: durum değişir -> yukler() -> gucAkisi() -> ekran güncellenir. */
{
const $ = id => document.getElementById(id);
const ANAHTAR = 'sebeke-nobeti-1';
const kopya = x => JSON.parse(JSON.stringify(x));
const BUGUN = SENARYOLAR[0].sen;

const D = {
  mod: 'senaryo', saat: 20, sen: { ev: .4, gunes: .3, ruzgar: 1, akilli: false },
  acik: new Set(ILK_ACIK), arizali: new Set(), gecmis: [], secili: ['hat', 34], ipucu: new Set(), sonKapanan: null,
  kayitli: [], bitirilen: {}, nobet: null,
};
let cozum, yuk;

/* ---------- ortak ---------- */
const sen = () => (D.mod === 'nobet' ? NOBETLER[D.nobet.no].sen : D.sen);
const kaynakGucu = s => HATLAR.reduce((t, h, k) => t + (h.i === 0 ? s.hat[k].p : 0), 0);

function coz() {
  yuk = yukler(D.saat, sen());
  cozum = gucAkisi(HATLAR, yuk, D.acik);
}
function halkaNow() {
  if (cozum.halka <= 0) return [];
  const kume = new Set();
  HATLAR.forEach((h, k) => { if (!D.acik.has(k) && cozum.enerjili[h.i]) halkaHatlari(HATLAR, D.acik, k).forEach(x => kume.add(x)); });
  return [...kume];
}

function goster() {
  const s = cozum, cok = !s.yakinsadi;
  const karanlikBara = cok ? 32 : s.enerjili.filter(e => !e).length;
  const kutu = (ad, deger, alt, sinif = '') => `<div class="${sinif}"><span>${ad}</span><b>${deger}</b><small>${alt}</small></div>`;
  const guc = kaynakGucu(s);
  $('gosterge').innerHTML =
    kutu('Saat', saatYaz(D.saat), D.mod === 'nobet' ? 'nöbet ' + (D.nobet.no + 1) : 'senaryo') +
    kutu('Hat kaybı', cok ? '-' : sayi(s.kayip) + ' kW', cok ? '' : 'tüketime oranı %' + sayi(100 * s.kayip / Math.max(1, yuk.reduce((t, y) => t + y.tuketim + y.ev, 0)), 1)) +
    kutu('En düşük gerilim', cok ? 'çöktü' : sayi(s.vmin, 3) + ' pu', cok ? '' : ADLAR[s.enDusuk], cok || s.vmin < VMIN ? 'kotu' : s.vmin < VMIN + .02 ? 'dikkat' : '') +
    kutu('En dolu hat', cok ? '-' : '%' + sayi(s.yuklenme), cok ? '' : 'Hat ' + (1 + s.hat.findIndex(h => h.yuzde === s.yuklenme)), s.yuklenme > 100 ? 'kotu' : s.yuklenme > 90 ? 'dikkat' : '') +
    kutu(guc < 0 ? 'Trafoya geri akan' : 'Trafodan çekilen', cok ? '-' : sayi(Math.abs(guc) / 1000, 2) + ' MW', guc < 0 ? 'üretim tüketimi aştı' : 'şehrin net ihtiyacı', guc < 0 ? 'dikkat' : '') +
    kutu('Elektriksiz', karanlikBara + ' mahalle', karanlikBara ? sayi(cok ? yuk.reduce((t, y) => t + y.tuketim + y.ev, 0) : s.karanlik) + ' kW verilemiyor' : 'herkes enerjili', karanlikBara ? 'kotu' : '');

  const u = $('uyari'); u.className = '';
  const halka = halkaNow();
  if (D.ipucuYazi) { u.className = 'halka'; u.textContent = D.ipucuYazi; }
  else if (cok) { u.className = 'kotu'; u.textContent = 'Gerilim çöktü: bu düzen bu yükü taşıyamıyor. Son anahtarı geri al.'; }
  else if (karanlikBara) { u.className = 'kotu'; u.textContent = 'Kırmızı baralar elektriksiz. Onları enerjili tarafa bağlayan kesikli bir hattı kapat.'; }
  else if (halka.length) { u.className = 'halka'; u.textContent = 'Halka oluştu (mavi yol). Şimdi bu yoldan bir hat aç.' + (D.mod === 'nobet' ? ' 15 dakikada açmazsan koruma, son kapattığın hattı açar.' : ''); }
  else u.textContent = '';
  haritaGuncelle({ acik: D.acik, arizali: D.arizali, cozum, yuk, sen: sen(), halka, ipucu: D.ipucu, secili: D.secili });
  seciliGoster();
  $('geri').disabled = !D.gecmis.length;
}

function seciliGoster() {
  const [tur, k] = D.secili, sat = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`, canli = cozum.yakinsadi;
  if (tur === 'hat') {
    const h = HATLAR[k], s = cozum.hat[k], acik = D.acik.has(k), ariza = D.arizali.has(k);
    const [a, b] = s.p >= 0 ? [h.i, h.j] : [h.j, h.i];
    $('secili').innerHTML = `<h3>Hat ${k + 1}: ${ADLAR[h.i]} - ${ADLAR[h.j]}</h3><table>` +
      (acik || !canli ? sat('Durum', ariza ? 'Arızalı' : acik ? 'Açık' : 'Enerjisiz') : sat('Güç', sayi(Math.abs(s.p)) + ' kW') + sat('Yön', `${ADLAR[a]} → ${ADLAR[b]}`) + sat('Akım', `${sayi(s.a)} / ${h.imax} A`) + sat('Kayıp', sayi(s.kayip, 1) + ' kW')) +
      sat('Direnç, reaktans', `${sayi(h.r, 2)} + j${sayi(h.x, 2)} Ω`) + '</table>' +
      (ariza ? '<p>Ekip onarana kadar bu hat kullanılamaz.</p>' : `<button class="ana" id="anahtar">${acik ? 'Hattı kapat (devreye al)' : 'Hattı aç (devreden çıkar)'}</button>`);
    if (!ariza) $('anahtar').onclick = () => anahtarla(k);
  } else {
    const y = yuk[k], v = cozum.V[k], enerji = canli && cozum.enerjili[k];
    $('secili').innerHTML = `<h3>${ADLAR[k]}</h3><table>` + sat('Gerilim', enerji ? `${sayi(v, 3)} pu, ${sayi(v * VBAZ, 2)} kV` : 'yok') +
      (k ? (haneSayisi(k) ? sat('Hane', sayi(haneSayisi(k))) : sat('Tür', TUR[k] === 's' ? 'Sanayi' : 'Çarşı')) + sat('Tüketim', sayi(y.tuketim) + ' kW') +
        (y.ev ? sat('Araç şarjı', sayi(y.ev) + ' kW') : '') + (y.gunes ? sat('Güneş üretimi', sayi(y.gunes) + ' kW') : '') + (y.ruzgar ? sat('Rüzgâr üretimi', sayi(y.ruzgar) + ' kW') : '') +
        sat(y.p < 0 ? 'Şebekeye verdiği' : 'Şebekeden çektiği', sayi(Math.abs(y.p)) + ' kW') : sat('Verdiği güç', sayi(kaynakGucu(cozum)) + ' kW')) + '</table>' +
      (enerji && v < VMIN ? '<p>Gerilim sınırın altında. Bu mahalleyi daha kısa bir yoldan besle.</p>' : '');
  }
}

function hatirla() { D.gecmis.push([...D.acik]); if (D.gecmis.length > 50) D.gecmis.shift(); }
function anahtarla(k) {
  if (D.arizali.has(k)) return;
  hatirla();
  if (D.acik.has(k)) { D.acik.delete(k); D.sonKapanan = k; gunlukYaz(`Hat ${k + 1} kapatıldı`); }
  else { D.acik.add(k); gunlukYaz(`Hat ${k + 1} açıldı`); }
  if (D.nobet?.durum === 'oynuyor' || D.nobet?.durum === 'dur') D.nobet.anahtar++;
  ipucuSil(); D.secili = ['hat', k];
  duzenDegisti();
}
function duzenDegisti() { coz(); goster(); if (D.mod === 'senaryo') senaryoCiz(); }
function ipucuSil() { D.ipucu = new Set(); D.ipucuYazi = ''; }

function ipucuVer() {
  ipucuSil();
  const halka = halkaNow();
  if (cozum.halka > 0) {                       // halkadan hangisini açmalı?
    let en = null;
    for (const k of halka) {
      const s = gucAkisi(HATLAR, yuk, new Set([...D.acik, k]));
      if (!s.karanlik && s.yakinsadi && (!en || maliyet(s, VMIN) < en.m)) en = { k, m: maliyet(s, VMIN), s };
    }
    D.ipucu.add(en.k); D.ipucuYazi = `Aç: Hat ${en.k + 1}. Kayıp ${sayi(en.s.kayip)} kW, en düşük gerilim ${sayi(en.s.vmin, 3)} pu olur.`;
  } else {
    const e = enIyiDegisim(HATLAR, yuk, D.acik, D.arizali, VMIN);
    if (!e) D.ipucuYazi = 'Tek anahtar değişimiyle daha iyisi yok. Bu saat için iyi bir düzendesin.';
    else {
      D.ipucu.add(e.kapat); if (e.ac !== null) D.ipucu.add(e.ac);
      D.ipucuYazi = `Önce kapat: Hat ${e.kapat + 1}.` + (e.ac !== null ? ` Sonra aç: Hat ${e.ac + 1}. Kayıp ${sayi(cozum.kayip)} kW'tan ${sayi(e.s.kayip)} kW'a gelir.` : ' Karanlıktaki mahalleler yeniden enerjilenir.');
    }
  }
  if (D.nobet) D.nobet.ipucu++;
  goster();
}

/* ---------- senaryo modu ---------- */
const SAATLER = Array.from({ length: 49 }, (_, i) => i / 2);
function gunHesapla(senaryo) {
  const s = SAATLER.map(h => {
    const y = yukler(h, senaryo), c = gucAkisi(HATLAR, y, D.acik), top = a => y.reduce((t, b) => t + b[a], 0) / 1000;
    return { net: kaynakGucu(c) / 1000, tuketim: top('tuketim'), ev: top('ev'), gunes: top('gunes'), ruzgar: top('ruzgar'), kayip: c.kayip, vmin: c.vmin, vmax: c.vmax, yuklenme: c.yuklenme, tamam: c.yakinsadi };
  });
  const gun = s.slice(0, 48), al = a => s.map(x => x[a]), enCok = gun.reduce((m, x, i) => (x.net > gun[m].net ? i : m), 0);
  return {
    s, al, pik: gun[enCok].net, pikSaat: SAATLER[enCok], kayip: gun.reduce((t, x) => t + x.kayip / 2, 0),
    vmin: Math.min(...al('vmin')), vmax: Math.max(...al('vmax')), yuklenme: Math.max(...al('yuklenme')),
    geri: gun.reduce((t, x) => t + Math.max(0, -x.net) / 2, 0), tamam: s.every(x => x.tamam),
  };
}
function yorumYaz(g, b) {
  const c = [], S = D.sen, fark = g.pik / b.pik - 1;
  if (!g.tamam) return 'Bu senaryoda bazı saatlerde gerilim çöküyor: şebeke bu yükü bu düzenle taşıyamıyor.';
  if (!S.ev && !S.gunes && !S.ruzgar) return `Bugün pik ${saatYaz(b.pikSaat)} civarında, ${sayi(b.pik, 2)} MW. Bir senaryo seç ya da ayarları oynat, pikin nasıl yer değiştirdiğini gör.`;
  c.push(`Trafo piki ${saatYaz(g.pikSaat)} saatinde ${sayi(g.pik, 2)} MW, bugüne göre %${sayi(Math.abs(fark) * 100)} ${fark >= 0 ? 'yüksek' : 'düşük'}.`);
  const pikte = yukler(g.pikSaat, S).reduce((t, y) => t + y.gunes, 0);
  if (S.gunes && pikte < 20) c.push('Paneller pik saatinde üretmiyor, bu yüzden tek başına güneş akşam pikini düşürmez.');
  if (g.geri > .05) c.push(`Gün içinde ${sayi(g.geri, 1)} MWh fazla üretim trafoya geri akıyor.`);
  if (g.vmin < VMIN) c.push(`En düşük gerilim ${sayi(g.vmin, 3)} pu ile sınırın altında.`);
  if (g.yuklenme > 100) c.push(`En dolu hat %${sayi(g.yuklenme)} yükleniyor, sınırı aşıyor.`);
  if (g.vmin >= VMIN && g.yuklenme <= 100) c.push('Gerilim ve hat sınırları gün boyu korunuyor.');
  return c.join(' ');
}
function senaryoCiz() {
  const S = D.sen;
  $('ayEv').value = S.ev * 100; $('ayGunes').value = S.gunes * 100; $('ayRuzgar').value = S.ruzgar; $('aySaat').value = D.saat; $('ayAkilli').checked = !!S.akilli;
  $('ayEvD').textContent = '%' + Math.round(S.ev * 100); $('ayGunesD').textContent = '%' + Math.round(S.gunes * 100); $('ayRuzgarD').textContent = S.ruzgar + ' adet'; $('aySaatD').textContent = saatYaz(D.saat);
  [...$('hazir').children].forEach((b, i) => b.setAttribute('aria-pressed', ['ev', 'gunes', 'ruzgar'].every(k => SENARYOLAR[i].sen[k] === S[k]) && !!SENARYOLAR[i].sen.akilli === !!S.akilli));
  const g = gunHesapla(S), b = gunHesapla(BUGUN);
  $('yorum').textContent = yorumYaz(g, b);
  const ortak = { saat: SAATLER, simdi: D.saat, sec: h => { D.saat = h; duzenDegisti(); } };
  const gri = '#9FB0BE', mavi = '#6AA3FF', yazi = (x, a, u) => `${a} ${sayi(x, 2)} ${u}`;
  $('gNetO').innerHTML = `Pik saati ${saatYaz(g.pikSaat)}. Sıfırın altı, trafoya geri akıştır.`;
  grafikCiz($('gNet'), { ...ortak, basamak: 0, basamakIpucu: 2, kapsa: [0], seri: [{ ad: 'Bugün', y: b.al('net'), renk: gri, kesik: 1 }, { ad: 'Bu senaryo', y: g.al('net'), renk: '#E6EDF3' }], isaret: { x: g.pikSaat, y: g.pik, yazi: yazi(g.pik, 'Pik', 'MW') } });
  const tk = g.al('tuketim'), ev = g.al('ev'), ust = tk.map((t, i) => t + ev[i]);
  $('gUretO').innerHTML = '<i style="background:var(--tuketim)"></i>evler ve işyerleri<i style="background:var(--arac)"></i>araç şarjı<i class="c" style="background:var(--gunes)"></i>güneş<i class="c" style="background:var(--ruzgar)"></i>rüzgâr';
  grafikCiz($('gUret'), { ...ortak, basamak: 0, basamakIpucu: 2, seri: [{ ad: 'Evler ve işyerleri', y: tk, renk: '#338ced', alan: 1 }, { ad: 'Araç şarjı', y: ust, deger: ev, taban: tk, renk: '#e24d8b', alan: 1 }, { ad: 'Güneş', y: g.al('gunes'), renk: '#d28e05', kontur: 1 }, { ad: 'Rüzgâr', y: g.al('ruzgar'), renk: '#00a888', kontur: 1 }], kapsa: [0] });
  $('gKayipO').textContent = `Günde ${sayi(g.kayip)} kWh, bugünkü mahallede ${sayi(b.kayip)} kWh.`;
  grafikCiz($('gKayip'), { ...ortak, basamak: 0, basamakIpucu: 0, kapsa: [0], seri: [{ ad: 'Bugün', y: b.al('kayip'), renk: gri, kesik: 1 }, { ad: 'Bu senaryo', y: g.al('kayip'), renk: '#E6EDF3' }] });
  $('gGerO').textContent = `En düşük ${sayi(g.vmin, 3)}, en yüksek ${sayi(g.vmax, 3)} pu.`;
  grafikCiz($('gGer'), { ...ortak, basamak: 2, basamakIpucu: 3, seri: [{ ad: 'Bugün, en düşük', y: b.al('vmin'), renk: gri, kesik: 1 }, { ad: 'En düşük', y: g.al('vmin'), renk: '#E6EDF3' }, { ad: 'En yüksek', y: g.al('vmax'), renk: mavi }], sinir: [{ y: VMIN, ad: 'alt sınır', alta: 1 }, { y: VMAX, ad: 'üst sınır' }], kapsa: [VMIN - .01, VMAX + .01] });
  clearTimeout(tabloSaat); tabloSaat = setTimeout(tabloCiz, 120);
}
let tabloSaat;
function tabloCiz() {
  const satir = [...SENARYOLAR.map(s => ({ ...s, g: gunHesapla(s.sen) })), ...D.kayitli.map((s, i) => ({ ...s, i, g: gunHesapla(s.sen) }))];
  const enP = Math.max(...satir.map(s => s.g.pik)), enK = Math.max(...satir.map(s => s.g.kayip));
  const td = (x, kotu) => `<td${kotu ? ' class="asim"' : ''}>${x}</td>`, cubuk = (x, m) => `<span class="cubuk" style="width:${Math.max(0, 100 * x / m).toFixed(0)}%"></span>`;
  $('karsilastir').tBodies[0].innerHTML = satir.map(({ ad, g, i }) => '<tr>' + td(ad) + td(sayi(g.pik, 2) + ' MW' + cubuk(g.pik, enP)) + td(saatYaz(g.pikSaat)) + td(sayi(g.kayip) + ' kWh' + cubuk(g.kayip, enK)) +
    td(sayi(g.vmin, 3), g.vmin < VMIN) + td(sayi(g.vmax, 3), g.vmax > VMAX) + td('%' + sayi(g.yuklenme), g.yuklenme > 100) + td(sayi(g.geri, 1) + ' MWh') +
    td(i === undefined ? '' : `<button data-sil="${i}" aria-label="${ad} satırını sil">Sil</button>`) + '</tr>').join('');
}

/* ---------- nöbet modu ---------- */
const ADIM = 5 / 60;                                 // oyun adımı: 5 dakika
const bosToplam = () => ({ kayip: 0, verilen: 0, ger: 0, asiri: 0, karan: 0, karanUzun: 0 });
function nobetKur(no) {
  D.nobet = { no, durum: 'hazir', hiz: 1, anahtar: 0, ipucu: 0, halkaDk: 0, karanDk: 0, sen: bosToplam(), hic: bosToplam(), iz: [] };
  D.saat = NOBETLER[no].bas; D.acik = new Set(ILK_ACIK); D.arizali = new Set(); D.gecmis = []; ipucuSil();
  $('gunluk').innerHTML = ''; coz(); goster(); nobetPanel();
}
function gunlukYaz(yazi) {
  if (D.mod !== 'nobet') return;
  const li = document.createElement('li'), b = document.createElement('b');
  b.textContent = saatYaz(D.saat) + ' '; li.append(b, yazi); $('gunluk').prepend(li);
}
function nobetPanel() {
  const n = D.nobet, N = NOBETLER[n.no], p = $('nobetPanel');
  if (n.durum === 'hazir') {
    p.innerHTML = '<h3>Nöbetini seç</h3><div class="geceler">' + NOBETLER.map((x, i) => `<button data-no="${i}" aria-pressed="${i === n.no}">${i + 1}. ${x.ad}${D.bitirilen[i] ? `, en iyi ${D.bitirilen[i]}/4` : ''}<small>${saatYaz(x.bas)}-${saatYaz(x.bit)}, araç %${x.sen.ev * 100}${x.sen.gunes ? `, güneş %${x.sen.gunes * 100}, ${x.sen.ruzgar} türbin` : ''}${x.ariza ? ', arıza var' : ''}</small></button>`).join('') +
      '</div><p>Hedef: herkes enerjili, gerilim en az 0,90 pu, hiçbir hat %100 üstünde değil ve kayıp düşük. Durdurup düşünebilirsin.</p><button class="ana" id="basla">Nöbete başla</button>';
    p.querySelectorAll('[data-no]').forEach(b => { b.onclick = () => nobetKur(+b.dataset.no); });
    $('basla').onclick = () => { n.durum = 'oynuyor'; gunlukYaz('Nöbet başladı'); nobetPanel(); };
  } else {
    p.innerHTML = `<h3>${N.ad}</h3><div class="serit"><i id="ilerle"></i></div><div class="dugmeler"><button id="dur" class="ana"></button><button id="hiz"></button></div><button id="birak">Nöbeti bırak</button>`;
    $('dur').onclick = () => { n.durum = n.durum === 'oynuyor' ? 'dur' : 'oynuyor'; nobetYazi(); };
    $('hiz').onclick = () => { n.hiz = n.hiz === 1 ? 3 : 1; nobetYazi(); };
    $('birak').onclick = () => nobetKur(n.no);
    nobetYazi();
  }
}
function nobetYazi() {
  const n = D.nobet, N = NOBETLER[n.no]; if (!$('ilerle')) return;
  $('ilerle').style.width = 100 * (D.saat - N.bas) / (N.bit - N.bas) + '%';
  $('dur').textContent = n.durum === 'oynuyor' ? 'Durdur' : 'Devam et'; $('hiz').textContent = `Hız ${n.hiz}×`;
}
function topla(t, s, y) {
  const istek = y.reduce((a, b) => a + b.tuketim + b.ev, 0), kar = s.yakinsadi ? s.karanlik : istek;
  t.verilen += (istek - kar) * ADIM; t.karan += kar * ADIM;
  if (s.yakinsadi) { t.kayip += s.kayip * ADIM; if (s.vmin < VMIN || s.vmax > VMAX) t.ger += 5; if (s.yuklenme > 100) t.asiri += 5; }
  return kar;
}
function nobetAdim() {
  const n = D.nobet, N = NOBETLER[n.no];
  const kar = topla(n.sen, cozum, yuk);
  topla(n.hic, gucAkisi(HATLAR, yuk, new Set([...ILK_ACIK, ...D.arizali])), yuk);
  n.karanDk = kar ? n.karanDk + 5 : 0; n.sen.karanUzun = Math.max(n.sen.karanUzun, n.karanDk);
  D.saat = Math.round((D.saat + ADIM) * 12) / 12;
  if (N.ariza && !D.arizali.size && D.saat >= N.ariza.saat - 1e-6) {
    const k = N.ariza.hat; D.arizali.add(k); D.acik.add(k); D.gecmis = []; D.secili = ['hat', k]; ipucuSil();
    coz(); const adet = cozum.enerjili.filter(e => !e).length;
    gunlukYaz(`Hat ${k + 1} arızalandı, ${adet} mahalle elektriksiz kaldı`); n.durum = 'dur'; nobetYazi();
    D.ipucuYazi = adet ? `Hat ${k + 1} arızalandı ve ${adet} mahalle karardı. Zamanı durdurdum: onları başka yoldan besle, sonra devam et.` : `Hat ${k + 1} arızalandı ama zaten açıktı, kimse etkilenmedi.`;
  }
  coz();
  n.halkaDk = cozum.halka > 0 ? n.halkaDk + 5 : 0;
  if (n.halkaDk > 15 && D.sonKapanan !== null) {
    const k = D.sonKapanan; D.acik.add(k); D.gecmis = []; n.halkaDk = 0; coz(); gunlukYaz(`Halka açık kaldı, koruma son kapatılan hattı (${k + 1}) açtı`);
  }
  goster(); nobetYazi();
  if (D.saat >= N.bit - 1e-6) nobetBitir();
}
/** Bilgisayar aynı nöbeti oynar: yarım saatte bir dal değişimiyle düzen arar. */
function bilgisayarOyna(N) {
  let acik = new Set(ILK_ACIK), anahtar = 0; const ariza = new Set(), t = bosToplam();
  for (let i = 0; i < Math.round((N.bit - N.bas) * 12); i++) {
    const h = N.bas + i / 12, y = yukler(h, N.sen);
    if (N.ariza && !ariza.size && h >= N.ariza.saat - 1e-6) { ariza.add(N.ariza.hat); acik = new Set([...acik, N.ariza.hat]); }
    if (i % 6 === 0) { const yeni = duzenAra(HATLAR, y, acik, ariza, VMIN).acik; HATLAR.forEach((_, k) => { if (yeni.has(k) !== acik.has(k)) anahtar++; }); acik = yeni; }
    topla(t, gucAkisi(HATLAR, y, acik), y);
  }
  return { ...t, anahtar };
}
function nobetBitir() {
  const n = D.nobet, N = NOBETLER[n.no]; n.durum = 'bitti';
  const pc = bilgisayarOyna(N), yuzde = t => 100 * t.kayip / Math.max(1, t.verilen), s = n.sen;
  const hedef = [
    ['Kesintiler 30 dakikayı aşmadı', s.karanUzun <= 30, s.karanUzun ? `en uzun ${s.karanUzun} dk` : 'kesinti yok'],
    ['Gerilim sınırda kaldı', s.ger <= 15, `${s.ger} dk dışarıda`],
    ['Hatlar aşırı yüklenmedi', s.asiri <= 15, `${s.asiri} dk aşırı yük`],
    ["Kayıp, bilgisayarın en çok %10 üstünde", yuzde(s) <= 1.1 * yuzde(pc), `%${sayi(yuzde(s), 2)}`],
  ];
  const puan = hedef.filter(h => h[1]).length, en = Math.max(yuzde(s), yuzde(n.hic), yuzde(pc));
  D.bitirilen[n.no] = Math.max(D.bitirilen[n.no] || 0, puan); sakla();
  const bar = (ad, t) => `<div class="bar"><span>${ad}</span><i style="width:${100 * yuzde(t) / en}%"></i><b>%${sayi(yuzde(t), 2)}</b></div>`;
  const tasarruf = n.hic.kayip - s.kayip;
  $('rapor').innerHTML = `<h2 id="raporBaslik">Nöbet bitti: 4 hedeften ${puan}'${['ı', 'i', 'si', 'ü', 'ü'][puan]} tamam</h2><p>${n.hic.karan > 1 ? `Hiç dokunmasaydın ${sayi(n.hic.karan)} kWh elektrik verilemeyecekti, seninle ${sayi(s.karan)} kWh.` : tasarruf > 0 ? `Hiç dokunmamaya göre ${sayi(tasarruf)} kWh daha az kayıp.` : 'Bu düzen, hiç dokunmamaktan daha fazla kayıp verdi.'}</p><ul>` +
    hedef.map(h => `<li><span class="durum ${h[1] ? 'iyi' : 'kot'}">${h[1] ? '✓ tamam' : '✗ olmadı'}</span><span>${h[0]}</span><b>${h[2]}</b></li>`).join('') + '</ul><h3>Verilen enerjinin yüzde kaçı hatlarda kayboldu</h3>' + bar('Sen', s) + bar('Hiç dokunmasan', n.hic) + bar('Bilgisayar', pc) +
    `<p class="not">Sen ${n.anahtar} anahtarlama ve ${n.ipucu} ipucu kullandın, bilgisayar ${pc.anahtar} anahtarlama. Bilgisayar yarım saatte bir düzeni yeniden arar.</p><div class="dugmeler" style="margin-top:16px"><button class="ana" id="tekrar">Tekrar oyna</button>${n.no < NOBETLER.length - 1 ? '<button id="sonraki">Sonraki nöbet</button>' : ''}</div>`;
  const git = no => { $('rapor').close(); nobetKur(no); };
  $('tekrar').onclick = () => git(n.no); if ($('sonraki')) $('sonraki').onclick = () => git(n.no + 1);
  $('rapor').showModal();
}
$('rapor').addEventListener('close', () => { if (D.nobet?.durum === 'bitti') nobetKur(D.nobet.no); });
let birikim = 0;
setInterval(() => {
  if (D.mod !== 'nobet' || D.nobet.durum !== 'oynuyor' || document.hidden) return;
  birikim += D.nobet.hiz; if (birikim >= 3) { birikim = 0; nobetAdim(); }   // 1x: 5 dakika = 0.9 s
}, 300);

/* ---------- mod, kayıt, başlangıç ---------- */
function modSec(mod) {
  D.mod = mod; ipucuSil(); D.arizali = new Set(); D.gecmis = [];
  const nb = mod === 'nobet';
  $('modNobet').setAttribute('aria-pressed', nb); $('modSenaryo').setAttribute('aria-pressed', !nb);
  $('senaryoAlani').hidden = nb; $('nobetPanel').hidden = !nb; $('gunluk').hidden = !nb; $('eniyi').hidden = nb; $('ilk').hidden = nb;
  $('altyazi').textContent = nb ? 'Saat işliyor, yük artıyor. Hatları açıp kapatarak şehri ayakta tut.' : '33 mahalleyi besleyen şebekeyi değiştir, 24 saatte ne olduğunu gör.';
  if (nb) nobetKur(D.nobet?.no || 0); else { D.nobet = null; D.acik = new Set(ILK_ACIK); duzenDegisti(); }
}
function sakla() { try { localStorage.setItem(ANAHTAR, JSON.stringify({ sen: D.sen, kayitli: D.kayitli, bitirilen: D.bitirilen })); } catch { /* gizli pencerede kayıt yok */ } }

haritaKur($('harita'), (tur, k) => { D.secili = [tur, k]; goster(); });
$('hazir').innerHTML = SENARYOLAR.map((s, i) => `<button data-i="${i}">${s.ad}</button>`).join('');
$('hazir').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { D.sen = kopya(SENARYOLAR[b.dataset.i].sen); ipucuSil(); duzenDegisti(); sakla(); } };
$('ayarlar').addEventListener('input', () => {
  D.sen = { ev: $('ayEv').value / 100, gunes: $('ayGunes').value / 100, ruzgar: +$('ayRuzgar').value, akilli: $('ayAkilli').checked };
  D.saat = +$('aySaat').value; ipucuSil(); duzenDegisti(); sakla();
});
$('kaydet').onclick = () => {
  const s = D.sen, ad = `Araç %${Math.round(s.ev * 100)}${s.akilli ? ' akıllı' : ''}, güneş %${Math.round(s.gunes * 100)}, ${s.ruzgar} türbin`;
  if (!D.kayitli.some(k => k.ad === ad)) D.kayitli.push({ ad, sen: kopya(s) });
  tabloCiz(); sakla();
};
$('karsilastir').onclick = e => { const b = e.target.closest('[data-sil]'); if (b) { D.kayitli.splice(+b.dataset.sil, 1); tabloCiz(); sakla(); } };
$('modSenaryo').onclick = () => modSec('senaryo'); $('modNobet').onclick = () => modSec('nobet');
$('ipucu').onclick = ipucuVer;
$('geri').onclick = () => { D.acik = new Set(D.gecmis.pop()); ipucuSil(); duzenDegisti(); };
$('ilk').onclick = () => { hatirla(); D.acik = new Set(ILK_ACIK); ipucuSil(); duzenDegisti(); };
$('eniyi').onclick = () => {
  hatirla(); const once = cozum.kayip, taban = cozum.halka > 0 || cozum.karanlik ? new Set(ILK_ACIK) : D.acik;
  D.acik = duzenAra(HATLAR, yuk, taban, D.arizali, VMIN).acik; coz(); ipucuSil();
  D.ipucuYazi = `${saatYaz(D.saat)} için bulunan düzende açık hatlar: ${[...D.acik].map(k => k + 1).sort((a, b) => a - b).join(', ')}. Kayıp ${sayi(once)} kW'tan ${sayi(cozum.kayip)} kW'a indi.`;
  goster(); senaryoCiz();
};
addEventListener('keydown', e => { if (e.code === 'Space' && D.mod === 'nobet' && e.target === document.body && $('dur')) { e.preventDefault(); $('dur').click(); } });
let eskiW = innerWidth;
addEventListener('resize', () => { if (innerWidth !== eskiW) { eskiW = innerWidth; if (D.mod === 'senaryo') senaryoCiz(); } });

{ const s = gucAkisi(HATLAR, nominalYukler(), new Set(ILK_ACIK)), i = gucAkisi(HATLAR, nominalYukler(), new Set(BILINEN_EN_IYI));
  $('sinama').textContent = `Sınama: tablodaki yüklerle bu sayfa ${sayi(s.kayip, 1)} kW kayıp ve ${sayi(s.vmin, 4)} pu buluyor, pandapower 202,7 kW ve 0,9131 pu. Açık hatlar 7, 9, 14, 32, 37 olunca kayıp ${sayi(i.kayip, 1)} kW'a iniyor.`; }

function basla(eski) {
  try { const k = JSON.parse(localStorage.getItem(ANAHTAR) || '{}'); if (k.sen) D.sen = { ...D.sen, ...k.sen }; D.kayitli = k.kayitli || []; D.bitirilen = k.bitirilen || {}; } catch { /* kayıt okunamadı */ }
  modSec(eski?.mod || 'senaryo');
  if (!eski?.acik) return;
  D.acik = new Set(eski.acik); D.saat = eski.saat; D.arizali = new Set(eski.arizali);
  if (eski.nobet && eski.nobet.durum !== 'hazir' && eski.nobet.durum !== 'bitti') { D.nobet = { ...eski.nobet, durum: 'dur' }; nobetPanel(); }
  duzenDegisti();
}
const hot = window.claude?.hot;                    // yayın güncellenince oyun kaldığı yerden sürsün
hot?.snapshot?.(() => ({ mod: D.mod, acik: [...D.acik], saat: D.saat, arizali: [...D.arizali], nobet: D.nobet }));
if (hot?.ready) hot.ready(basla); else basla(hot?.data);
}
