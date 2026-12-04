// 60-30-10 KURALI UYGULAMALI TEMA - TEK AÇIK TEMA (UX ODAKLI)
// 60% → Zemin/Yüzeyler (Ana arka plan, kartlar, tuval)
// 30% → İkincil (Metin, ikincil yüzeyler, kenarlıklar)
// 10% → Vurgu (CTA butonlar, linkler, odak halkaları, kritik aksiyonlar)

const TEMA = {
  // ===== 60% - ZEMİN / YÜZEYLER =====
  // Figma/Notion tarzı yumuşak, göz yormaz arka planlar
  zemin: "#FAFAFA",           // Ana sayfa arka planı - neredeyse beyaz ama sıcak
  zeminAlt: "#F5F5F5",        // Hafif ayrım için (sidebar, header vb.)
  kart: "#FFFFFF",            // Kartlar, modallar, kutular
  kartYukselti: "#FFFFFF",    // Hover/aktif kart

  // Tuval (Canvas) özel zeminler - Figma tarzı gridli tuval
  tuvalZemin: "#F8F9FA",      // Tuval arka planı - çok hafif gri, grid için ideal
  tuvalIzgara: "#E8ECEF",     // Grid çizgisi rengi - görünür ama rahatsız etmez

  // ===== 30% - İKİNCİL / METİN / KENARLIKLAR =====
  ikincil: "#1D1D1F",         // Ana metin - koyu ama siyah değil (Apple Human Interface)
  ikincilYumusak: "#4A4A4D",  // İkincil metin, açıklamalar
  ikincilSolgun: "#8E8E93",   // Placeholder, ipuçları, devre dışı metin
  sinir: "#E5E5EA",           // Kenarlıklar, ayraçlar - çok yumuşak
  sinirKoyu: "#D1D1D6",       // Biraz daha görünür kenarlık (focus, seçili)
  girdiArka: "#FFFFFF",       // Input arka planı
  girdiOdak: "#F0F4FF",       // Input focus arka planı (mavi tonu)

  // ===== 10% - VURGU / EYLEM RENKLERİ =====
  // Teal ana vurgu - Figma'nın marka rengine yakın, göz yormaz, erişilebilir
  vurgu: "#006E6D",           // Ana vurgu (CTA, linkler, seçim) - WCAG AA
  vurguYumusak: "#E6F4F4",    // Vurgu arka planı (badge, hover)
  vurguKoyu: "#005251",       // Hover/pressed durumları
  vurguCoral: "#D94343",      // Destructive/tehlikeli işlemler
  vurguCoralYumusak: "#FDF0F0",
  vurguAmber: "#B87A00",      // Uyarı, bekleme (amber - turuncu değil)
  vurguAmberYumusak: "#FFF8E6",
  basari: "#007A33",          // Başarı, onay
  basariYumusak: "#E6F7ED",

  // ===== ANLAMSAL RENKLER =====
  hata: "#D94343",
  hataYumusak: "#FDF0F0",
  bilgi: "#0066CC",
  bilgiYumusak: "#E8F0FE",

  // ===== ÖZEL: POMODORO =====
  pomodoroCalisma: "#006E6D",   // Teal - çalışma fazı (odaklanma)
  pomodoroMola: "#B87A00",      // Amber - mola fazı (dinlenme)
  pomodoroCalismaYumusak: "#E6F4F4",
  pomodoroMolaYumusak: "#FFF8E6",

  // ===== ÖZEL: TUVAL (CANVAS) - FIGMA TARZI =====
  tuvalKutu: "#FFFFFF",         // Kutu arka planı - beyaz, gölge ile ayrılır
  tuvalKenar: "#E5E5EA",        // Kutu kenarlığı - çok ince, yumuşak
  tuvalKenarSecili: "#006E6D",  // Seçili kutu kenarlığı
  tuvalMetin: "#1D1D1F",        // Kutu içi metin
  tuvalMetinSoluk: "#8E8E93",   // Boş kutu placeholder
  tuvalVurgu: "#006E6D",        // Oklar, bağlantı çizgileri
  tuvalVurguYumusak: "#E6F4F4", // Ok etiketi arka planı
  tuvalOkUcu: "#006E6D",        // Ok ucu rengi
  tuvalGolge: "rgba(29, 29, 31, 0.08)", // Kutu gölgesi - çok yumuşak
  tuvalGolgeSecili: "rgba(0, 110, 109, 0.15)", // Seçili kutu gölgesi

  // Bağlantı modu vurguları
  tuvalBaglantiBekliyor: "#FFF8E6",  // Bağlantı bekleyen kutu arka planı
  tuvalBaglantiKenar: "#B87A00",     // Bağlantı bekleyen kutu kenarlığı
};

// Tema yardımcı fonksiyonu (geriye uyumluluk için)
export function temayiSec(koyuMod) {
  return TEMA; // Artık tek tema, koyu mod parametresini yoksayar
}

// Varsayılan tema
export const colors = TEMA;

export const fonts = {
  normal: "Nunito_400Regular",
  yari: "Nunito_600SemiBold",
  kalin: "Nunito_700Bold",
};

export const spacing = { xs: 8, sm: 12, md: 16, lg: 24, xl: 32 };
export const radius = { kart: 16, buton: 12, girdi: 10, kucuk: 8, yuvarlak: 999 };

export const shadows = {
  kucuk: {
    shadowColor: "#1D1D1F",
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  orta: {
    shadowColor: "#1D1D1F",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  buyuk: {
    shadowColor: "#1D1D1F",
    shadowOpacity: 0.1,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  // Tuval kutuları için özel gölge
  tuvalKutu: {
    shadowColor: "#1D1D1F",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  tuvalKutuSecili: {
    shadowColor: "#006E6D",
    shadowOpacity: 0.15,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  yukselti: {
    shadowColor: "#006E6D",
    shadowOpacity: 0.15,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
};

export const type = {
  logo: { fontFamily: fonts.kalin, fontSize: 36, color: TEMA.vurgu },
  baslik: { fontFamily: fonts.kalin, fontSize: 28, lineHeight: 36, color: TEMA.ikincil },
  altBaslik: { fontFamily: fonts.yari, fontSize: 20, lineHeight: 28, color: TEMA.ikincil },
  govde: { fontFamily: fonts.normal, fontSize: 16, lineHeight: 24, color: TEMA.ikincil },
  govdeKucuk: { fontFamily: fonts.normal, fontSize: 14, lineHeight: 22, color: TEMA.ikincilYumusak },
  etiket: { fontFamily: fonts.yari, fontSize: 12, letterSpacing: 0.5, color: TEMA.ikincilSolgun, textTransform: "uppercase" },
  etiketVurgu: { fontFamily: fonts.yari, fontSize: 12, letterSpacing: 0.5, color: TEMA.vurgu },
  girdi: { fontFamily: fonts.normal, fontSize: 16, lineHeight: 24, color: TEMA.ikincil },
};

export const theme = { colors, fonts, spacing, radius, shadows, type, temayiSec };