// Tek seferlik: aday JSON'una müşteriye gösterilecek, kibar dilli bulguları ekler.
import { readFileSync, writeFileSync } from 'node:fs';
const f = process.argv[2];
const d = JSON.parse(readFileSync(f, 'utf8'));
const M = {
  'Oran Dental Diş Kliniği': ['Google profilinizde web sitesi bağlantısı yok; sizi arayan hasta yalnızca telefon numarası görüyor', 'Son yorumlara yanıt verilmemiş — 150+ olumlu yorumu değerlendirmek için kolay bir fırsat', 'Online randevu alınabilecek bir sayfa yok'],
  'Lefkoşa Diş Kliniği': ['Google profilinizde web sitesi bağlantısı yok', '35 fotoğrafınız ve yorumlarınız var ama hastanın tedavileri görüp randevu alabileceği bir sayfa yok'],
  'Dentessa Dental Clinic': ['Google profilinizde web sitesi bağlantısı yok', "Girne'deki yabancı hastalar için İngilizce/Rusça bilgi ve randevu imkânı görünmüyor", 'Son yorum yaklaşık 4 ay önce — yeni yorum toplamak için bir sistem işe yarayabilir'],
  'Perident Diş Kliniği': ['Google profilinizde web sitesi bağlantısı yok', 'Çatalköy–Esentepe bölgesindeki yabancı sakinler için İngilizce/Rusça bilgi ve randevu imkânı görünmüyor'],
  'Girne Oran Diş Kliniği': ['Google profilinizde web sitesi bağlantısı yok', 'Son yorumlara yanıt verilmemiş', 'Profilde 8 fotoğraf var; kliniği ve tedavileri tanıtan bir sayfa yok'],
  'Sunny Smile Diş Kliniği': ['Google profilinizde web sitesi bağlantısı yok', 'Son yorumlara yanıt verilmemiş', 'Yeni yorumlar gelmeye devam ediyor — bunu randevuya çevirecek bir sayfa yok'],
  'İskele Diş Kliniği': ['Google profilinizde web sitesi bağlantısı yok', 'Yorumlara son yanıt yaklaşık 11 ay önce verilmiş; yanıtsız eleştiriler yeni hastaların kararını etkiliyor', "İskele'deki yabancı sakinler için İngilizce/Rusça bilgi ve randevu imkânı görünmüyor"],
};
for (const a of d.adaylar) {
  a.mesajBulgular = M[a.name];
  if (!a.mesajBulgular) throw new Error('Eksik: ' + a.name);
  if (a.name === 'İskele Diş Kliniği') a.mesajGiris = 'İskele bölgesindeki diş kliniklerinin Google profillerine bakarken sizinkini de inceledim.';
}
writeFileSync(f, JSON.stringify(d, null, 2));
console.log('ok');
