# Rent a Car — Misafir Ekranı + Yönetim Paneli

Ada Ön Büro'nun rent a car ürünü. İki şekilde çalışır:

1. **Gerçek kurulum (sunuculu):** `npm start` (veya `node server.js`). Veri `data/db.json`'da, panel şifreli.
2. **Satış demosu (sunucusuz):** `build-demo.mjs` firmanın adından tek dosyalık müşteri sayfası + yönetim paneli üretir.
   Tüm iş kuralları `public/rac-core.js`'ten gelir; `public/demo-api.js` /api isteklerini tarayıcıda karşılar ve veriyi
   localStorage'da tutar. Statik barındırmada (Cloudflare Pages) çalışır. `site/build.mjs` ve `adaylar/rentacar-hazirla.mjs` bunu kullanır.

KKTC için eklenenler: TR/EN/RU müşteri ekranı (`public/i18n.js`), para birimi (EUR/TRY/GBP/USD), teslim noktası ücreti
(ör. Ercan +15 €), uzun kiralama indirimi (ör. 4+ gün %10, 8+ gün %20), tek seferlik ek hizmet (Güney'e geçiş sigortası),
WhatsApp düğmesi ve talep sonrası WhatsApp mesajı, uçuş numarası, isteğe bağlı e-posta, SSS, motosiklet/scooter çizimi.

Test: `node rentacar-app/test.mjs` (fiyat kuralı, misafir API, yönetici API, demo derleyici).

Hiçbir paket kurulumu gerektirmez (Node.js 18+ yeterli).

```
npm start
```

- Misafir ekranı: http://localhost:3000
- Yönetim paneli: http://localhost:3000/admin — ilk açılışta yönetici şifresi oluşturulur.

## Yönetim paneli

- **Genel Bakış:** filo, şu an kirada olanlar, onay bekleyen talepler (tek tıkla onay/red), bu ay ciro, 30 günlük doluluk, bugün/yarın teslim ve dönüşler, teslim süresi geçmiş kiralamalar.
- **Doluluk Takvimi:** her aracın rezervasyon ve bakım dönemleri zaman çizelgesinde. Boş alana tıklayınca o araç ve gün için rezervasyon formu açılır.
- **Rezervasyonlar:** arama, durum sekmeleri, detay (telefon / WhatsApp / e-posta bağlantıları), düzenleme, telefonla gelen rezervasyonu elle girme, özel fiyat, yönetici notu.
- **Araçlar:** ekle / düzenle / sil, fotoğraf yükleme (sürükle-bırak, kapak seçimi), donanım etiketleri, yayından kaldırma, bakıma alma.
- **Bakım & Kapatma:** aracı belirli tarihlerde kiralamaya kapatma.
- **Ayarlar:** şirket bilgileri, şubeler, ek hizmetler ve fiyatları, şifre değişikliği.

Panel 30 saniyede bir yeni talepleri kontrol eder ve bildirim gösterir.

Rezervasyon durumları: `pending` (onay bekliyor) → `confirmed` (onaylandı) → `completed` (tamamlandı) veya `cancelled` (iptal).
Aracı sadece `pending` ve `confirmed` meşgul eder. Çakışma kontrolü her kayıtta sunucuda yapılır; çakışan rezervasyon veya bakım kaydedilemez.

Şifreyi unutursanız: `data/db.json` içindeki `"admin"` alanını `{}` yapıp sunucuyu yeniden başlatın; ilk kurulum ekranı tekrar açılır.

## Yapı

| Dosya | Görev |
|---|---|
| `server.js` | API + statik dosya sunucusu |
| `seed.js` | İlk çalıştırmada `data/db.json`'u oluşturan örnek veri |
| `data/db.json` | Tüm veri (araçlar, rezervasyonlar, bloklar, şubeler, ek hizmetler). Admin paneli de bunu kullanacak. |
| `public/` | Misafir ekranı (HTML/CSS/JS) |
| `public/admin/` | Yönetim paneli |
| `public/car-art.js` | Fotoğrafsız araçlar için çizim (iki ekranın ortak dosyası) |
| `public/uploads/` | Panelden yüklenen araç fotoğrafları |

## Müsaitlik kuralı

Bir araç, seçilen `[alış, teslim)` aralığı ile çakışan şu kayıtlardan biri varsa **listede gösterilmez ve kiralanamaz**:

- `status` değeri `cancelled` olmayan rezervasyonlar (`pending` ve `confirmed` aracı meşgul eder)
- `blocks` altındaki kapalı dönemler (bakım, servis vb.)

Kontrol hem listede hem de rezervasyon gönderilirken sunucuda tekrar yapılır; aynı anda iki kişi aynı aracı isterse ikincisi reddedilir.

## API (misafir)

- `GET /api/meta` — şirket, şubeler, filtre seçenekleri
- `GET /api/cars?start=ISO&end=ISO` — tarih verilirse sadece müsait araçlar
- `GET /api/cars/:id` — araç detayı + dolu aralıklar (müşteri bilgisi olmadan)
- `GET /api/extras` — ek hizmetler
- `POST /api/reservations` — rezervasyon talebi (durum: `pending`)

`plate` ve `internalNote` alanları misafire gönderilmez.

## Araç alanları (admin paneli için)

`brand, model, year, category, plate, transmission, fuel, engine, seats, doors, luggage, color (#hex), colorName,
dailyPrice, deposit, mileageLimit, minAge, minLicenseYears, airConditioning, features[], description, images[] (URL),
bodyType (sedan | suv | van, opsiyonel), active`

Fotoğraf (`images`) yoksa araç rengine göre bir çizim gösterilir.

Test verisini sıfırlamak için: `npm run reset-data`
