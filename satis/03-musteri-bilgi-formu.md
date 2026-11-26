# Müşteri bilgi formu (anlaşmadan sonra kliniğe gönderilir)
WhatsApp'a kopyalanabilir sürüm aşağıda. Gelen cevapları `adaylar/demo-veri/<klinik>.json` dosyasına işleyin. Demo sayfası bu bilgilerle gerçek sayfaya dönüşür.

## Kontrol listesi
| # | Bilgi | Zorunlu | Nereye gider |
|---|---|---|---|
| 1 | Kliniğin resmi adı (sayfada görünecek şekilde) | ✅ | `name` |
| 2 | Adres + Google Haritalar bağlantısı | ✅ | `address`, `mapsUrl` |
| 3 | Randevu telefonu ve WhatsApp numarası | ✅ | `phone`, `whatsapp` |
| 4 | Çalışma saatleri (gün gün) | ✅ | `hours` |
| 5 | Tedavi listesi: ad + bir cümle açıklama | ✅ | `services` |
| 6 | Hangi dillerde hizmet veriyorsunuz? | ✅ | `langs` |
| 7 | Logo (PNG/SVG) | — | sayfa başlığı |
| 8 | 5–10 fotoğraf: dış cephe, bekleme alanı, tedavi odası, ekip | — | galeri |
| 9 | Hekim(ler)in adı, unvanı, mezun olduğu okul | — | "Ekibimiz" bölümü |
| 10 | Kurumsal renk (varsa) | — | `accent` |
| 11 | Instagram / Facebook bağlantıları | — | alt bilgi |
| 12 | Randevu bildirimleri hangi numaraya/e-postaya gitsin? | ✅ | form ayarı |
| 13 | Google İşletme Profili'ne yönetici daveti → `{e-posta}` | ✅ | profil erişimi |
| 14 | Alan adı tercihi (örn. `klinikadi.com`) | ✅ | satın alma (müşteri onayıyla) |

## WhatsApp'a yapıştırılacak metin
> Merhaba, sayfanızı hazırlamaya başlamak için şu bilgilere ihtiyacım var. Hepsini bir kerede göndermeniz gerekmiyor:
> 1. Sayfada görünecek klinik adı
> 2. Çalışma saatleri (gün gün)
> 3. Tedavi listesi (her biri için bir cümle yeterli)
> 4. Hangi dillerde hasta kabul ediyorsunuz?
> 5. Logo ve 5–10 fotoğraf (klinik içi, ekip)
> 6. Randevu taleplerinin gideceği WhatsApp numarası
> 7. Hekimlerin adı ve unvanı (isteğe bağlı)
> 8. Alan adı tercihiniz, örn. klinikadiniz.com
>
> Son olarak Google İşletme Profilinize beni yönetici olarak ekler misiniz? Profil → Kişiler ve erişim → Ekle → {e-posta}
>
> Teşekkürler! Bilgiler tamamlanınca 7 iş günü içinde sayfanız hazır olur.
