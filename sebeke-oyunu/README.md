# Şebeke Nöbeti

33 baralı bir dağıtım şebekesini yönettiğin simülasyon oyunu. Kurulum yok: `index.html` dosyasını tarayıcıda aç.

- **Senaryo:** elektrikli araç, çatı güneşi ve rüzgâr paylarını değiştir; 24 saatlik pik, üretim, kayıp ve gerilim grafiklerini gör, denemeleri yan yana koy.
- **Nöbet:** saat işlerken hatları açıp kapatarak kaybı, gerilimi ve yüklenmeyi yönet, arızada şehri başka yoldan besle.

## Dosyalar (okuma sırasıyla)

| Dosya | İçinde ne var |
|---|---|
| `cozucu.js` | Newton-Raphson güç akışı, halka bulma, dal değişimiyle düzen arama |
| `sehir.js` | IEEE 33 bara verisi, saatlik yük, araç, güneş ve rüzgâr eğrileri, senaryolar |
| `oyun.js` | Oyunun durumu, senaryo hesabı, nöbet kuralları ve hedefler |
| `harita.js`, `grafik.js` | Haritanın ve 24 saatlik grafiklerin çizimi |
| `test/` | Çözücünün pandapower ile karşılaştırması |

## Doğrulama

`node test/dogrula.js`. Özgün düzende 202,68 kW kayıp ve 0,9131 pu, pandapower `case33bw` ile aynı. 7, 9, 14, 32, 37 açıkken 139,55 kW.

## Varsayımlar

Hat dirençleri ve temel yükler Baran ve Wu (1989) şebekesindendir. Saatlik eğriler, araç, güneş ve rüzgâr profilleri, hat akım sınırları ve mahalle adları varsayımdır; hepsi `sehir.js` içinde VARSAYIM diye işaretlidir. Yerel üretim güç faktörü 1 kabul edilir.
Düzen araması sezgiseldir, bulduğu düzenin mutlak en iyi olduğu garanti değildir.
