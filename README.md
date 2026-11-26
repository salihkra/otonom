# Dijital Ön Büro — çalışma dosyaları

| Dosya | İçerik |
|---|---|
| `01-pazar-arastirmasi.md` | Döngü #1: kanıtlar, 20 fırsat puanı, ilk 3 model |
| `02-paketler-ve-satis-metinleri.md` | Paketler, fiyatlar (taslak), ilk temas şablonu, takip planı |
| `demo-site/` | Aday işletmeye özel demo sayfa üreticisi |
| `panel/` | Yönetim paneli + CRM (Node.js, bağımlılık yok, SQLite) |
| `reports/` | Otomatik günlük yönetici raporları |
| `03-kibris-pazar-arastirmasi.md` | Döngü #2: KKTC araştırması |
| `04-alan-adi-ve-yayin-rehberi.md` | adaonburo.com satın alma ve yayın adımları |
| `05-tam-tarama-ve-rent-a-car.md` | Döngü #3: KKTC geneli diş + rent a car taraması, 54 nitelikli aday |
| `rentacar-app/` | Rent a car ürünü: müşteri sitesi (TR/EN/RU, müsaitlik, toplam fiyat, rezervasyon talebi) + şifreli yönetim paneli (talepler, doluluk takvimi, araçlar, bakım, ayarlar). `npm start` ile sunuculu çalışır; `build-demo.mjs` aynı uygulamadan sunucusuz demo üretir; `node rentacar-app/test.mjs` |
| `adaylar/tarama.mjs` + `adaylar/TARAMA.md` | Tarama istekleri: sahip panelde sektör + şehir yazar, Claude herkese açık Google Haritalar listelerini tarayıcıda tarar, `tarama.mjs yukle` ile eler ve panele aday ekler. Mesaj göndermez; robot doğrulaması çıkarsa durur. |
| `adaylar/` | KKTC diş klinikleri, rent a car ve emlakçı adayları, tarama verisi; `rentacar-hazirla.mjs` (rent a car demo + mesaj taslağı) |
| `site/` | Yayınlanacak site: `build.mjs` (derle), `check.mjs` (yayın öncesi kontrol), `test-yayin.mjs` (uçtan uca test) |
| `satis/` | Görüşme senaryosu, teklif üretici (`node satis/teklif.mjs <aday_no>`), sözleşme taslağı, müşteri bilgi formu |

## Paneli çalıştırma
Gerekli: Node.js 22.5+ (bu bilgisayarda v26 var).

```
node panel/server.mjs
```
Ardından tarayıcıda http://localhost:4317 — yalnızca bu bilgisayardan erişilebilir. Veriler `panel/data/panel.db` içinde.

Testler: `node panel/test.mjs`

## Demo sayfa üretme
`demo-site/ornek-isletme.json` dosyasını kopyalayıp işletmenin herkese açık bilgileriyle doldurun:
```
node demo-site/generate.mjs demo-site/<isletme>.json
```
Çıktı: `demo-site/out/<isletme>.html` (sayfanın üstünde "örnek tasarım" uyarısı vardır).

## Kurallar (kodda zorunlu)
- Gelir yalnızca fatura numarasıyla ve bugün/geçmiş tarihle girilebilir.
- Bir aday, onaylanmış mesaj/teklif olmadan "gönderildi" yapılamaz.
- Acil durdurma: otomasyonları, yeni görevleri ve onayları kilitler; kuyruktaki görevleri iptal eder.
- Otomasyonlar dışarıya mesaj göndermez, para harcamaz.
