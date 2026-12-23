/* Kaynakça: atölyedeki her gerçek verinin nereden geldiği. Gündem haberleri dunya.js içindeki GUNDEM listesinden eklenir.
 * bag yoksa listede "bağlantı yok" yazar; yer: atölyede nerede kullanıldığı. */
const KAYNAKCA = [
  { g: 'Ülkeler ve sınır hatları', l: [
    { kim: 'Our World in Data', ad: 'Energy Data (Ember verisini de içerir)', bag: 'https://raw.githubusercontent.com/owid/energy-data/master/README.md', yer: 'Dünya: ülkelerin üretimi, tüketimi, net ithalatı ve karbon yoğunluğu' },
    { kim: 'Ember', ad: 'Europe Electricity Interconnection Data (2024 kapasiteleri, CC BY 4.0)', bag: 'https://ember-energy.org/data/europe-electricity-interconnection-data', yer: 'Dünya: Almanya ve öbür Avrupa ülkelerinin komşu hatları, iki yönlü MW' },
    { kim: 'Ember', ad: 'Europe Electricity Interconnection Data Tool, Methodology (2025)', bag: 'https://files.ember-energy.org/public-downloads/europe_interconnection_data_tool/Ember%20Europe%20Electricity%20Interconnection%20Data%20Tool%20-%20Methodology.pdf', yer: 'Dünya: sınır kapasitesinin nasıl belirlendiği' },
    { kim: 'Ember', ad: 'Türkiye, enterkonneksiyon sayesinde 20 ayda 500 milyon dolarlık elektrik ihraç etti (2026)', bag: 'https://ember-energy.org/tr/analizler/turkiye-enterkonneksiyon-sayesinde-20-ayda-500-milyon-dolarlik-elektrik-ihrac-etti/', yer: 'Dünya: Türkiye’nin komşu hatları' },
    { kim: 'Electricity Maps', ad: 'electricitymaps-contrib, config/exchanges', bag: 'https://github.com/electricitymaps/electricitymaps-contrib', yer: 'Dünya: Ember’de olmayan hatların kapasitesi' },
  ] },
  { g: 'Fiyat ve tarife', l: [
    { kim: 'EPİAŞ', ad: 'Günlük bülten, 5 Aralık 2026', bag: 'https://www.epias.com.tr/wp-content/uploads/2026/12/epias-bulten-05.12.2026.pdf', yer: 'İlçe ve Dünya: kış günü PTF, SMF, dengesizlik fiyatı, saatlik tüketim ve üretim' },
    { kim: 'EPİAŞ', ad: 'Günlük bülten, 20 Mayıs 2026', bag: 'https://www.epias.com.tr/wp-content/uploads/2026/05/epias-bulten-20.05.2026.pdf', yer: 'İlçe ve Dünya: bahar günü, aynı veriler' },
    { kim: 'EPDK', ad: 'Mesken tarifesi, 4 Nisan 2026’dan beri geçerli', yer: 'Ev: fatura hesabı' },
    { kim: 'EPDK', ad: 'Mesken abonesinin ortalama tüketimi, 2025 (basın haberinden)', yer: 'İlçe: ev başına ayda yaklaşık 200 kWh' },
    { kim: 'Milliyet Uzmanpara', ad: 'Yeni elektrik tarifesi haberi, Nisan 2026', bag: 'https://uzmanpara.milliyet.com.tr/uzmanpara/elektrik-zammi-2026-nisanda-ne-kadar-oldu-elektrige-ne-kadar-zam-geldi-iste-yeni-tarife-7565631', yer: 'Ev: sağlama. 100 kWh için 323,8 TL yazıyor, buradaki hesap da aynı sonucu veriyor' },
    { kim: 'Eurostat', ad: 'nrg_pc_204, hane elektrik fiyatları, Ocak-Haziran 2026', bag: 'https://ec.europa.eu/eurostat/cache/metadata/en/nrg_pc_204_sims.htm', yer: 'Dünya: hane fiyatları' },
    { kim: 'World Power Monitor', ad: 'Gün öncesi fiyatların 30 günlük ortalaması (ENTSO-E verisi), 23 Aralık 2026', yer: 'Dünya: toptan fiyatlar' },
  ] },
  { g: 'Şebeke ve iletkenler', l: [
    { kim: 'M. E. Baran, F. F. Wu', ad: 'Network reconfiguration in distribution systems for loss reduction and load balancing, IEEE Transactions on Power Delivery, 1989', bag: 'https://www.bohrium.com/paper-details/network-reconfiguration-in-distribution-systems-for-loss-reduction-and-load-balancing/812459254584705027-3857', yer: 'İlçe: IEEE 33 baralı şebekenin hatları ve yükleri' },
    { kim: 'pandapower', ad: 'Power System Test Cases, case33bw', bag: 'https://pandapower.readthedocs.io/en/latest/networks/power_system_test_cases.html', yer: 'İlçe: aynı şebekenin hazır verisi ve sonuçların sınanması' },
    { kim: 'Öznur Kablo', ad: 'Çelik özlü alüminyum iletkenler (kuş adları)', bag: 'https://www.oznurkablo.com.tr/en/products/Steel-Reinforced-Aluminum-Conductors-acsr', yer: 'İlçe: kesitler. Direnç değerleri firmanın kataloğundan' },
    { kim: 'Öznur Kablo', ad: 'Tam alüminyum iletkenler (çiçek adları)', bag: 'https://www.oznurkablo.com.tr/en/products/Stranded-Aluminum-Conductors-For-Aerial-Lines-aac', yer: 'İlçe ve Sokak: direnç ve kesitler' },
    { kim: 'Prysmian', ad: 'Çıplak havai hat iletkenleri kataloğu', yer: 'İlçe ve Sokak: iletkenlerin akım kapasitesi' },
    { kim: 'TÜİK', ad: 'Taşıt-Kilometre İstatistikleri 2025 (Dünya gazetesi haberi)', bag: 'https://www.dunya.com/ekonomik-veriler/turkiyede-araclar-395-milyar-kilometre-yol-yapti-en-buyuk-pay-otomobillerin-haberi-848544', yer: 'İlçe: elektrikli aracın yılda 13.581 km yol yapması' },
  ] },
  { g: 'Standartlar', l: [
    { kim: 'IEC', ad: 'IEC 60909-0:2016, üç fazlı AC sistemlerde kısa devre akımları', bag: 'https://webstore.iec.ch/en/publication/24100', yer: 'Tezgâh ve Arıza: kısa devre hesabı, gerilim katsayısı c' },
    { kim: 'IEEE', ad: 'IEEE 519-2022, Harmonic Control in Electric Power Systems', bag: 'https://standards.ieee.org/ieee/519/10677/', yer: 'Harmonik: %3 ve %5 sınırları' },
    { kim: 'CENELEC', ad: 'EN 50160, dağıtım şebekesinde gerilimin özellikleri', bag: 'https://evs.ee/en/evs-en-50160-2010-a1-a2-a3-2019-consolidated', yer: 'İlçe ve Sokak: ±%10 gerilim sınırı' },
  ] },
  { g: 'Arızalar', l: [
    { kim: 'Utah Üniversitesi', ad: 'ECE 3600 ders notu, 14. hafta', bag: 'https://my.ece.utah.edu/~ece3600/ECE3600_Week14_S23.pdf', yer: 'Arıza: arıza türlerinin payları' },
    { kim: 'Wikipedia', ad: 'Electrical fault', bag: 'https://en.wikipedia.org/wiki/Electrical_fault', yer: 'Arıza: arıza türlerinin payları' },
    { kim: 'SEL', ad: 'Teknik makale 2605', bag: 'https://selinc.com/api/download/2605/?lang=en', yer: 'Arıza: toprak arızalarının ne kadarının geçici olduğu' },
    { kim: 'İTÜ', ad: 'Topraklama ders notu', bag: 'https://web.itu.edu.tr/ozverenf/documents/topraklama.pdf', yer: 'Arıza: 20 Ω nötr direnci ve 1000 A sınırı' },
  ] },
  { g: 'Gündem haberleri', l: GUNDEM.flatMap(h => h.k.map(([kim, bag]) => ({ kim, ad: h.b + ' (' + h.t + ')', bag, yer: 'Dünya: gündem' }))) },
];

(() => {
  let no = 0;
  const satir = k => `<li value="${++no}"><b>${k.kim}</b>. ${k.bag ? `<a href="${k.bag}" target="_blank" rel="noopener">${k.ad}</a>` : `${k.ad} <span class="yok">(bağlantı yok)</span>`}<small>${k.yer}</small></li>`;
  id('kyListe').innerHTML = KAYNAKCA.map(b => `<h3>${b.g}</h3><ol class="kaynakca">${b.l.map(satir).join('')}</ol>`).join('');
  const metin = KAYNAKCA.flatMap(b => b.l).map((k, i) => `[${i + 1}] ${k.kim}. ${k.ad}.${k.bag ? ' ' + k.bag : ''}`).join('\n');
  id('kyKopya').onclick = async () => {
    try { await navigator.clipboard.writeText(metin); id('kyDurum').textContent = 'Kopyalandı.'; }
    catch { id('kyMetin').hidden = false; id('kyMetin').value = metin; id('kyMetin').select(); id('kyDurum').textContent = 'Metin aşağıda seçili, Ctrl+C ile kopyala.'; }
  };
})();
SAYFA.kaynakca = () => {};
