// 60-30-10 KURALI UYGULAMALI TEMA - TEK AÇIK TEMA (UX ODAKLI)
// 60% → Zemin/Yüzeyler (Ana arka plan, kartlar, tuval) - SICAK BEYAZ/KREM TONLARI
// 30% → İkincil (Metin, ikincil yüzeyler, kenarlıklar) - SICAK KAHVE/KAHVERENGİ GRILER
// 10% → Vurgu (CTA butonlar, linkler, odak halkaları, kritik aksiyonlar) - SICAK CORAL/TERRAKOTA/AMBER (MAVİ YOK!)

const TEMA = {
  // ===== 60% - ZEMİN / YÜZEYLER (SICAK BEYAZLAR/KREMLER) =====
  // Figma/Notion tarzı yumuşak, göz yormaz, ÇOK SICAK tonlu arka planlar
  zemin: "#FDFBF7",           // Ana sayfa arka planı - çok sıcak, kremli beyaz
  zeminAlt: "#FAF6F0",        // Hafif ayrım için (sidebar, header vb.) - krem tonu
  kart: "#FFFFFF",            // Kartlar, modallar, kutular - saf beyaz
  kartYukselti: "#FDFBF7",    // Hover/aktif kart - çok hafif sıcaklık

  // Tuval (Canvas) özel zeminler - Figma tarzı gridli tuval
  tuvalZemin: "#F7F3EB",      // Tuval arka planı - çok hafif sıcak krem, grid için ideal
  tuvalIzgara: "#E8E0D4",     // Grid çizgisi rengi - görünür ama rahatsız etmez, sıcak ton

  // ===== 30% - İKİNCİL / METİN / KENARLIKLAR (SICAK KAHVE/KAHVERENGİ GRILER) =====
  ikincil: "#2D2823",         // Ana metin - koyu ama siyah değil, ÇOK SICAK koyu kahve
  ikincilYumusak: "#6B5E53",  // İkincil metin, açıklamalar - sıcak orta kahverengi gri
  ikincilSolgun: "#A89B8E",   // Placeholder, ipuçları, devre dışı metin - sıcak açık kahverengi gri
  metinSolgun: "#A89B8E",     // Geriye uyumluluk: ikincilSolgun aliasi (13 dosya bu ismi kullanıyor)
  sinir: "#E0D8CB",           // Kenarlıklar, ayraçlar - çok yumuşak, sıcak krem-bej
  sinirKoyu: "#D0C5B5",       // Biraz daha görünür kenarlık (focus, seçili) - sıcak bej
  girdiArka: "#FFFFFF",       // Input arka planı
  girdiOdak: "#FDF5EB",       // Input focus arka planı - çok hafif coral/amber tonu

  // ===== 10% - VURGU / EYLEM RENKLERİ (SICAK CORAL, TERRAKOTA, AMBER - MAVİ YOK!) =====
  // Ana vurgu: SICAK CORAL/TERRAKOTA - Figma mavi yerine sıcak, enerjik, insan tonu
  vurgu: "#D95A3A",           // Ana vurgu (CTA, linkler, seçim) - SICAK CORAL/TERRAKOTA - WCAG AA
  vurguYumusak: "#FDEDE8",    // Vurgu arka planı (badge, hover) - çok yumuşak coral
  vurguKoyu: "#C0482E",       // Hover/pressed durumları - koyu terrakota
  vurguCoral: "#D95A3A",      // Destructive/tehlikeli işlemler - aynı ana vurgu (coral)
  vurguCoralYumusak: "#FDEDE8",
  vurguAmber: "#C4781A",      // Uyarı, bekleme - SICAK AMBER (turuncu-kahve arası)
  vurguAmberYumusak: "#FFF3E0",
  basari: "#7A8C3D",          // Başarı, onay - SICAK YEŞİL (zeytin/çam yeşili, mavi yeşil değil)
  basariYumusak: "#F0F5E6",

  // ===== ANLAMSAL RENKLER =====
  hata: "#D95A3A",            // Hata - coral/terrakota (kırmızı-mavi karışımı değil)
  hataYumusak: "#FDEDE8",
  bilgi: "#C4781A",           // Bilgi - amber (mavi yerine sıcak amber)
  bilgiYumusak: "#FFF3E0",

  // ===== ÖZEL: POMODORO =====
  pomodoroCalisma: "#D95A3A",   // Çalışma fazı - SICAK CORAL/TERRAKOTA (odaklanma, enerji)
  pomodoroMola: "#C4781A",      // Mola fazı - SICAK AMBER (dinlenme, keyif)
  pomodoroCalismaYumusak: "#FDEDE8",
  pomodoroMolaYumusak: "#FFF3E0",

  // ===== ÖZEL: TUVAL (CANVAS) - FIGMA TARZI =====
  tuvalKutu: "#FFFFFF",         // Kutu arka planı - beyaz, gölge ile ayrılır
  tuvalKenar: "#E0D8CB",        // Kutu kenarlığı - çok ince, yumuşak, sıcak bej
  tuvalKenarSecili: "#D95A3A",  // Seçili kutu kenarlığı - SICAK CORAL vurgu
  tuvalMetin: "#2D2823",        // Kutu içi metin - ana metin rengi (sıcak koyu kahve)
  tuvalMetinSoluk: "#A89B8E",   // Boş kutu placeholder - solgun sıcak kahverengi gri
  tuvalVurgu: "#D95A3A",        // Oklar, bağlantı çizgileri - SICAK CORAL vurgu
  tuvalVurguYumusak: "#FDEDE8", // Ok etiketi arka planı - yumuşak coral
  tuvalOkUcu: "#D95A3A",        // Ok ucu rengi - SICAK CORAL
  tuvalGolge: "rgba(45, 40, 35, 0.06)",  // Kutu gölgesi - çok yumuşak, SICAK gölge (kahve tonu)
  tuvalGolgeSecili: "rgba(217, 90, 58, 0.12)", // Seçili kutu gölgesi - coral tonunda

  // Bağlantı modu vurguları
  tuvalBaglantiBekliyor: "#FFF3E0",  // Bağlantı bekleyen kutu arka planı - amber yumuşak
  tuvalBaglantiKenar: "#C4781A",     // Bağlantı bekleyen kutu kenarlığı - sıcak amber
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
  dis: "ArchivoBlack_400Regular", // Display/başlık fontu — kalın, karakterli (Google Fonts: Archivo Black)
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
    shadowColor: "#6B5E53",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  orta: {
    shadowColor: "#6B5E53",
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  buyuk: {
    shadowColor: "#6B5E53",
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  // Tuval kutuları için özel gölge - SICAK TONLAR (teal yok!)
  tuvalKutu: {
    shadowColor: "#6B5E53",
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  tuvalKutuSecili: {
    shadowColor: "#D95A3A",  // SICAK CORAL - teal yerine
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  yukselti: {
    shadowColor: "#D95A3A",  // SICAK CORAL - teal yerine
    shadowOpacity: 0.12,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
};

export const type = {
  logo: { fontFamily: fonts.dis, fontSize: 38, color: TEMA.vurgu, letterSpacing: 0 },
  baslik: { fontFamily: fonts.kalin, fontSize: 30, lineHeight: 38, color: TEMA.ikincil, letterSpacing: -0.5 },
  altBaslik: { fontFamily: fonts.kalin, fontSize: 18, lineHeight: 26, color: TEMA.ikincil, letterSpacing: -0.2 },
  govde: { fontFamily: fonts.normal, fontSize: 17, lineHeight: 26, color: TEMA.ikincil },
  govdeKucuk: { fontFamily: fonts.normal, fontSize: 15, lineHeight: 24, color: TEMA.ikincilYumusak },
  etiket: { fontFamily: fonts.yari, fontSize: 12, letterSpacing: 0.6, color: TEMA.ikincilSolgun, textTransform: "uppercase" },
  etiketVurgu: { fontFamily: fonts.yari, fontSize: 12, letterSpacing: 0.6, color: TEMA.vurgu },
  girdi: { fontFamily: fonts.normal, fontSize: 17, lineHeight: 26, color: TEMA.ikincil },
};

export const theme = { colors, fonts, spacing, radius, shadows, type, temayiSec };