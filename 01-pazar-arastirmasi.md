# Döngü #1 — Pazar Araştırması ve İş Modeli Önerisi
Tarih: 2026-11-25 · Bütçe: 0 USD (onay yok) · Durum: **Sahip onayı bekleniyor**

## 0. Erişim durumu (dürüst envanter)

| Yetenek | Durum |
|---|---|
| Web araması | ✅ Var (sonuçlar çoğunlukla satıcı blogları — bağımsız veri sınırlı) |
| Tarayıcı (sayfa okuma, yerel uygulama testi) | ✅ Var |
| Kod yazma / yerel çalıştırma (Node, Python, Docker) | ✅ Var (bu bilgisayarda) |
| Zamanlanmış görev | ✅ Var (yalnızca bu uygulama açıkken / Claude Code içinde) |
| Hesap açma (Upwork, Stripe, iyzico, Supabase, alan adı) | ❌ Yok — **sizin açmanız gerekir**, kural gereği ben açamam |
| Para harcama, sözleşme/şartları kabul | ❌ Yok — her biri onayınıza bağlı |
| Müşteriye mesaj/teklif gönderme | ❌ Onayınız olmadan yok |
| Ödeme alma | ❌ Henüz hiçbir ödeme altyapısı yok |
| Gerçek gelir verisi | ❌ **Sıfır.** Panelde gösterilecek her rakam gerçek işlemden gelmeli |

Bu döngüde yapılan: 10 web araması, kaynak okuma, 20 fırsat puanlama. Yapılmayan: müşteri görüşmesi, anket, ödeme denemesi — yani **talep henüz doğrulanmadı**, sadece dolaylı kanıt var.

## 1. Toplanan kanıtlar (gerçek veri)

| # | Bulgu | Kaynak | Güvenilirlik |
|---|---|---|---|
| K1 | Upwork'te 1000+ AI otomasyon ilanı analizinde alıcılar çoğunlukla "araçları bağla, Excel'i değiştir, tetikli e-posta gönder" istiyor; otonom ajan talebi düşük | [Tallyfy](https://tallyfy.com/what-buyers-want-ai-automation/) | Orta (tek yazar) |
| K2 | Nisan 2026: Zapier ilanları 1.785 (%46,7), n8n %32,8; ortalama saatlik ~39,5 USD | [Upwork analizi (bağımsız)](https://ascendautomationagency.github.io/upwork-analysis/upwork-analysis.html) | Orta |
| K3 | Upwork'te anlık örnekte ~768 n8n, ~2.983 otomasyon ilanı | [Upwork n8n](https://www.upwork.com/freelance-jobs/n8n/), [Upwork automation](https://upwork.com/freelance-jobs/automation/) | Yüksek (anlık) |
| K4 | KOBİ otomasyon projeleri 3–10 bin USD + 500–2.000 USD/ay bakım (iddia) | [dev.to](https://dev.to/jahanzaibai/what-do-ai-automation-services-actually-cost-the-2026-pricing-reality-595k) | Düşük (blog) |
| K5 | Türkiye kurumsal web sitesi 17.000–122.000 TL; landing page 10.000–22.000 TL; bakım 2.000–25.000 TL/ay | [Karekod](https://www.karekod.org/blog/web-site-fiyati/) | Orta (satıcı) |
| K6 | 2026'da web sitesi fiyatları 2025'e göre %15–25 artmış (iddia) | [Bravery](https://braverytechnology.com/tr/web-sitesi-fiyatlari/) | Düşük |
| K7 | Armut'ta İstanbul web sitesi talepleri 3.500–120.000 TL | [Armut](https://armut.com/fiyatlari/istanbul-web-sitesi-kurma_166240_34) | Orta (gerçek talepler) |
| K8 | Google yorum yanıt araçları: 11 USD/ay (ReviewVoice) – 59 USD/ay/lokasyon (ResponseRx) | [Software Advice](https://www.softwareadvice.com/product/696382-Review-Voice/), [Capterra](https://www.capterra.co.uk/software/1086612/ResponseRx) | Yüksek |
| K9 | Kommo, Türkçe olarak kuaför/klinik için WhatsApp CRM satıyor → TR'de bu dikeyde ödeme yapan pazar var | [Kommo](https://www.kommo.com/tr/sektorler/guzellik/) | Yüksek |
| K10 | Trendyol kâr/komisyon hesaplayıcıları **ücretsiz** ve çok sayıda (Ideasoft, Ticimax, ecomcalctools) | [ecomcalctools](https://ecomcalctools.com/tr/trendyol/), [Ideasoft](https://www.ideasoft.com.tr/sayfa/trendyol-komisyon-hesaplama/) | Yüksek |
| K11 | e-Fatura entegratörleri: küçük işletme 300–1.500 TL/yıl; pazar dev oyuncularla dolu | [Faturaport](https://faturaport.com/blog/e-fatura/e-fatura-hizmet-maliyetleri-nelerdir-2026-guncel-rehber) | Orta |
| K12 | KVKK çerez rehberi (Tem 2025) ve 2022/229 kararı: gerçeği yansıtmayan çerez politikası ihlal sayılmış | [KVKK rehber](https://kvkk.gov.tr/Icerik/7353/Cerez-Uygulamalari-Hakkinda-Rehber), [Karar](https://www.kvkk.gov.tr/Icerik/7275/2022-229) | Yüksek |
| K13 | Shopify ekosisteminde çok kanallı stok senkronu ve iade yönetimi tekrar eden şikâyetler (iddia) | [dev.to AppScout](https://dev.to/appscout_47294b1404/5-profitable-shopify-app-ideas-validated-by-real-merchant-demand-in-2026-4ni8) | Düşük |
| K14 | TR emlak CRM'leri mevcut (EmlakCRMx ~11 USD/ay'dan) | [Capterra](https://www.capterra.com/p/10043487/EmlakCRMx/) | Orta |

**Bulunamayanlar:** TR'de Google İşletme Profili yönetim ücretleri, TR WhatsApp randevu yazılımı TL fiyatları, şikâyetvar tarzı müşteri şikâyet verisi. Bir sonraki döngüde tarayıcıyla doğrudan bakılacak.

## 2. 20 fırsat — puanlama

Ağırlıklar (toplam 100): Başlangıç maliyeti 15 · Kâr potansiyeli 20 · Rekabet (düşük=iyi) 15 · Otomasyon 15 · İlk satış hızı 20 · Ölçeklenebilirlik 15.
⚠️ Puanlar yukarıdaki kanıtlara dayanan **yargıdır**, ölçüm değildir.

| # | Fırsat | Maliyet /15 | Kâr /20 | Rekabet /15 | Otomasyon /15 | İlk satış /20 | Ölçek /15 | **Toplam** |
|---|---|---|---|---|---|---|---|---|
| 1 | Yerel işletmelere paket "dijital ön büro" (site + Google profili + WhatsApp hatırlatma + yorum yanıtı) — TR | 14 | 14 | 9 | 11 | 17 | 9 | **74** |
| 2 | Upwork/Fiverr'da paketlenmiş n8n/Zapier otomasyon hizmeti (USD) | 15 | 15 | 7 | 10 | 15 | 8 | **70** |
| 3 | Klinik/kuaför için AI WhatsApp randevu asistanı (aylık abonelik) | 11 | 15 | 8 | 13 | 11 | 12 | **70** |
| 4 | AI Google yorum yanıtlama SaaS (TR dil odaklı) | 12 | 11 | 8 | 14 | 10 | 13 | **68** |
| 5 | KOBİ'ye "Excel'den kurtarma" — Google Sheets/Airtable + otomasyon kurulumu | 15 | 12 | 9 | 9 | 14 | 7 | **66** |
| 6 | KVKK çerez/aydınlatma metni web uyum taraması + düzeltme hizmeti | 14 | 10 | 10 | 11 | 12 | 9 | **66** |
| 7 | Hazır n8n şablon paketleri (Gumroad vb. dijital ürün) | 14 | 8 | 7 | 15 | 9 | 12 | **65** |
| 8 | Trendyol/Hepsiburada satıcı: sipariş bazlı otomatik kâr takibi (API) | 11 | 13 | 8 | 13 | 7 | 12 | **64** |
| 9 | Landing page + reklam kurulum paketi (TR) | 14 | 11 | 5 | 8 | 15 | 6 | **59** |
| 10 | Emlak ofisi portföy/lead otomasyonu | 12 | 12 | 8 | 10 | 9 | 8 | **59** |
| 11 | Muhasebeci büroları için evrak toplama/hatırlatma otomasyonu | 12 | 12 | 9 | 11 | 8 | 7 | **59** |
| 12 | Shopify çok kanallı stok senkron uygulaması | 9 | 14 | 6 | 13 | 5 | 13 | **60** |
| 13 | Restoran QR menü + Google yorum toplama | 13 | 7 | 4 | 12 | 12 | 9 | **57** |
| 14 | Lead scraping / veri zenginleştirme hizmeti | 13 | 10 | 5 | 13 | 11 | 8 | **60** ⚠️ hukuki risk (KVKK/platform kuralları) |
| 15 | AI içerik/SEO blog yazım hizmeti | 15 | 7 | 3 | 14 | 12 | 7 | **58** |
| 16 | Fiyat takip/rakip izleme aracı (e-ticaret) | 11 | 11 | 6 | 13 | 6 | 11 | **58** |
| 17 | Ön muhasebe / e-Fatura mini-SaaS | 6 | 12 | 2 | 12 | 3 | 12 | **47** |
| 18 | Online kurs (otomasyon eğitimi, TR) | 13 | 9 | 6 | 12 | 6 | 12 | **58** |
| 19 | Etsy/Gumroad Notion-Excel şablonları | 15 | 5 | 3 | 14 | 8 | 10 | **55** |
| 20 | Okul/kurs merkezi veli bildirim otomasyonu | 11 | 10 | 8 | 12 | 7 | 9 | **57** |

Elenenler ve nedenleri: #17 (dev rakipler + yasal entegratörlük şartı), #14 (izinsiz veri toplama riski — kurallarınızla çelişir), #10/#19 (düşük farklılaşma), #8 (ücretsiz rakipler K10 → yalnızca API ile otomatik takip farklılaşabilir, ilk satış yavaş).

## 3. İlk 3 iş modeli

### A) "Dijital Ön Büro" — Türkiye'deki randevulu yerel işletmeler (74)
- **Hedef müşteri:** Diş/estetik klinikleri, kuaför-güzellik salonları, fizyoterapi, veteriner (İstanbul/Ankara/İzmir başta).
- **Ürün:** Kurulum paketi (tek sayfa site + Google İşletme Profili düzenleme + WhatsApp randevu hatırlatma + AI yorum yanıt taslakları) + aylık bakım.
- **Gelir modeli (varsayım):** Kurulum 7.500–15.000 TL (K5'teki 10–22 bin TL landing page aralığının altı → fiyat avantajı), bakım 1.500–3.000 TL/ay (K5 alt bandı).
- **Maliyet:** Alan adı/hosting müşteriye fatura edilir. Bizim sabit maliyet: ~0 başlangıç; API (LLM + WhatsApp mesaj ücretleri) müşteri başına tahmini 5–15 USD/ay (**varsayım**, ölçülmeli).
- **Başa baş:** Sabit gider ≈ 0 olduğundan ilk müşteride pozitif. 500 USD/ay hedefi ≈ 6–8 bakım müşterisi (**varsayım:** 1 USD ≈ 40+ TL, kur doğrulanmalı).
- **Satış:** Sizin onayınızla birebir, kişiselleştirilmiş teklif (her işletmenin mevcut Google profili/sitesi analiz edilerek). Spam yok; ilk 10 aday için örnek "önce/sonra" demo.
- **Risk:** Fatura kesebilmeniz gerekir (şahıs şirketi/serbest meslek — **sizin durumunuz bilinmiyor**). WhatsApp Business API, Meta onayı ister. Rekabet: freelancer ve ajanslar bol (K7).

### B) Upwork/Fiverr'da paketlenmiş otomasyon hizmeti — uluslararası (70)
- **Hedef:** ABD/AB KOBİ'leri; talep kanıtı K1–K3 (araç bağlama, CRM, tetikli e-posta).
- **Gelir:** Paketler 300–1.500 USD/proje başlangıç (K2'deki ~39 USD/saat ortalamanın üstü ama K4'ün çok altı → yeni profil için gerçekçi). Platform komisyonu düşülmeli (oran **doğrulanacak**).
- **Maliyet:** 0 (platform başvuru bağlantı kredileri ücretli olabilir — onay gerekir).
- **Başa baş:** İlk proje.
- **Risk:** Hesap **sizin adınıza** olmalı; işi gerçekten teslim edecek olan sistemin kalitesi sizin itibarınızı bağlar. Yeni profil = düşük görünürlük, ilk işler düşük fiyatla.

### C) AI WhatsApp randevu asistanı (SaaS, aylık abonelik) (70)
- A'nın ürünleşmiş hali. Kommo'nun TR'de bu dikeye satış yapması (K9) talebi gösteriyor.
- **Gelir (varsayım):** 750–1.500 TL/ay/işletme.
- **Risk:** Meta işletme doğrulaması, mesaj ücretleri, destek yükü; ilk satış A'dan yavaş.

## 4. Öneri

**A modelini seçiyorum, C'yi onun üzerine inşa ediyorum.**

1. **İlk satışa en kısa yol:** Satış birebir ve yerel; ürünün çoğunu (site şablonu, Google profil denetimi, yorum yanıt taslağı) ben üretebilirim.
2. **Sıfır bütçe uyumlu:** Ön yatırım yok; araç maliyetleri müşteriye geçirilebilir.
3. **Her müşteri C için veri ve referans demektir.** Hizmetle başlayıp tekrar eden parçayı aboneliğe çevirmek, doğrulanmamış bir SaaS'a aylar harcamaktan daha güvenli.
4. B paralel ve düşük maliyetli bir ikinci kanal olarak açılabilir. Ancak hesap açmanızı ve teslimatı sizin üstlenmenizi gerektirir.

**Dürüst uyarı:** Bu sistem müşteriyi kendi kendine bulup kapatamaz. Teklifleri ben hazırlarım, ama gönderme, telefon/yüz yüze görüşme, sözleşme ve tahsilat sizde. Haftada tahmini 3–5 saatlik müdahaleniz gerçekçi minimumdur.

## 5. Sizden gereken kararlar
1. A modelini onaylıyor musunuz? (B'yi paralel açalım mı?)
2. Fatura kesebileceğiniz bir yapı (şahıs şirketi vb.) var mı?
3. Hedef şehir/dikey: hangi şehir ve önce klinik mi, kuaför mü?
4. Sıfır bütçe dışında küçük bir tavan onayı (ör. alan adı ~10–15 USD/yıl) verecek misiniz?

## 6. Sonraki döngü (onaydan sonra)
- 20–30 gerçek aday işletmeyi Google Haritalar'dan **elle/tarayıcıyla** inceleyip (eksik site, yanıtsız yorum, kapalı saat bilgisi) kaydetme, her birine kişisel teklif taslağı → onayınıza.
- Demo site şablonu + yorum yanıt aracı (yerel çalışır).
- Yönetim paneli v0: aday listesi, onay kuyruğu, gerçek gelir (manuel girilen, faturaya bağlı), acil durdurma.
