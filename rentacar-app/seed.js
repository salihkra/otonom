// Örnek veri — data/db.json yoksa ilk çalıştırmada bununla oluşturulur.
// Admin paneli hazır olduğunda araçlar oradan eklenecek; bu dosya sadece başlangıç içindir.

const day = 86400000;
const at = (offsetDays, hour = 10) => {
  const d = new Date(Date.now() + offsetDays * day);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

module.exports = {
  company: { name: 'DriveNow', phone: '+90 212 555 00 00', email: 'info@drivenow.com.tr' },

  branches: [
    { id: 'ist-havalimani', name: 'İstanbul Havalimanı' },
    { id: 'saw', name: 'Sabiha Gökçen Havalimanı' },
    { id: 'kadikoy', name: 'Kadıköy Ofis' },
    { id: 'besiktas', name: 'Beşiktaş Ofis' },
  ],

  extras: [
    { id: 'gps', name: 'Navigasyon', pricePerDay: 100 },
    { id: 'baby-seat', name: 'Bebek Koltuğu', pricePerDay: 150 },
    { id: 'extra-driver', name: 'Ek Sürücü', pricePerDay: 200 },
    { id: 'full-insurance', name: 'Tam Kasko (Muafiyetsiz)', pricePerDay: 450 },
  ],

  cars: [
    {
      id: 'c1', brand: 'Renault', model: 'Clio', year: 2024, category: 'Ekonomi', plate: '34 ABC 101',
      transmission: 'Manuel', fuel: 'Benzin', engine: '1.0 TCe 90 HP', seats: 5, doors: 5, luggage: 2,
      color: '#d7263d', colorName: 'Kırmızı', dailyPrice: 1450, deposit: 5000, mileageLimit: 300,
      minAge: 21, minLicenseYears: 1, airConditioning: true,
      features: ['Bluetooth', 'Apple CarPlay', 'Geri Görüş Kamerası', 'Hız Sabitleyici'],
      description: 'Şehir içi kullanım için ekonomik ve pratik. Düşük yakıt tüketimi ile günlük işleriniz için ideal.',
      images: [], active: true,
    },
    {
      id: 'c2', brand: 'Fiat', model: 'Egea', year: 2023, category: 'Ekonomi', plate: '34 ABC 102',
      transmission: 'Otomatik', fuel: 'Dizel', engine: '1.6 Multijet 130 HP', seats: 5, doors: 4, luggage: 3,
      color: '#f5f5f5', colorName: 'Beyaz', dailyPrice: 1650, deposit: 5000, mileageLimit: 300,
      minAge: 21, minLicenseYears: 1, airConditioning: true,
      features: ['Bluetooth', 'Park Sensörü', 'Hız Sabitleyici', 'USB'],
      description: 'Geniş bagajı ve dizel motoruyla uzun yolda bile ekonomik bir sedan.',
      images: [], active: true,
    },
    {
      id: 'c3', brand: 'Toyota', model: 'Corolla Hybrid', year: 2024, category: 'Orta Sınıf', plate: '34 ABC 103',
      transmission: 'Otomatik', fuel: 'Hibrit', engine: '1.8 Hybrid 140 HP', seats: 5, doors: 4, luggage: 3,
      color: '#9aa5b1', colorName: 'Gri', dailyPrice: 2200, deposit: 7500, mileageLimit: 400,
      minAge: 23, minLicenseYears: 2, airConditioning: true,
      features: ['Apple CarPlay', 'Android Auto', 'Şerit Takip', 'Adaptif Hız Sabitleyici', 'Geri Görüş Kamerası'],
      description: 'Hibrit teknolojisi ile çok düşük yakıt tüketimi, sessiz ve konforlu sürüş.',
      images: [], active: true,
    },
    {
      id: 'c4', brand: 'Volkswagen', model: 'Passat', year: 2023, category: 'Orta Sınıf', plate: '34 ABC 104',
      transmission: 'Otomatik', fuel: 'Dizel', engine: '1.5 TSI 150 HP', seats: 5, doors: 4, luggage: 4,
      color: '#1f2937', colorName: 'Siyah', dailyPrice: 2900, deposit: 10000, mileageLimit: 400,
      minAge: 25, minLicenseYears: 3, airConditioning: true,
      features: ['Deri Koltuk', 'Isıtmalı Koltuk', 'Dijital Gösterge', 'Apple CarPlay', 'Park Asistanı'],
      description: 'İş seyahatleri için prestijli ve konforlu bir sedan.',
      images: [], active: true,
    },
    {
      id: 'c5', brand: 'Hyundai', model: 'Tucson', year: 2024, category: 'SUV', plate: '34 ABC 105',
      transmission: 'Otomatik', fuel: 'Benzin', engine: '1.6 T-GDI 180 HP', seats: 5, doors: 5, luggage: 4,
      color: '#2563eb', colorName: 'Mavi', dailyPrice: 3200, deposit: 10000, mileageLimit: 400,
      minAge: 25, minLicenseYears: 3, airConditioning: true,
      features: ['Panoramik Cam Tavan', 'Kablosuz Şarj', '360° Kamera', 'Apple CarPlay', 'Elektrikli Bagaj'],
      description: 'Geniş iç hacmi ve yüksek sürüş pozisyonu ile aile tatilleri için mükemmel.',
      images: [], active: true,
    },
    {
      id: 'c6', brand: 'Peugeot', model: '3008', year: 2023, category: 'SUV', plate: '34 ABC 106',
      transmission: 'Otomatik', fuel: 'Dizel', engine: '1.5 BlueHDi 130 HP', seats: 5, doors: 5, luggage: 4,
      color: '#0f766e', colorName: 'Yeşil', dailyPrice: 2950, deposit: 10000, mileageLimit: 400,
      minAge: 25, minLicenseYears: 3, airConditioning: true,
      features: ['i-Cockpit', 'Navigasyon', 'Kör Nokta Uyarısı', 'Geri Görüş Kamerası'],
      description: 'Şık tasarımlı, ekonomik dizel SUV.',
      images: [], active: true,
    },
    {
      id: 'c7', brand: 'Mercedes-Benz', model: 'E 200', year: 2024, category: 'Lüks', plate: '34 ABC 107',
      transmission: 'Otomatik', fuel: 'Benzin', engine: '2.0 204 HP', seats: 5, doors: 4, luggage: 4,
      color: '#111827', colorName: 'Obsidyen Siyah', dailyPrice: 6500, deposit: 25000, mileageLimit: 300,
      minAge: 27, minLicenseYears: 5, airConditioning: true,
      features: ['MBUX', 'Burmester Ses Sistemi', 'Masajlı Koltuk', 'Ambiyans Aydınlatma', 'Head-Up Display'],
      description: 'Üst düzey konfor ve prestij. Özel günleriniz ve VIP transferler için.',
      images: [], active: true,
    },
    {
      id: 'c8', brand: 'BMW', model: '520i', year: 2024, category: 'Lüks', plate: '34 ABC 108',
      transmission: 'Otomatik', fuel: 'Benzin', engine: '2.0 208 HP', seats: 5, doors: 4, luggage: 4,
      color: '#e5e7eb', colorName: 'Mineral Beyaz', dailyPrice: 6200, deposit: 25000, mileageLimit: 300,
      minAge: 27, minLicenseYears: 5, airConditioning: true,
      features: ['Harman Kardon', 'Dijital Gösterge', 'Sürüş Asistanı Pro', 'Deri Koltuk'],
      description: 'Sportif sürüş keyfi ile lüksü bir araya getiren iş sedanı.',
      images: [], active: true,
    },
    {
      id: 'c9', brand: 'Tesla', model: 'Model Y', year: 2024, category: 'Elektrikli', plate: '34 ABC 109',
      transmission: 'Otomatik', fuel: 'Elektrik', engine: 'Dual Motor AWD · 514 km menzil', seats: 5, doors: 5, luggage: 5,
      color: '#b91c1c', colorName: 'Ultra Kırmızı', dailyPrice: 4800, deposit: 20000, mileageLimit: 350,
      minAge: 25, minLicenseYears: 3, airConditioning: true,
      features: ['Otopilot', 'Cam Tavan', '15" Dokunmatik Ekran', 'Supercharger Erişimi'],
      description: 'Tamamen elektrikli, sessiz ve güçlü. Şarj ücretleri kiralamaya dahildir.',
      images: [], active: true,
    },
    {
      id: 'c10', brand: 'Ford', model: 'Tourneo Custom', year: 2023, category: 'Ticari / Minivan', plate: '34 ABC 110',
      transmission: 'Manuel', fuel: 'Dizel', engine: '2.0 EcoBlue 130 HP', seats: 9, doors: 4, luggage: 6,
      color: '#cbd5e1', colorName: 'Gümüş', dailyPrice: 3600, deposit: 12000, mileageLimit: 400,
      minAge: 25, minLicenseYears: 3, airConditioning: true,
      features: ['9 Kişilik', 'Arka Klima', 'Sürgülü Kapı', 'Bluetooth'],
      description: 'Kalabalık gruplar ve havalimanı transferleri için geniş minivan.',
      images: [], active: true,
    },
  ],

  // Örnek rezervasyonlar: bu tarihlerde ilgili araçlar listede görünmez
  reservations: [
    { id: 'RSEED1', carId: 'c3', start: at(1), end: at(5), status: 'confirmed', days: 4, totalPrice: 8800,
      customer: { name: 'Örnek Müşteri', phone: '05550000000', email: 'ornek@example.com' }, createdAt: at(-2) },
    { id: 'RSEED2', carId: 'c5', start: at(0, 9), end: at(10), status: 'confirmed', days: 10, totalPrice: 32000,
      customer: { name: 'Örnek Müşteri', phone: '05550000000', email: 'ornek@example.com' }, createdAt: at(-5) },
    { id: 'RSEED3', carId: 'c7', start: at(3), end: at(6), status: 'pending', days: 3, totalPrice: 19500,
      customer: { name: 'Örnek Müşteri', phone: '05550000000', email: 'ornek@example.com' }, createdAt: at(-1) },
    { id: 'RSEED4', carId: 'c9', start: at(7), end: at(14), status: 'confirmed', days: 7, totalPrice: 33600,
      customer: { name: 'Örnek Müşteri', phone: '05550000000', email: 'ornek@example.com' }, createdAt: at(-3) },
  ],

  // Admin'in kiralamaya kapattığı dönemler (bakım, servis vb.)
  blocks: [
    { id: 'B1', carId: 'c1', start: at(2, 0), end: at(4, 0), reason: 'Periyodik bakım' },
  ],
};
