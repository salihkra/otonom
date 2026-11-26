# Tarama istekleri — nasıl çalışır

1. **Sahip** panelde (http://localhost:4317 → *Tarama istekleri*) sektörü ve şehirleri yazar. İstek `kuyrukta` olur.
2. **Sahip** Claude'a "taramayı yap" der (veya zamanlanmış görev tetikler).
3. **Claude**:
   1. `node adaylar/tarama.mjs sira` ile bekleyen istekleri okur, her biri için `node adaylar/tarama.mjs basla <id>`.
   2. Uygulamanın içindeki tarayıcıda, **oturum açmadan**, her şehir için `https://www.google.com/maps/search/<sektör>+<şehir>+Kıbrıs` (ve varsa ek arama ifadeleri) açar; listeyi kaydırıp kartlardaki isim, puan, yorum sayısı, telefon, web sitesi düğmesi ve adresi okur.
   3. Güney Kıbrıs'taki ve sektör dışı kayıtları ayıklar.
   4. Sonucu `adaylar/tarama-<tarih>-istek<id>.json` olarak yazar (biçim aşağıda), önce `--dene` ile kontrol eder, sonra `node adaylar/tarama.mjs yukle <dosya>` ile panele ekler.
4. Adaylar *Müşteri adayları* sekmesine `aday` durumunda düşer. Mesaj taslakları ayrı adımdır ve **onay kuyruğuna** gider; hiçbir şey otomatik gönderilmez.

## Kurallar
- Yalnızca herkese açık liste/profil sayfaları. Oturum açılmaz, sahte hesap kullanılmaz.
- Robot doğrulaması (CAPTCHA), "olağandışı trafik" uyarısı veya engel çıkarsa **durulur**: `node adaylar/tarama.mjs hata <id> "robot doğrulaması"`. Doğrulama aşılmaya çalışılmaz.
- Makul hız: istek başına en fazla ~10 arama; sayfalar arka arkaya hızlıca açılmaz.
- Kişisel veri toplanmaz: yalnızca işletmenin kendi yayımladığı işletme bilgileri.

## Sonuç dosyası biçimi
```json
{
  "istek": 3,
  "tarih": "2026-11-27",
  "_kaynak": "Google Haritalar herkese açık listeler, oturumsuz. 8 sorgu.",
  "ham_kayit": 74,
  "kayitlar": [
    { "isim": "Örnek Oto Galeri", "sehir": "Girne", "puan": 4.7, "yorum": 52,
      "telefon": "+90 533 000 00 00", "web": "", "adres": "…", "mapsUrl": "https://www.google.com/maps/…" }
  ]
}
```
`web`: boş = sitesi yok; Facebook/Instagram bağlantısı = yalnız sosyal medya (ikisi de uygun); başka adres = sitesi var (elenir).
