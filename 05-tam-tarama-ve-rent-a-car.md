# Döngü #3: Tam aday taraması (diş + rent a car), 2026-11-26

Kaynak: Google Haritalar herkese açık listeler. 38 sorgu, KKTC'nin tüm büyük yerleşimleri. Ham veri ve filtreler: `adaylar/tarama-2026-11-26.json`.

## Sayılar
| | Diş klinikleri | Rent a car |
|---|---|---|
| KKTC'de bulunan (ilgili kategori) | 132 | 209 |
| Web sitesi **yok** | 82 (%62) | 92 (%44) |
| Yalnızca Facebook/Instagram | 7 | 7 |
| Web sitesi var | 43 (%33) | 110 (%53) |
| **Nitelikli aday**¹ | **31** | **23** |

¹ Sitesi yok ya da yalnızca sosyal medya + telefonu var + en az 8 yorum + puan ≥ 4,0. Ham kayıtların 106'sı Güney Kıbrıs çıktı, 94'ü ilgisiz (oto yıkama, galeri, transfer) — elendi.

Önceki taramada 7 öncelikli klinik vardı; şimdi **26 yeni klinik ve 23 rent a car** daha panelde (toplam 49 yeni aday, durum: `aday`). Hiçbirine mesaj hazırlanmadı veya gönderilmedi.

## Rent a car: ne öğrendik
1. **Pazar diş kliniklerinden daha dijital.** Firmaların yarısından fazlasının sitesi var. Büyükler (İdil 1.024 yorum, Ayaz 858, Kipra 576, Dindi 350) Google adlarına "Kıbrıs Ercan Havalimanı Araç Kiralama" gibi anahtar kelimeler eklemiş — online rezervasyon için ciddi rekabet var.
2. **Sitesi olmayanlar çoğunlukla küçük.** 92 sitesiz firmanın sadece 23'ü nitelikli eşiği geçiyor. Güçlü olanlar: Arşi (Gazimağusa, 4,9 / 134), ASK (Girne, 4,9 / 75), Go Car (Gazimağusa, 56), Real (Alsancak, 51), Girne Rent a Car (44).
3. **Satış argümanı farklı olmalı.** Kliniğe "hastalar sizi bulamıyor" diyoruz; rent a car'a ise "aracı/komisyon sitesi yerine **doğrudan** WhatsApp rezervasyonu, havalimanı teslim bilgisi, EN/RU (+DE) fiyat sayfası" demeliyiz. Bir firmanın adında "Autovermietung Mietwagen" geçiyor → Almanca talep de var.
4. **Mevsimsel risk.** Kasım–Mart düşük sezon; karar vericiler şimdi daha müsait ama bütçe sezon öncesi (Şubat–Mart) açılır. Hedef: kış içinde teklif, Mart'ta yayın.

**Sonuç:** Rent a car mantıklı ikinci hat, ama diş kliniklerinin yerine değil yanına. Önerim: ilk turda **5 rent a car** (Arşi, ASK, Real, Girne Rent a Car, Mel's) ile yanıt oranını ölçmek; %20'nin üzerinde dönüş gelirse genişletmek.

## Hazır olanlar
- Rent a car demo şablonu: `demo-site/generate.mjs` içinde `rentacar` preset'i (araç sınıfları, Ercan teslim, rezervasyon formu, TR/EN/RU). Kurgusal örnek: `demo-site/ornek-rentacar.json` → panelde `/demo/ornek-ada-rent-a-car.html`.
- Puanlama ve içe aktarma: `node adaylar/tarama-ice-aktar.mjs` (puan tablosu) · `--ekle` (panele ekler, mesaj üretmez).

## Puan formülü (0–100)
Sitesi yok 30 / yalnız sosyal medya 20 · yorum hacmi ≤ 30 · puan (4,0 üstü) ≤ 20 · WhatsApp'lı cep hattı 10 · sektör uyumu (diş 10, rent a car 8).

## Sınırlar
- Web sitesi bilgisi liste kartından okundu; bir işletmenin sitesi olup profiline eklememiş olabilir. Mesaj öncesi her aday profil sayfasından tek tek doğrulanmalı (önceki 7 klinikte yapıldı).
- Google listeleri sorgu başına ~20–120 sonuç gösteriyor; çok küçük/yorumsuz işletmelerin bir kısmı görünmemiş olabilir — bunlar zaten düşük öncelikli.
