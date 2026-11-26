# Alan Adı ve Yayın Rehberi
Tarih: 2026-11-25 · Bu adımları **siz** yapacaksınız; hesap açma ve ödeme benim yetkimde değil.

## 1. Alan adı seçimi
RDAP (Verisign resmi kayıt sorgusu) ile 2026-11-25'te kontrol edildi. "Boş" = kayıtlı değil; satın alırken tekrar kontrol edin.

| Alan adı | Durum | Yorum |
|---|---|---|
| **adaonburo.com** | Boş | **Önerim.** "Ada" = Kıbrıs, "Ön Büro" = ürünün kendisi. Kısa, Türkçe okunuşu net. |
| kibrisonburo.com | Boş | Daha açık ama daha uzun. |
| adafrontdesk.com | Boş | Yabancı müşteri ağırlıklı olursak. |
| cyfrontdesk.com | Boş | Kısa, İngilizce. ".cy" Güney'i çağrıştırabilir. |
| klinikonburo.com | Boş | Yalnızca klinik odaklı; ileride emlakçılara satışta dar kalır. |
| klinikvitrin.com, onburo.com, adavitrin.com, adaclinic.com | **Dolu** | — |

Seçtiğiniz adı `site/config.json` içindeki `brand` ve `domain` alanlarına yazın.

## 2. Maliyet (onayınızla yapılacak harcama)
| Kalem | Tutar | Not |
|---|---|---|
| .com alan adı (Cloudflare Registrar) | ~10,46 $/yıl | Kâr payı eklemeden satıyor, yenileme fiyatı aynı. [whtop](https://www.whtop.com/plans/cloudflare.com/135912), [Cloudflare](https://www.cloudflare.com/id-id/products/registrar) |
| Barındırma (Cloudflare Pages) | 0 $ | Statik site, ücretsiz plan yeterli |
| **Toplam** | **~10,5 $/yıl** | |

Satın aldıktan sonra panelde **Gelir / gider → Gider** olarak girin (açıklama: "Alan adı", kategori: "alan adı").

## 3. Adım adım kurulum (~20 dakika)
1. **Cloudflare hesabı açın:** cloudflare.com → Sign up. Şifrenizi ve doğrulama kodunu siz girin.
2. **Alan adını alın:** Panel → *Domain Registration* → *Register Domains* → `adaonburo.com` → ödeme. Bu bir yıllık ve geri alınamaz bir ödemedir.
3. **Bilgileri doldurun:** `site/config.json` içinde `ownerName`, `phone`, `whatsapp` (yalnızca rakam, örn. `905xxxxxxxxx`) ve `email` alanlarını doldurun.
4. **Siteyi derleyin:**
   ```
   node site/build.mjs
   ```
   Sonra yayın öncesi kontrolü çalıştırın:
   ```
   node site/check.mjs
   ```
   En altta **"Yayına hazır."** yazmalı. "HATA" görürseniz yayınlamayın. Mesajlardaki `{demo_link}` için çıkan **UYARI** normaldir; 8. adımda düzelir. Çıktı `site/dist/` klasöründe.
5. **Yayınlayın:** Cloudflare → *Workers & Pages* → *Create* → *Pages* → *Upload assets* → proje adı `adaonburo` → `site/dist` klasörünü sürükleyin → *Deploy*.
6. **Alan adını bağlayın:** Pages projesi → *Custom domains* → `adaonburo.com` ekleyin. Alan adı Cloudflare'de olduğu için DNS otomatik kurulur.
7. **Kontrol:** `https://adaonburo.com` açılmalı, ayrıca `adaylar/demo-linkler.json` içindeki bir demo bağlantısı da çalışmalı.
8. **Mesajlara bağlantıları yazın** (panel açıkken):
   ```
   node site/build.mjs --mesajlari-guncelle
   ```
   Onay kuyruğundaki 7 mesajda `{demo_link}` gerçek adresle değişir. Ardından mesajları panelde okuyup onaylayın.

Siteyi her değiştirdiğinizde 4. ve 5. adımları tekrarlamanız yeterli.

## 4. Gerçek işletme adı taşıyan demo sayfalar için koruma
Bu sayfalar başka işletmelerin adını taşıdığı için şu önlemleri koda yerleştirdim:
- **Tahmin edilemez adres:** her demo için rastgele bir ek, örn. `/ornek/oran-dental-dis-klinigi-5aa19856/`. Bağlantıyı yalnızca o klinik bilir.
- **Arama motorlarına kapalı:** `noindex` etiketi, `X-Robots-Tag` başlığı ve `robots.txt`.
- **Açık uyarı:** her sayfanın üstünde "örnek tasarımdır, işletme tarafından yayımlanmamıştır" yazısı ve **"Kaldırılmasını isteyin"** bağlantısı var.
- **Kural:** Klinik ilgilenmezse veya 10 gün içinde yanıt vermezse demo sayfasını silin.
  - Silmek için: `adaylar/demo-veri/<klinik>.json` dosyasını silin, sonra derleyip yeniden yükleyin.
- Sayfalardaki puan, yorum sayısı, adres ve telefon kliniğin herkese açık Google profilinden alındı. Hiçbir sağlık iddiası veya uydurma yorum yok.

## 5. Yapılmayanlar
- Alan adı satın alınmadı, hesap açılmadı, hiçbir şey yayınlanmadı.
- Onay kuyruğundaki mesajlar hâlâ `{demo_link}` içeriyor; 8. adım bunları günceller.
