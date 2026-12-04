// 60-30-10 KURALI UYGULAMALI TEMA
// 60% → Zemin/Yüzeyler (Ana arka plan, kartlar)
// 30% → İkincil (Metin, ikincil yüzeyler, kenarlıklar)
// 10% → Vurgu (CTA butonlar, linkler, odak halkaları, kritik aksiyonlar)

const ACIK = {
  // ===== 60% - ZEMİN / YÜZEYLER =====
  zemin: "#FAFAF8",
  zeminAlt: "#F1F0EB",
  kart: "#FFFFFF",
  kartYukselti: "#FEFEFE",
  tuvalZemin: "#F5F5F0",
  tuvalIzgara: "#E8E4D9",

  // ===== 30% - İKİNCİL / METİN / KENARLIKLAR =====
  ikincil: "#1A1F2E",
  ikincilYumusak: "#3D4455",
  ikincilSolgun: "#8A919E",
  sinir: "#E1E0DD",
  sinirKoyu: "#D0CED8",
  girdiArka: "#FFFFFF",
  girdiOdak: "#F0F7FF",

  // ===== 10% - VURGU / EYLEM RENKLERİ =====
  vurgu: "#0D9488",        // Teal-700 - Daha erişilebilir (WCAG AA 4.5:1 beyaz üzerine)
  vurguYumusak: "#CCFBF7",
  vurguKoyu: "#0F766E",
  vurguCoral: "#E85D4A",
  vurguCoralYumusak: "#FFF0ED",
  vurguAmber: "#F59E0B",
  vurguAmberYumusak: "#FEF3C7",
  basari: "#16A34A",
  basariYumusak: "#DCFCE7",

  // ===== ANLAMSAL RENKLER =====
  hata: "#DC2626",
  hataYumusak: "#FEE2E2",
  bilgi: "#2563EB",
  bilgiYumusak: "#DBEAFE",

  // ===== ÖZEL: POMODORO =====
  pomodoroCalisma: "#0D9488",   // Teal - çalışma fazı
  pomodoroMola: "#F59E0B",      // Amber - mola fazı
  pomodoroCalismaYumusak: "#CCFBF7",
  pomodoroMolaYumusak: "#FEF3C7",

  // ===== ÖZEL: TUVAL (CANVAS) =====
  tuvalZemin: "#F5F5F0",
  tuvalKutu: "#FFFFFF",
  tuvalKenar: "#E8E4D9",
  tuvalMetin: "#1A1F2E",
  tuvalVurgu: "#0D9488",
};

const KOYU = {
  // ===== 60% - ZEMİN / YÜZEYLER =====
  zemin: "#0F1419",
  zeminAlt: "#161D25",
  kart: "#1C232D",
  kartYukselti: "#232C38",
  tuvalZemin: "#141A20",
  tuvalIzgara: "#2A3440",

  // ===== 30% - İKİNCİL / METİN / KENARLIKLAR =====
  ikincil: "#F0F2F5",
  ikincilYumusak: "#B8BDC6",
  ikincilSolgun: "#8A919E",
  sinir: "#2A3440",
  sinirKoyu: "#3A4654",
  girdiArka: "#232C38",
  girdiOdak: "#1E3A5F",

  // ===== 10% - VURGU / EYLEM RENKLERİ =====
  vurgu: "#2DD4BF",        // Teal-400 - Koyu modda daha parlak (WCAG AA)
  vurguYumusak: "#0D3A36",
  vurguKoyu: "#14B8A6",
  vurguCoral: "#FB7185",
  vurguCoralYumusak: "#3A1A1C",
  vurguAmber: "#FBBF24",
  vurguAmberYumusak: "#3A2E0A",
  basari: "#4ADE80",
  basariYumusak: "#0A2A14",

  // ===== ANLAMSAL RENKLER =====
  hata: "#F87171",
  hataYumusak: "#3A1A1C",
  bilgi: "#60A5FA",
  bilgiYumusak: "#1A2E4A",

  // ===== ÖZEL: POMODORO =====
  pomodoroCalisma: "#2DD4BF",
  pomodoroMola: "#FBBF24",
  pomodoroCalismaYumusak: "#0D3A36",
  pomodoroMolaYumusak: "#3A2E0A",

  // ===== ÖZEL: TUVAL (CANVAS) =====
  tuvalZemin: "#0D1117",
  tuvalKutu: "#212A36",
  tuvalKenar: "#30363D",
  tuvalMetin: "#EDF2F7",
  tuvalVurgu: "#2DD4BF",
};

// Tema yardımcı fonksiyonu
export function temayiSec(koyuMod) {
  return koyuMod ? KOYU : ACIK;
}

// Varsayılan (açık) tema - geriye uyumluluk için
export const colors = ACIK;

export const fonts = {
  normal: "Nunito_400Regular",
  yari: "Nunito_700Bold",
  kalin: "Nunito_800ExtraBold",
};

export const spacing = { xs: 8, sm: 14, md: 18, lg: 26, xl: 36 };
export const radius = { kart: 24, buton: 20, girdi: 14, kucuk: 10 };

export const shadows = {
  kucuk: {
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  orta: {
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  buyuk: {
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 6,
  },
  yukselti: {
    shadowColor: ACIK.vurgu,
    shadowOpacity: 0.2,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
};

export const type = {
  logo: { fontFamily: fonts.kalin, fontSize: 40, color: ACIK.vurgu },
  baslik: { fontFamily: fonts.kalin, fontSize: 32, lineHeight: 40, color: ACIK.ikincil },
  altBaslik: { fontFamily: fonts.yari, fontSize: 22, lineHeight: 30, color: ACIK.ikincil },
  govde: { fontFamily: fonts.normal, fontSize: 17, lineHeight: 26, color: ACIK.ikincil },
  govdeKucuk: { fontFamily: fonts.normal, fontSize: 15, lineHeight: 24, color: ACIK.ikincil },
  etiket: { fontFamily: fonts.yari, fontSize: 13, letterSpacing: 0.5, color: ACIK.ikincilSolgun },
  etiketVurgu: { fontFamily: fonts.yari, fontSize: 13, letterSpacing: 0.5, color: ACIK.vurgu },
  girdi: { fontFamily: fonts.normal, fontSize: 16, lineHeight: 24, color: ACIK.ikincil },
};

export const theme = { colors, fonts, spacing, radius, shadows, type, temayiSec, ACIK, KOYU };
