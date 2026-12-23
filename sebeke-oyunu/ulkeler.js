/* Ülke verileri. Dosya betikle üretildi, elle değiştirme.
 * uretim (TWh): güneş, rüzgâr, hidro, biyo+jeotermal, nükleer, doğal gaz, kömür, petrol ve diğer fosil.
 * Üretim, talep, karbon: Our World in Data / Ember, energy-data. ithalat: net, TWh.
 * ev: hane fiyatı EUR/kWh, vergiler dahil, Ocak-Haziran 2026 (Eurostat nrg_pc_204).
 * toptan: gün öncesi piyasa, 23 Aralık 2026'ya kadar 30 günlük ortalama, EUR/MWh (ENTSO-E, World Power Monitor). */
const ULKELER = {
  TR: { ad: 'Türkiye', yil: 2025, uretim: [37.25, 39.42, 57.27, 19.13, 0, 78.36, 121.4, 1.03], talep: 351.9, ithalat: -1.9, karbon: 475, nufus: 87.7, ev: 0.066, toptan: null },
  HU: { ad: 'Macaristan', yil: 2025, uretim: [10.98, 0.6, 0.23, 2.4, 16.1, 8.15, 1.38, 0.4], talep: 48.9, ithalat: 8.7, karbon: 163, nufus: 9.6, ev: 0.114, toptan: 293.78 },
  DE: { ad: 'Almanya', yil: 2025, uretim: [89.62, 136.03, 19.56, 50.53, 0, 82.67, 103.15, 18.91], talep: 520.3, ithalat: 19.8, karbon: 330, nufus: 84.1, ev: 0.362, toptan: 235.33 },
  FR: { ad: 'Fransa', yil: 2025, uretim: [31.82, 46.49, 59.41, 10.84, 392.07, 17.25, 1.74, 10.36], talep: 476.7, ithalat: -93.3, karbon: 41, nufus: 66.7, ev: 0.249, toptan: 217.45 },
  ES: { ad: 'İspanya', yil: 2025, uretim: [62.9, 58.76, 32.74, 6.41, 54.07, 62.06, 0.92, 10.03], talep: 275.1, ithalat: -12.8, karbon: 154, nufus: 47.9, ev: 0.251, toptan: 189.0 },
  PT: { ad: 'Portekiz', yil: 2025, uretim: [8.86, 13.67, 15.18, 3.68, 0, 8.39, 0, 1.35], talep: 60.4, ithalat: 9.3, karbon: 128, nufus: 10.4, ev: 0.237, toptan: 192.87 },
  IT: { ad: 'İtalya', yil: 2025, uretim: [44.63, 21.48, 41.7, 21.3, 0, 125.05, 3.73, 6.81], talep: 311.6, ithalat: 46.9, karbon: 285, nufus: 59.1, ev: 0.314, toptan: null },
  GR: { ad: 'Yunanistan', yil: 2025, uretim: [12.92, 11.91, 3.42, 0.71, 0, 22.39, 2.74, 4.18], talep: 55.6, ithalat: -2.7, karbon: 315, nufus: 9.9, ev: 0.24, toptan: 261.96 },
  BG: { ad: 'Bulgaristan', yil: 2025, uretim: [6.89, 1.32, 2.53, 1.71, 14.85, 1.85, 8.55, 0.26], talep: 36.5, ithalat: -1.4, karbon: 276, nufus: 6.7, ev: 0.134, toptan: 287.87 },
  RO: { ad: 'Romanya', yil: 2025, uretim: [4.88, 5.97, 12.09, 0.49, 10.2, 9.32, 6.68, 0.18], talep: 54.4, ithalat: 4.6, karbon: 251, nufus: 18.9, ev: 0.284, toptan: 298.05 },
  AT: { ad: 'Avusturya', yil: 2025, uretim: [10.31, 8.31, 37.93, 4.66, 0, 8.74, 0, 3.27], talep: 75.8, ithalat: 2.6, karbon: 117, nufus: 9.1, ev: 0.326, toptan: 274.17 },
  SK: { ad: 'Slovakya', yil: 2025, uretim: [0.7, 0, 3.16, 1.59, 19.33, 3.28, 0.31, 0.73], talep: 26.8, ithalat: -2.4, karbon: 95, nufus: 5.5, ev: 0.199, toptan: 281.46 },
  SI: { ad: 'Slovenya', yil: 2025, uretim: [1.54, 0.01, 4.04, 0.29, 5.83, 0.95, 2.18, 0], talep: 14.3, ithalat: -0.5, karbon: 183, nufus: 2.1, ev: 0.212, toptan: 272.05 },
  HR: { ad: 'Hırvatistan', yil: 2025, uretim: [1.29, 3.15, 5.77, 1.0, 0, 2.76, 0.73, 0], talep: 20.1, ithalat: 5.3, karbon: 158, nufus: 3.8, ev: 0.182, toptan: 279.02 },
  RS: { ad: 'Sırbistan', yil: 2025, uretim: [0.16, 1.47, 8.14, 0.41, 0, 2.51, 23.82, 0.11], talep: 37.4, ithalat: 0.8, karbon: 696, nufus: 6.7, ev: 0.12, toptan: 284.26 },
  UA: { ad: 'Ukrayna', yil: 2022, uretim: [5.08, 1.42, 11.02, 0.78, 62.18, 7.18, 23.32, 0.53], talep: 111.6, ithalat: 0.1, karbon: 250, nufus: 41.0, ev: null, toptan: null },
  PL: { ad: 'Polonya', yil: 2025, uretim: [19.55, 24.62, 1.7, 8.72, 0, 24.82, 87.32, 6.53], talep: 174.3, ithalat: 1.1, karbon: 589, nufus: 38.1, ev: 0.3, toptan: 247.85 },
  CZ: { ad: 'Çekya', yil: 2025, uretim: [4.39, 0.57, 1.71, 6.05, 31.94, 4.08, 26.6, 0.16], talep: 68.0, ithalat: -7.5, karbon: 401, nufus: 10.6, ev: 0.288, toptan: 254.87 },
  NL: { ad: 'Hollanda', yil: 2025, uretim: [28.5, 33.7, 0.05, 6.85, 3.99, 47.09, 9.55, 5.23], talep: 121.1, ithalat: -13.8, karbon: 254, nufus: 18.3, ev: 0.244, toptan: 228.6 },
  BE: { ad: 'Belçika', yil: 2025, uretim: [10.45, 13.72, 0.44, 3.77, 24.11, 15.7, 0, 4.7], talep: 86.6, ithalat: 13.7, karbon: 150, nufus: 11.8, ev: 0.358, toptan: 224.91 },
  CH: { ad: 'İsviçre', yil: 2025, uretim: [7.89, 0.14, 33.99, 2.08, 19.42, 0.27, 0, 1.23], talep: 65.1, ithalat: 0.1, karbon: 39, nufus: 9.0, ev: null, toptan: 246.0 },
  DK: { ad: 'Danimarka', yil: 2025, uretim: [4.45, 19.21, 0.02, 6.68, 0, 0.81, 0.89, 1.24], talep: 40.7, ithalat: 7.4, karbon: 114, nufus: 6.0, ev: 0.238, toptan: null },
  SE: { ad: 'İsveç', yil: 2025, uretim: [4.43, 38.9, 68.24, 9.96, 47.1, 0.11, 0, 1.97], talep: 137.1, ithalat: -33.6, karbon: 35, nufus: 10.7, ev: 0.306, toptan: null },
  NO: { ad: 'Norveç', yil: 2025, uretim: [0.53, 13.56, 144.77, 0.34, 0, 0.9, 0, 0.71], talep: 137.7, ithalat: -23.1, karbon: 28, nufus: 5.6, ev: 0.199, toptan: null },
  FI: { ad: 'Finlandiya', yil: 2025, uretim: [0.98, 22.58, 12.44, 10.47, 32.82, 0.95, 0.16, 1.9], talep: 87.8, ithalat: 5.5, karbon: 57, nufus: 5.6, ev: 0.269, toptan: 89.26 },
  IE: { ad: 'İrlanda', yil: 2025, uretim: [1.47, 11.76, 0.65, 1.02, 0, 14.97, 0.16, 0.92], talep: 37.6, ithalat: 6.7, karbon: 257, nufus: 5.3, ev: 0.387, toptan: 230.77 },
  GB: { ad: 'Birleşik Krallık', yil: 2025, uretim: [19.32, 85.84, 5.55, 41.21, 36.38, 90.91, 0.33, 12.77], talep: 321.4, ithalat: 29.1, karbon: 217, nufus: 69.6, ev: null, toptan: null },
  GE: { ad: 'Gürcistan', yil: 2025, uretim: [0.03, 0.08, 10.64, 0, 0, 2.75, 0, 0], talep: 14.7, ithalat: 1.2, karbon: 146, nufus: 3.8, ev: 0.073, toptan: null },
  IR: { ad: 'İran', yil: 2025, uretim: [0.9, 1.25, 13.03, 0.03, 7.35, 354.39, 0.73, 18.1], talep: 395.6, ithalat: -0.2, karbon: 660, nufus: 92.4, ev: null, toptan: null },
  IQ: { ad: 'Irak', yil: 2024, uretim: [0.43, 0, 2.0, 0, 0, 79.3, 0, 68.0], talep: 156.8, ithalat: 7.1, karbon: 683, nufus: 46.0, ev: null, toptan: null },
  CN: { ad: 'Çin', yil: 2025, uretim: [1174.96, 1135.44, 1397.06, 213.01, 487.61, 334.17, 5751.56, 89.55], talep: 10563.9, ithalat: -19.5, karbon: 525, nufus: 1416.1, ev: null, toptan: null },
  IN: { ad: 'Hindistan', yil: 2025, uretim: [195.99, 103.98, 177.97, 23.04, 53.83, 48.54, 1474.15, 4.1], talep: 2082.8, ithalat: 1.2, karbon: 670, nufus: 1463.9, ev: null, toptan: null },
  JP: { ad: 'Japonya', yil: 2025, uretim: [101.06, 12.85, 73.9, 54.92, 94.09, 337.57, 330.08, 25.39], talep: 1029.9, ithalat: 0.0, karbon: 477, nufus: 123.1, ev: null, toptan: null },
  KR: { ad: 'Güney Kore', yil: 2025, uretim: [37.8, 3.64, 3.8, 19.69, 184.67, 174.58, 194.53, 5.95], talep: 624.7, ithalat: 0.0, karbon: 417, nufus: 51.7, ev: null, toptan: null },
  BR: { ad: 'Brezilya', yil: 2025, uretim: [88.64, 117.58, 388.63, 55.12, 15.87, 54.85, 17.19, 12.65], talep: 762.1, ithalat: 11.6, karbon: 110, nufus: 212.8, ev: null, toptan: null },
  US: { ad: 'ABD', yil: 2025, uretim: [388.82, 464.39, 241.7, 63.89, 784.78, 1807.34, 737.15, 31.72], talep: 4535.8, ithalat: 16.0, karbon: 384, nufus: 347.3, ev: null, toptan: null },
  W: { ad: 'Dünya', yil: 2025, uretim: [2778.64, 2713.14, 4434.97, 799.74, 2811.57, 6921.14, 10471.53, 841.62], talep: 31772.3, ithalat: null, karbon: 458, nufus: 8231.6, ev: null, toptan: null },
};
const DIGER_ULKE = {"AD": "Andorra", "AL": "Arnavutluk", "AM": "Ermenistan", "AX": "Åland", "AZ": "Azerbaycan", "BY": "Belarus", "EE": "Estonya", "JE": "Jersey", "LT": "Litvanya", "LU": "Lüksemburg", "MA": "Fas", "MD": "Moldova", "ME": "Karadağ", "MK": "Kuzey Makedonya", "MT": "Malta", "BA": "Bosna Hersek", "XK": "Kosova", "SY": "Suriye", "IM": "Man Adası", "NP": "Nepal", "BD": "Bangladeş", "BT": "Butan", "AR": "Arjantin", "UY": "Uruguay", "PY": "Paraguay", "CA": "Kanada", "MX": "Meksika"};
// Sınır bağlantıları, MW. [soldan sağa, sağdan sola]: 2024 ticari kapasite (NTC), Ember Europe Electricity Interconnection Data, CC BY 4.0.
// Tek sayı: Electricity Maps, config/exchanges. null: ikisinde de sayı yok.
const BAGLANTI = {"BG_MK": [450, 400], "FR_GB": [4000, 4000], "CH_IT": [4422, 1910], "DE_LU": [2300, 2300], "RS_XK": [600, 500], "AD_ES": 125, "GB_NL": [1000, 1000], "FR_IT": [5100, 3300], "MK_RS": [600, 630], "DE_PL": [500, 3000], "GR_IT": [500, 500], "DE_SE": [615, 615], "CZ_SK": [2000, 1200], "RO_RS": [500, 500], "AX_FI": 110, "AL_GR": [400, 400], "AZ_GE": null, "AT_HU": [800, 800], "GB_IE": [900, 900], "DE_FR": [3000, 3000], "DE_NL": [3950, 3950], "AT_CZ": [900, 900], "CZ_PL": [800, 800], "DK_NL": [700, 700], "AX_SE": 80, "AM_GE": null, "BA_HR": [1200, 1200], "FR_LU": null, "GR_MK": [500, 500], "ES_MA": [380, 900], "AT_DE": [4900, 4900], "ES_PT": [4000, 2950], "HU_UA": [680, 220], "HR_HU": [1000, 1000], "CH_DE": [4000, 2200], "ME_RS": [300, 300], "PL_SE": [600, 600], "PL_SK": [600, 600], "AD_FR": null, "RO_UA": [255, 82], "AT_SI": [950, 950], "IQ_IR": null, "CA_US": null, "IT_ME": [600, 600], "IN_NP": null, "FI_NO": [80, 80], "BA_RS": [800, 800], "BR_PY": null, "GB_IM": 65, "LT_PL": [500, 642], "MD_RO": [82, 255], "HU_RS": [1000, 1000], "BE_NL": [1400, 950], "AL_RS": [400, 400], "DE_DK": [3500, 3485], "PL_UA": [255, 82], "FR_JE": 263, "AR_BR": null, "AT_IT": [625, 145], "DK_NO": [1632, 1632], "MX_US": null, "DK_SE": [2415, 2015], "CZ_DE": [2800, 2600], "BE_GB": [1000, 1000], "BT_IN": null, "GB_NO": [1400, 1400], "IT_SI": [680, 753], "BG_RS": [400, 400], "NL_NO": [640, 640], "LT_SE": [500, 700], "HU_SK": [1900, 2600], "HR_SI": [2000, 2000], "HR_RS": [300, 300], "AT_CH": [1200, 1200], "NO_SE": [3645, 3945], "CH_FR": [1300, 3200], "BR_UY": null, "EE_FI": [1016, 1016], "BE_LU": [300, 180], "ES_FR": [2300, 2700], "BE_DE": [1000, 1000], "SK_UA": [600, 600], "BE_FR": [650, 2000], "BG_GR": [1200, 1100], "DK_GB": [800, 800], "HU_SI": [700, 700], "AM_IR": null, "BY_UA": 900, "HU_RO": [500, 800], "IT_MT": [225, 225], "DE_NO": [1400, 1400], "BD_IN": null, "MD_UA": [600, 600], "FI_SE": [1470, 2400], "BG_RO": [1700, 1800], "AL_ME": [300, 300], "AL_XK": [550, 350], "BA_ME": [500, 500], "ME_XK": [700, 700], "MK_XK": [600, 700]};
// Türkiye için Ember (2026): [ülke, ithalat MW, ihracat MW, durum]
const TR_BAGLANTI = [
  ['BG', 434, 334, 'Avrupa ile senkron'], ['GR', 216, 166, 'Avrupa ile senkron'], ['GE', 700, 700, 'çalışıyor'],
  ['IQ', 0, 600, 'yalnız ihracat'], ['SY', 0, 300, 'yalnız ihracat'], ['IR', 600, 600, 'devrede değil'],
  ['AZ', 75, 40, 'Nahçıvan, devrede değil'], ['AM', 0, 0, 'hat var, kullanılmıyor'],
];
if (typeof module !== 'undefined') module.exports = { ULKELER, BAGLANTI, DIGER_ULKE, TR_BAGLANTI };
