// K2 doğrulaması: Girne emlakçılarına SATIŞ İÇERMEYEN kısa ihtiyaç soruları.
// Amaç: "emlakçılar yavaş yanıt yüzünden müşteri kaybediyor mu?" varsayımını test etmek.
// Kaynak: Google Haritalar herkese açık işletme profilleri, 2026-11-25. Mesajlar yalnızca ONAY KUYRUĞUNA eklenir.
const API = process.env.PANEL_URL ?? 'http://localhost:4317/api';
const call = async (path, method = 'GET', body) => {
  const r = await fetch(API + path, { method, headers: { 'content-type': 'application/json', 'x-panel': '1' }, body: body && JSON.stringify(body) });
  const j = await r.json(); if (!r.ok) throw new Error(`${path}: ${j.error}`); return j;
};

const AJANSLAR = [
  { name: 'Fraser Properties Cyprus', rating: '5,0', reviews: 41, phone: '+90 392 816 08 14', addr: '34b Kordonboyu Cd., Girne', lang: 'en', mesaj: true },
  { name: 'Ian Smith Estate Agency', rating: '4,6', reviews: 57, phone: '+90 392 822 40 53', addr: 'Karaoğlanoğlu Cd. 102', lang: 'en', mesaj: true },
  { name: 'Unwin Estate Agents', rating: '4,6', reviews: 54, phone: '+90 533 824 35 33', addr: 'Karaoğlanoğlu Cd.', lang: 'en', mesaj: true },
  { name: 'Royal Estates / Royal Emlak', rating: '4,5', reviews: 21, phone: '+90 533 845 42 15', addr: 'Semih Sancar Cd. No:39, Girne', lang: 'tr', mesaj: true },
  { name: 'Bestate Property', rating: '4,8', reviews: 142, phone: '+90 533 852 04 40', addr: 'Mustafa Çağatay Cd. No:43, Girne', lang: 'tr', mesaj: true },
  { name: 'Veles Property', rating: '4,9', reviews: 245, phone: '+90 548 841 48 38', addr: 'Semih Sancar Cd., Ersoy Plaza 1', lang: 'en' },
  { name: 'Select Estates International', rating: '5,0', reviews: 37, phone: '+90 548 821 00 11', addr: 'Semih Sancar Cd.', lang: 'en' },
  { name: 'Acorn Estate and Letting Agents', rating: '4,8', reviews: 24, phone: '+90 533 834 92 00', addr: 'Hz. Ömer Cd., Kuzey Plaza No 2, Karakum', lang: 'en' },
  { name: 'Chapter One Realty', rating: '4,7', reviews: 20, phone: '+90 548 844 48 48', addr: 'Dr. Fazıl Küçük Blv. No:8C', lang: 'en' },
  { name: 'WINAS Estate and Investment', rating: '5,0', reviews: 33, phone: '+90 392 815 03 09', addr: 'Bengi Sk.', lang: 'tr' },
];

const TR = (a) => `Merhaba ${a.name} ekibi,

Girne'de emlak ofisleriyle çalışan küçük bir dijital hizmet girişimiyim. Bir şey satmaya çalışmıyorum; bir ürün geliştirmeden önce sektörü doğru anlamak istiyorum. Uygun olursa 3 kısa soru:

1. Haftada yaklaşık kaç yeni talep alıyorsunuz (WhatsApp, e-posta, ilan siteleri)?
2. Mesai dışında veya yoğun saatlerde gelen bir talebe genelde ne kadar sürede dönebiliyorsunuz?
3. Talepleri nerede takip ediyorsunuz (Excel, bir CRM programı, WhatsApp)?

Cevaplarınız için çok teşekkür ederim. Yanıt vermezseniz tekrar yazmayacağım.

{adınız} · {telefonunuz}`;

const EN = (a) => `Hello ${a.name} team,

I run a small digital services start-up working with businesses in Kyrenia. I'm not selling anything. Before building a product, I'd like to understand how estate agencies here work. If you have a minute, three short questions:

1. Roughly how many new enquiries do you get per week (WhatsApp, e-mail, property portals)?
2. When an enquiry arrives out of hours or at a busy time, how long does it usually take to reply?
3. Where do you keep track of enquiries (spreadsheet, a CRM, WhatsApp)?

Thank you very much. If you'd rather not answer, I won't message again.

{adınız} · {telefonunuz}`;

const existing = new Set((await call('/leads')).map((l) => l.business));
for (const a of AJANSLAR) {
  if (existing.has(a.name)) { console.log('Atlandı:', a.name); continue; }
  const { id } = await call('/leads', 'POST', {
    business: a.name, category: 'emlak ofisi', city: 'Girne', district: 'Girne',
    contact_channel: `Google profilindeki işletme telefonu ${a.phone}`,
    findings: `Web sitesi var · ${a.rating} puan, ${a.reviews} yorum · çok dilli hizmet`,
    needs: 'K2 DOĞRULAMA (satış değil): talep hacmi, yanıt süresi, takip aracı', notes: a.addr, status: 'aday',
  });
  if (a.mesaj) {
    await call('/approvals', 'POST', { kind: 'mesaj', title: `K2 ihtiyaç soruları — ${a.name}`, body: (a.lang === 'tr' ? TR : EN)(a), lead_id: id, actor: 'ai' });
    console.log(`#${id} ${a.name}: soru mesajı onay kuyruğunda (${a.lang})`);
  } else console.log(`#${id} ${a.name}: yedek aday`);
}
