/* Dünya bölümü: ülke seç, üretim karışımını ve komşuları gör, kritik durumları üst üste koy.
 * Altta Türkiye'nin gerçek bir günü saat saat dağıtılır ve kurulu güç değiştirilir. */
const KAYNAK = [['Güneş', '#f2a600'], ['Rüzgâr', '#00b894'], ['Hidro', '#257de0'], ['Biyo ve jeotermal', '#008a17'], ['Nükleer', '#6a4ce2'], ['Doğal gaz', '#ee7fac'], ['Kömür', '#8a4b1f'], ['Petrol ve diğer', '#f47230']];
// etki: her kaynağın ne kadarı kaybolur
const KRIZ = [
  { ad: 'Doğal gaz kesildi', kayip: [0, 0, 0, 0, 0, 1, 0, 0] },
  { ad: 'Kurak yıl: hidro %30 az', kayip: [0, 0, .3, 0, 0, 0, 0, 0] },
  { ad: 'Rüzgârsız, güneşsiz hafta: %80 az', kayip: [.8, .8, 0, 0, 0, 0, 0, 0] },
  { ad: 'Nükleer santraller durdu', kayip: [0, 0, 0, 0, 1, 0, 0, 0] },
  { ad: 'Komşu bağlantıları koptu', kayip: null },
];
/** Seçilen krizlerin yıllık enerjiye etkisi. Net ihracat önce içeride kalır, kalan açık talebe bölünür. */
function krizHesapla(u, secili) {
  let kaynakKaybi = 0;
  u.uretim.forEach((x, i) => { kaynakKaybi += x * Math.min(1, secili.reduce((t, k) => t + (KRIZ[k].kayip?.[i] || 0), 0)); });
  const ith = u.ithalat || 0, koptu = secili.some(k => !KRIZ[k].kayip);
  const fazla = Math.max(0, -ith), hatKaybi = koptu ? Math.max(0, ith) : 0;
  const acik = Math.max(0, kaynakKaybi + hatKaybi - fazla);
  return { kaynakKaybi, fazla, hatKaybi, acik, oran: acik / u.talep, gw: acik * 1000 / 8760 };
}

/* ---------- Türkiye'nin bir günü ---------- */
// EPİAŞ günlük bültenleri: saatlik tüketim (MWh) ve kaynak başına günlük üretim (MWh). baraj_mw: kurulu güç
const TR_GUN = {
  kis: { ad: '5 Aralık 2026', tuketim: [38686,37304,35796,34584,34056,34351,35158,36846,41381,44854,46004,46247,45266,45322,45484,45440,46363,48402,48716,47233,45472,44135,42414,40386],
    gunes: 52048, ruzgar: 188585, akarsu: 72162, sabit: 33042 + 38523, baraj: 272666, linyit: 96360, ithalKomur: 196725, gaz: 70024, kurulu: { gunes: 29602, ruzgar: 15782, gaz: 24771 } },
  bahar: { ad: '20 Mayıs 2026', tuketim: [35613,33556,32301,31687,31584,31350,31481,34663,41788,44269,45043,45530,44100,44184,44868,44362,43661,42795,41188,40958,42112,41636,40173,38173],
    gunes: 107872, ruzgar: 105024, akarsu: 101497, sabit: 26979 + 32732, baraj: 324044, linyit: 85489, ithalKomur: 26152, gaz: 107343, kurulu: { gunes: 26824, ruzgar: 15105, gaz: 24748 } },
};
const BARAJ_MW = 23868;
/** Saatlik dağıtım, MW. a: { gunes, ruzgar (kurulu güç katı), su (katı), nukleer (GW) }.
 *  Sıra: doğadan gelen, nükleer, sonra baraj tepeleri tıraşlar, kalanı linyit, ithal kömür, gaz doldurur. */
function gunDagit(gun, a) {
  const T = TR_GUN[gun], S = [...Array(24).keys()];
  const gBic = S.map(h => gunes(gun, h + .5)), gTop = gBic.reduce((x, y) => x + y, 0), rBic = GUNLER[gun].ruzgar, rTop = rBic.reduce((x, y) => x + y, 0);
  const o = { gunes: S.map(h => T.gunes * gBic[h] / gTop * a.gunes), ruzgar: S.map(h => T.ruzgar * rBic[h] / rTop * a.ruzgar), akarsu: S.map(() => T.akarsu / 24 * a.su), sabit: S.map(() => T.sabit / 24), nukleer: S.map(() => a.nukleer * 900) };
  const kalan = S.map(h => T.tuketim[h] - o.gunes[h] - o.ruzgar[h] - o.akarsu[h] - o.sabit[h] - o.nukleer[h]);
  const su = Math.min(T.baraj * a.su, kalan.reduce((t, x) => t + Math.min(BARAJ_MW, Math.max(0, x)), 0));
  let alt = -1e5, ust = 1e5;                              // baraj hangi seviyenin üstünü kapatsın?
  for (let k = 0; k < 60; k++) { const L = (alt + ust) / 2; kalan.reduce((t, x) => t + Math.min(BARAJ_MW, Math.max(0, x - L), Math.max(0, x)), 0) > su ? alt = L : ust = L; }
  o.baraj = kalan.map(x => Math.min(BARAJ_MW, Math.max(0, x - ust), Math.max(0, x)));
  o.linyit = []; o.komur = []; o.gaz = []; o.fazla = []; o.acik = [];
  S.forEach(h => {
    let k = kalan[h] - o.baraj[h]; o.fazla[h] = Math.max(0, -k); k = Math.max(0, k);
    for (const [ad, sinir] of [['linyit', T.linyit / 24], ['komur', T.ithalKomur / 24], ['gaz', T.kurulu.gaz]]) { o[ad][h] = Math.min(k, sinir); k -= o[ad][h]; }
    o.acik[h] = k;
  });
  return o;
}
if (typeof module !== 'undefined') module.exports = { gunDagit, TR_GUN, krizHesapla };

/* ---------- gündem ---------- */
const GUNDEM = [
  { t: 'Aralık 2026', b: 'Almanya elektrikte fiyat rekoru kırdı', m: '3 Aralık 16:45 için fiyat 994,19 €/MWh oldu, önceki rekor 2024 yılındaki 936,28 €/MWh idi. Aynı gün on bir ülkede günlük ortalama 500 €/MWh üstüne çıktı: soğuk hava, az rüzgâr, az güneş ve pahalı gaz bir araya geldi.', d: 'Almancada buna Dunkelflaute denir: karanlık ve rüzgârsız dönem. Fiyatı o anda çalışan en pahalı santral belirler. Dinamik tarifedeki ev, o saatte çamaşır yıkarsa rekor fiyatı öder.', k: [['IamExpat', 'https://www.iamexpat.de/housing/property-news/electricity-prices-germany-hit-record-high-what-it-means-households'], ['Balkan Green Energy News', 'https://balkangreenenergynews.com/european-electricity-prices-surpass-eur-500-per-mwh-on-cold-spell-lack-of-wind/']], c: 'DE' },
  { t: 'Mart 2026’dan beri', b: 'Hürmüz Boğazı ve sıvılaştırılmış gaz', m: 'Boğazdan LNG geçişi fiilen durdu. IEA’ya göre Katar ve BAE yüklemeleri mart-ekim arasında 60 milyar metreküpten fazla azaldı, 2026 dünya LNG arzı %3 düşecek. AB gaz depoları kışa 2013’ten beri en düşük seviyede girdi.', d: 'Gaz santrali birçok saatte fiyatı belirler, bu yüzden uzaktaki bir boğaz elektrik faturasına yansır. Yukarıdaki listeden "Doğal gaz kesildi" seç ve ülkeleri karşılaştır.', k: [['IEA, 3 Kasım 2026', 'https://www.iea.org/news/low-storage-buffers-in-europe-could-prolong-global-gas-market-tightness-well-into-2027']], c: 'IT' },
  { t: 'Eylül 2026', b: 'Türkiye - Suriye 400 kV bağlantısı açıldı', m: 'Birecik - Halep hattı 500 MW kapasiteyle yeniden enerjilendi.', d: 'İki şebekeyi birbirine bağlamak yalnız tel çekmek değildir: frekans, koruma ayarları ve yedek güç paylaşımı da uyuşmalıdır.', k: [['Enerdata', 'https://www.enerdata.net/publications/daily-energy-news/syria-and-turkiye-inaugurate-500-mw-aleppo-birecik-power-interconnection.html']], c: 'TR' },
  { t: 'Nisan 2026', b: 'Yenilenebilir kaynaklar dünyada kömürü geçti', m: 'Ember verisine göre 2025 yılında elektriğin %33,8 kadarı yenilenebilirden, %33,0 kadarı kömürden geldi. Güneş bir yılda %30 artıp 2.778 TWh oldu.', d: 'Üretim artışı tek başına yetmiyor: bağlantı sırası, hat kapasitesi ve depolama yeni darboğaz oldu.', k: [['Ember, Global Electricity Review 2026', 'https://ember-energy.org/latest-insights/global-electricity-review-2026/']], c: 'W' },
  { t: '28 Nisan 2025', b: 'İspanya ve Portekiz karanlıkta kaldı', m: 'ENTSO-E son raporunu 20 Mart 2026’da yayımladı. Tek neden yok: salınımlar, gerilim ve reaktif güç denetimindeki boşluklar, hızlı üretim düşüşü ve santrallerin art arda kopması gerilimi yükseltti.', d: 'Sorun gücün azlığı değil, gerilimin denetlenememesiydi. Tezgâhta bir baraya çok üretim koyup gerilimin yükseldiğini kendin görebilirsin.', k: [['ENTSO-E', 'https://www.entsoe.eu/news/2026/03/20/entso-e-publishes-expert-panel-final-report-on-28-april-2025-blackout-in-spain-and-Portugal/']], c: 'ES' },
  { t: '31 Mart 2015', b: 'Türkiye ikiye bölündü', m: 'Doğudaki barajlar batıyı uzun hatlardan besliyordu ve bazı hatlar bakımdaydı. Osmanca - Kurşunlu hattı açınca güç kalan hatlara bindi, onlar da açtı. Batı üretimsiz, doğu fazla üretimle kaldı ve ikisi de çöktü.', d: 'Bu bir N-1 dersidir: bir hat kaybında kalanlar yükü taşıyabilmelidir. Tezgâhta halka şablonunda bir hattı aç ve diğerlerinin dolduğunu izle.', k: [['ENTSO-E raporu', 'https://eepublicdownloads.entsoe.eu/clean-documents/SOC%20documents/Regional_Groups_Continental_Europe/20150921_Black_Out_Report_v10_w.pdf']], c: 'TR' },
];

if (typeof document !== 'undefined') {
const D = { ulke: 'TR', diger: 'HU', kriz: [], gun: 'kis', a: { gunes: 1, ruzgar: 1, su: 1, nukleer: 0 }, ...oku('atolye-dunya', {}) };
const sirali = Object.entries(ULKELER).sort((a, b) => (a[0] === 'W' ? -1 : b[0] === 'W' ? 1 : a[1].ad.localeCompare(b[1].ad, 'tr')));
const toplam = u => u.uretim.reduce((a, b) => a + b, 0), adi = k => ULKELER[k]?.ad || DIGER_ULKE[k] || k;
const karisim = u => `<div class="karisim">${u.uretim.map((x, i) => (x ? `<i title="${KAYNAK[i][0]}: %${sayi(100 * x / toplam(u), 1)}" style="width:${100 * x / toplam(u)}%;background:${KAYNAK[i][1]}"></i>` : '')).join('')}</div>`;
const yok = '<span class="not">veri yok</span>';
const komsular = k => (k === 'TR' ? TR_BAGLANTI.map(([kim, g, c, d]) => ({ kim, mw: Math.max(g, c), yazi: g || c ? `al ${sayi(g)}, ver ${sayi(c)} MW` : 'kapalı', kapali: /devrede değil|kullanılmıyor/.test(d), d })) :
  Object.entries(BAGLANTI).filter(([b]) => b.split('_').includes(k)).map(([b, mw]) => {
    const [x, y] = b.split('_'), kim = x === k ? y : x;
    if (!Array.isArray(mw)) return { kim, mw, yazi: mw ? sayi(mw) + ' MW' : 'kaynakta sayı yok' };
    const [ver, al] = x === k ? mw : [mw[1], mw[0]];
    return { kim, mw: Math.max(ver, al), yazi: `al ${sayi(al)}, ver ${sayi(ver)} MW` };
  }).concat(TR_BAGLANTI.filter(t => t[0] === k).map(([, g, c, d]) => ({ kim: 'TR', mw: Math.max(g, c), yazi: `${sayi(Math.max(g, c))} MW`, kapali: /devrede değil|kullanılmıyor/.test(d) }))));

function ulkeCiz() {
  const u = ULKELER[D.ulke], v = ULKELER[D.diger];
  id('dnUlke').value = D.ulke; id('dnDiger').value = D.diger;
  id('dnKar').innerHTML = [u, v].map(x => `<h3>${x.ad}, ${x.yil}: ${sayi(toplam(x))} TWh üretim</h3>${karisim(x)}`).join('') + `<p class="lejant">${lejant(KAYNAK.map(([a, r]) => [a, r]))}</p>`;
  const sat = (ad, f) => `<tr><td>${ad}</td><td>${f(u)}</td><td>${f(v)}</td></tr>`;
  id('dnTablo').innerHTML = `<thead><tr><th></th><th>${u.ad}</th><th>${v.ad}</th></tr></thead><tbody>` + KAYNAK.map(([ad], i) => sat(ad, x => `%${sayi(100 * x.uretim[i] / toplam(x), 1)}`)).join('') +
    sat('Kişi başı tüketim', x => sayi(x.talep / x.nufus * 1000) + ' kWh/yıl') + sat('Net ithalat', x => (x.ithalat == null ? yok : x.ithalat < 0 ? `${sayi(-x.ithalat, 1)} TWh satıyor` : `${sayi(x.ithalat, 1)} TWh alıyor`)) + sat('Karbon', x => sayi(x.karbon) + ' g/kWh') +
    sat('Evin ödediği fiyat', x => (x.ev ? sayi(x.ev, 3) + ' €/kWh' : yok)) + sat('Toptan fiyat, son 30 gün', x => (x.toptan ? sayi(x.toptan) + ' €/MWh' : yok)) + '</tbody>';
  const enU = u.uretim.indexOf(Math.max(...u.uretim)), enV = v.uretim.indexOf(Math.max(...v.uretim));
  id('dnYazi').textContent = (enU === enV ? `${u.ad} ve ${v.ad} en çok ${KAYNAK[enU][0].toLocaleLowerCase('tr')} kullanıyor (%${sayi(100 * u.uretim[enU] / toplam(u))} ve %${sayi(100 * v.uretim[enV] / toplam(v))}). ` : `${u.ad} en çok ${KAYNAK[enU][0].toLocaleLowerCase('tr')} kullanıyor (%${sayi(100 * u.uretim[enU] / toplam(u))}), ${v.ad} ise ${KAYNAK[enV][0].toLocaleLowerCase('tr')} (%${sayi(100 * v.uretim[enV] / toplam(v))}). `) + (u.karbon === v.karbon ? '' : `Bir kWh elektriğin karbonu ${u.karbon > v.karbon ? u.ad : v.ad} için ${sayi(Math.max(u.karbon, v.karbon) / Math.min(u.karbon, v.karbon), 1)} kat fazla.`);
  komsuCiz(u);
}
function komsuCiz(u) {
  const s = id('dnSvg'), L = komsular(D.ulke); s.replaceChildren();
  const cx = 330, cy = 215;
  L.forEach((k, i) => {
    const a = -Math.PI / 2 + 2 * Math.PI * (i + .5) / L.length, kos = Math.cos(a), x = cx + 250 * Math.sign(kos) * Math.abs(kos) ** .7, y = cy + 165 * Math.sin(a), sec = !!ULKELER[k.kim];
    el('line', { x1: cx, y1: cy, x2: x, y2: y, stroke: k.kapali ? '#9AA8B4' : '#257de0', 'stroke-width': k.kapali || !k.mw ? 2 : 2 + Math.min(14, k.mw / 350), 'stroke-dasharray': k.kapali ? '6 6' : 'none' }, s);
    const g = el('g', sec ? { class: 'hit', tabindex: 0, role: 'button', 'aria-label': adi(k.kim) + ' seç' } : {}, s);
    el('rect', { x: x - 72, y: y - 23, width: 144, height: 46, rx: 6, fill: '#fff', stroke: sec ? '#1D5FD1' : '#9AA8B4', 'stroke-width': 1.5, class: 'cip' }, g);
    el('text', { x, y: y - 3, 'text-anchor': 'middle', style: 'font-weight:600' }, g, adi(k.kim)); el('text', { x, y: y + 15, 'text-anchor': 'middle', style: 'font-size:12.5px;fill:#4C5C69' }, g, k.yazi);
    if (sec) { const f = () => { D.ulke = k.kim; if (D.diger === k.kim) D.diger = 'TR'; hepsi(); }; g.addEventListener('click', f); g.addEventListener('keydown', e => { if (e.key === 'Enter') f(); }); }
  });
  el('rect', { x: cx - 78, y: cy - 27, width: 156, height: 54, rx: 6, fill: '#14212B' }, s); el('text', { x: cx, y: cy + 6, 'text-anchor': 'middle', style: 'fill:#fff;font-weight:700;font-size:17px' }, s, u.ad);
  id('dnKomsuNot').textContent = D.ulke === 'TR' ? 'Kesikli çizgi: bağlantı var ama kullanılmıyor. Kaynak: Ember, 2026. Eylülde açılan Birecik - Halep hattı Suriye için 500 MW daha ekliyor, tabloda henüz yok.' : L.length ? '"Al" ve "ver", o yönde ticarete açık yaklaşık kapasitedir (NTC, 2024). Kaynak: Ember; orada olmayan hatlarda Electricity Maps. Bu sayılar sabit değildir: Orta Avrupa’da kapasite her gün akış tabanlı yöntemle yeniden hesaplanır.' : 'Bu seçim için sınır bağlantısı verisi yok.';
}
function krizCiz() {
  id('dnKriz').innerHTML = KRIZ.map((k, i) => `<label class="secenek"><input type="checkbox" data-kriz="${i}"${D.kriz.includes(i) ? ' checked' : ''}><span>${k.ad}</span></label>`).join('');
  const u = ULKELER[D.ulke], r = krizHesapla(u, D.kriz), v = krizHesapla(ULKELER[D.diger], D.kriz);
  id('dnKrizSonuc').innerHTML = !D.kriz.length ? 'Bir ya da birkaç durum seç. Birlikte de seçebilirsin.' : `${u.ad} için talebin <b>%${sayi(100 * r.oran, 1)}</b> kadarı karşılıksız kalır. Bunu kapatmak için ortalama <b>${sayi(r.gw, 1)} GW</b> başka kaynak ya da tasarruf gerekir. ${ULKELER[D.diger].ad} için bu oran %${sayi(100 * v.oran, 1)}.`;
  const bar = Object.entries(ULKELER).filter(([k]) => k !== 'W').map(([k, x]) => [k, x.ad, krizHesapla(x, D.kriz).oran]).sort((a, b) => b[2] - a[2]).slice(0, 8);
  id('dnKrizBar').innerHTML = D.kriz.length ? '<h3>En çok etkilenen sekiz ülke</h3>' + bar.map(([k, ad, o]) => `<div class="bar"><span>${k === D.ulke ? `<b>${ad}</b>` : ad}</span><i style="width:${100 * o / Math.max(bar[0][2], .001)}%"></i><b>%${sayi(100 * o, 1)}</b></div>`).join('') : '';
}
const TRG = [['akarsu', 'Akarsu', '#7db3ee'], ['sabit', 'Jeotermal ve diğer', '#008a17'], ['nukleer', 'Nükleer', '#6a4ce2'], ['linyit', 'Linyit', '#8a4b1f'], ['komur', 'İthal kömür', '#c08457'], ['ruzgar', 'Rüzgâr', '#00b894'], ['gunes', 'Güneş', '#f2a600'], ['baraj', 'Baraj', '#257de0'], ['gaz', 'Doğal gaz', '#ee7fac']];
const AY = [['gunes', 'Güneş kurulu gücü', 0, 4, .25], ['ruzgar', 'Rüzgâr kurulu gücü', 0, 4, .25], ['su', 'Barajlardaki su', .4, 1.4, .1], ['nukleer', 'Nükleer', 0, 9.6, 1.2]];
function gunCiz() {
  const T = TR_GUN[D.gun], o = gunDagit(D.gun, D.a), saat = Array.from({ length: 24 }, (_, i) => i + .5);
  document.querySelectorAll('[data-dngun]').forEach(b => b.setAttribute('aria-pressed', b.dataset.dngun === D.gun));
  for (const [k] of AY) { id('dn_' + k).value = D.a[k]; id('dn_' + k + 'D').textContent = k === 'su' ? `%${sayi(D.a.su * 100)}` : k === 'nukleer' ? `${sayi(D.a.nukleer, 1)} GW` : `${sayi(T.kurulu[k] * D.a[k] / 1000, 1)} GW`; }
  const top = saat.map(() => 0), seri = [], goster = TRG.filter(([k]) => o[k].some(x => x > 1));
  for (const [k, ad, renk] of goster) { const taban = top.map(x => x); o[k].forEach((x, h) => { top[h] += x / 1000; }); seri.push({ ad, y: [...top], deger: o[k].map(x => x / 1000), taban, renk, alan: 1, saydam: .92 }); }
  seri.push({ ad: 'Tüketim', y: T.tuketim.map(x => x / 1000), renk: '#14212B', kontur: 1 });
  id('dnGunO').innerHTML = lejant([...goster.map(([, ad, r]) => [ad, r]), ['Tüketim', '#14212B', 1]]);
  grafikCiz(id('dnGun'), { saat, seri, kapsa: [0], basamak: 0, basamakIpucu: 1 });
  const t = k => o[k].reduce((a, b) => a + b, 0) / 1000, sum = T.tuketim.reduce((a, b) => a + b, 0) / 1000;
  const gazTepe = Math.max(...o.gaz) / 1000, co2 = t('linyit') * 1.0 + t('komur') * .9 + t('gaz') * .4;
  id('dnGunYazi').textContent = `Günün tüketimi ${sayi(sum)} GWh. Güneş ve rüzgâr bunun %${sayi(100 * (t('gunes') + t('ruzgar')) / sum)} kadarını, su %${sayi(100 * (t('baraj') + t('akarsu')) / sum)} kadarını veriyor. Gaz santrallerinden ${sayi(t('gaz'))} GWh alınıyor, en çok ${sayi(gazTepe, 1)} GW. Yakıttan çıkan karbon yaklaşık ${sayi(co2)} bin ton.` +
    (t('fazla') > .5 ? ` ${sayi(t('fazla'))} GWh fazla kalıyor: satılmalı, depolanmalı ya da üretim kısılmalı.` : '') + (t('acik') > .5 ? ` ${sayi(t('acik'))} GWh karşılanamıyor.` : '');
}
/* yüksek gerilim: aynı gücü farklı gerilimle taşı */
function hatCiz() {
  const P = +id('dnP').value, L = +id('dnL').value; id('dnPD').textContent = sayi(P) + ' MW'; id('dnLD').textContent = sayi(L) + ' km';
  id('dnHat').innerHTML = [34.5, 154, 400].map(U => { const I = P * 1000 / (Math.sqrt(3) * U * .95), n = U === 400 ? 3 : 1, R = .06 * L / n, k = 3 * I * I * R / 1e6, y = 100 * k / P; return `<tr><td>${sayi(U, U < 100 ? 1 : 0)} kV</td><td>${sayi(I)} A</td><td class="${y > 10 ? 'asim' : ''}">${y > 100 ? 'taşınamaz' : sayi(k, 1) + ' MW'}</td><td class="${y > 10 ? 'asim' : ''}">${y > 100 ? '-' : '%' + sayi(y, 1)}</td></tr>`; }).join('');
}
const sakla = () => yazKayit('atolye-dunya', D);
const hepsi = () => { ulkeCiz(); krizCiz(); sakla(); };
id('dnUlke').innerHTML = id('dnDiger').innerHTML = sirali.map(([k, u]) => `<option value="${k}">${u.ad}</option>`).join('');
id('dnUlke').onchange = e => { D.ulke = e.target.value; hepsi(); }; id('dnDiger').onchange = e => { D.diger = e.target.value; hepsi(); };
id('dnKriz').onchange = () => { D.kriz = [...document.querySelectorAll('[data-kriz]:checked')].map(x => +x.dataset.kriz); krizCiz(); sakla(); };
id('dnAyar').innerHTML = AY.map(([k, ad, a, b, s]) => `<label class="kayar" for="dn_${k}"><span>${ad}<b id="dn_${k}D"></b></span><input id="dn_${k}" type="range" min="${a}" max="${b}" step="${s}"></label>`).join('');
id('dnAyar').oninput = () => { for (const [k] of AY) D.a[k] = +id('dn_' + k).value; gunCiz(); sakla(); };
id('dnGunSec').onclick = e => { if (e.target.dataset.dngun) { D.gun = e.target.dataset.dngun; gunCiz(); sakla(); } if (e.target.id === 'dnSifir') { D.a = { gunes: 1, ruzgar: 1, su: 1, nukleer: 0 }; gunCiz(); sakla(); } };
id('dnP').oninput = id('dnL').oninput = hatCiz;
id('dnGundem').innerHTML = GUNDEM.map(g => `<div class="haber"><time>${g.t}</time><div><h3>${g.b}</h3><p>${g.m}</p><p><b>Ne öğretir?</b> ${g.d}</p><p class="not">${g.k.map(([a, l]) => `<a href="${l}" target="_blank" rel="noopener">${a}</a>`).join(', ')} <button data-git="${g.c}" style="margin-left:8px">${ULKELER[g.c].ad} verisini aç</button></p></div></div>`).join('');
id('dnGundem').onclick = e => { const k = e.target.dataset.git; if (k) { D.ulke = k; if (D.diger === k) D.diger = 'HU'; hepsi(); id('dunya').scrollIntoView(); } };
SAYFA.dunya = () => { hepsi(); gunCiz(); hatCiz(); };
}
