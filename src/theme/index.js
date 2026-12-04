// 60-30-10 KURALI UYGULAMALI TEMA - TEK AÇIK TEMA (UX ODAKLI)
// 60% → Zemin/Yüzeyler (Ana arka plan, kartlar, tuval) - SICAK BEYAZ TONLARI
// 30% → İkincil (Metin, ikincil yüzeyler, kenarlıklar) - SICAK GRI TONLARI
// 10% → Vurgu (CTA butonlar, linkler, odak halkaları, kritik aksiyonlar) - SICAK TEAL/AMBER

const TEMA = {
  // ===== 60% - ZEMİN / YÜZEYLER (SICAK BEYAZLAR) =====
  // Figma/Notion tarzı yumuşak, göz yormaz, sıcak tonlu arka planlar
  zemin: "#FEFEFB",           // Ana sayfa arka planı - çok sıcak, neredeyse beyaz
  zeminAlt: "#FAF8F4",        // Hafif ayrım için (sidebar, header vb.) - krem tonu
  kart: "#FFFFFF",            // Kartlar, modallar, kutular - saf beyaz
  kartYukselti: "#FEFEFB",    // Hover/aktif kart - çok hafif sıcaklık

  // Tuval (Canvas) özel zeminler - Figma tarzı gridli tuval
  tuvalZemin: "#F8F6F2",      // Tuval arka planı - çok hafif sıcak gri, grid için ideal
  tuvalIzgara: "#E8E4DD",     // Grid çizgisi rengi - görünür ama rahatsız etmez, sıcak ton

  // ===== 30% - İKİNCİL / METİN / KENARLIKLAR (SICAK GRILER) =====
  ikincil: "#1E1D1B",         // Ana metin - koyu ama siyah değil, çok sıcak koyu kahverengi
  ikincilYumusak: "#5A5752",  // İkincil metin, açıklamalar - sıcak orta gri
  ikincilSolgun: "#9B9893",   // Placeholder, ipuçları, devre dışı metin - sıcak açık gri
  sinir: "#E8E4DD",           // Kenarlıklar, ayraçlar - çok yumuşak, sıcak
  sinirKoyu: "#D4D0C9",       // Biraz daha görünür kenarlık (focus, seçili)
  girdiArka: "#FFFFFF",       // Input arka planı
  girdiOdak: "#F0F4F3",       // Input focus arka planı (teal tonu hafif)

  // ===== 10% - VURGU / EYLEM RENKLERİ (SICAK TEAL VE AMBER) =====
  // Sıcak teal ana vurgu - Figma'nın marka rengine yakın ama daha sıcak, göz yormaz
  vurgu: "#007A75",           // Ana vurgu (CTA, linkler, seçim) - WCAG AA
  vurguYumusak: "#E6F2F1",    // Vurgu arka planı (badge, hover) - çok yumuşak teal
  vurguKoyu: "#005F5B",       // Hover/pressed durumları
  vurguCoral: "#D94343",      // Destructive/tehlikeli işlemler - kırmızı coral
  vurguCoralYumusak: "#FDF0F0",
  vurguAmber: "#C48200",      // Uyarı, bekleme (amber - turuncu değil, daha sıcak)
  vurguAmberYumusak: "#FFF9E6",
  basari: "#007A33",          // Başarı, onay - yeşil
  basariYumusak: "#E6F7ED",

  // ===== ANLAMSAL RENKLER =====
  hata: "#D94343",
  hataYumusak: "#FDF0F0",
  bilgi: "#0066CC",
  bilgiYumusak: "#E8F0FE",

  // ===== ÖZEL: POMODORO =====
  pomodoroCalisma: "#007A75",   // Sıcak teal - çalışma fazı (odaklanma, sakin)
  pomodoroMola: "#C48200",      // Sıcak amber - mola fazı (dinlenme, enerji)
  pomodoroCalismaYumusak: "#E6F2F1",
  pomodoroMolaYumusak: "#FFF9E6",

  // ===== ÖZEL: TUVAL (CANVAS) - FIGMA TARZI =====
  tuvalKutu: "#FFFFFF",         // Kutu arka planı - beyaz, gölge ile ayrılır
  tuvalKenar: "#E8E4DD",        // Kutu kenarlığı - çok ince, yumuşak, sıcak
  tuvalKenarSecili: "#007A75",  // Seçili kutu kenarlığı - vurgu rengi
  tuvalMetin: "#1E1D1B",        // Kutu içi metin - ana metin rengi
  tuvalMetinSoluk: "#9B9893",   // Boş kutu placeholder - solgun metin
  tuvalVurgu: "#007A75",        // Oklar, bağlantı çizgileri - vurgu rengi
  tuvalVurguYumusak: "#E6F2F1", // Ok etiketi arka planı - yumuşak vurgu
  tuvalOkUcu: "#007A75",        // Ok ucu rengi
  tuvalGolge: "rgba(30, 29, 27, 0.06)",  // Kutu gölgesi - çok yumuşak, sıcak gölge
  tuvalGolgeSecili: "rgba(0, 122, 117, 0.12)", // Seçili kutu gölgesi - vurgu tonunda

  // Bağlantı modu vurguları
  tuvalBaglantiBekliyor: "#FFF9E6",  // Bağlantı bekleyen kutu arka planı - amber yumuşak
  tuvalBaglantiKenar: "#C48200",     // Bağlantı bekleyen kutu kenarlığı - amber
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

export const spacing = { xs: 6, sm: 10, md: 14, lg: 20, xl: 28 };

export const radius = {
  kart: 20,       // Daha yumuşak (eski 16)
  buton: 14,      // Daha yumuşak (eski 12)
  girdi: 12,      // Daha yumuşak (eski 10)
  kucuk: 10,      // Daha yumuşak (eski 8)
  yuvarlak: 999,
  tuvalKutu: 18,  // Tuval kutuları için özel - daha yumuşak
};

export const shadows = {
  kucuk: {
    shadowColor: "#1E1D1B",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  orta: {
    shadowColor: "#1E1D1B",
    shadowOpacity: 0.07,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  buyuk: {
    shadowColor: "#1E1D1B",
    shadowOpacity: 0.09,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  // Tuval kutuları için özel gölge
  tuvalKutu: {
    shadowColor: "#1E1D1B",
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  tuvalKutuSecili: {
    shadowColor: "#007A75",
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  yukselti: {
    shadowColor: "#007A75",
    shadowOpacity: 0.12,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
};

export const type = {
  logo: { fontFamily: fonts.kalin, fontSize: 38, color: TEMA.vurgu, letterSpacing: -0.5 },
  baslik: { fontFamily: fonts.kalin, fontSize: 30, lineHeight: 38, color: TEMA.ikincil, letterSpacing: -0.3 },
  altBaslik: { fontFamily: fonts.yari, fontSize: 22, lineHeight: 30, color: TEMA.ikincil, letterSpacing: -0.2 },
  govde: { fontFamily: fonts.normal, fontSize: 17, lineHeight: 26, color: TEMA.ikincil },
  govdeKucuk: { fontFamily: fonts.normal, fontSize: 15, lineHeight: 24, color: TEMA.ikincilYumusak },
  etiket: { fontFamily: fonts.yari, fontSize: 12, letterSpacing: 0.6, color: TEMA.ikincilSolgun, textTransform: "uppercase" },
  etiketVurgu: { fontFamily: fonts.yari, fontSize: 12, letterSpacing: 0.6, color: TEMA.vurgu },
  girdi: { fontFamily: fonts.normal, fontSize: 17, lineHeight: 26, color: TEMA.ikincil },
};

export const theme = { colors, fonts, spacing, radius, shadows, type, temayiSec };