# Güç Sistemleri Atölyesi

Şebeke çizerek, ülkeleri karşılaştırarak ve bir evin faturasına inerek güç sistemlerini öğreten tarayıcı uygulaması.
Kurulum yok: `index.html` dosyasını tarayıcıda aç.

## Dosyalar, okuma sırasıyla

| Dosya | Ne yapar |
|---|---|
| `cozucu.js` | Newton-Raphson güç akışı, 3 faz kısa devre, en iyi anahtar düzenini arama |
| `tezgah.js` | Kendi şebekeni çizme, elle hesap, Newton-Raphson adımları |
| `ariza.js` | Arıza laboratuvarı: simetrili bileşenler, koruma, kesinti, bilgi notu, sebep sonuç tablosu |
| `harmonik.js` | Frekans taraması ve harmonik yük akışı |
| `notlar.js` | İngilizce soru, Türkçe açıklama biçiminde çalışma notları |
| `ulkeler.js`, `dunya.js` | Ülke verileri, komşu bağlantıları, kritik durumlar, Türkiye'nin bir günü, gündem |
| `sehir.js`, `harita.js`, `oyun.js` | 33 baralı ilçe: yükler, araç, güneş, rüzgâr, PTF, SMF, tatbikat |
| `sokak.js` | 400/230 V dört telli hat: faz dengesi, nötr akımı |
| `ev.js` | Cihazlar, LED, tarifeler, fatura |
| `kaynakca.js` | Kaynakça listesi ve kopyalama |
| `grafik.js`, `ana.js`, `stil.css` | Çizgi grafikleri, bölümler arası geçiş, görünüm |

## Sınama

`node test/dogrula.js` sonuçları pandapower ve bağımsız numpy hesabıyla karşılaştırır.

## Gerçek veri ve varsayım

Ülke üretimleri Our World in Data ve Ember, sınır kapasiteleri Ember Europe Electricity Interconnection Data (NTC, 2024; CC BY 4.0) ve Electricity Maps, hane fiyatları Eurostat, piyasa fiyatları EPİAŞ günlük bülteni (5 Aralık 2026 ve 20 Mayıs 2026), mesken tarifesi EPDK (4 Nisan 2026), iletkenler Öznur ve Prysmian katalogları.
Bağlantılı tam liste: sayfadaki Kaynakça bölümü (`kaynakca.js`).
Saatlik yük eğrileri, cihaz süreleri, hat uzunlukları ve akım sınırları varsayımdır; kodda VARSAYIM diye işaretlidir.
Fiyatlar canlı değildir. Öğrenme aracıdır, proje hesabının yerine geçmez.
