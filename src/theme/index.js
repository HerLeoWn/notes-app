// 60-30-10: %60 zemin, %30 ikincil (koyu yüzeyler ve metin), %10 vurgu (eylemler)
export const colors = {
  zemin: "#FBF8F3",
  kart: "#FFFFFF",
  ikincil: "#2D2A5A",
  ikincilYumusak: "#ECE9FF",
  vurgu: "#FF7A59",
  vurguSari: "#FFC94A",
  metinSolgun: "#6E6A8E",
  sinir: "#EAE6F2",
  tuvalZemin: "#EFE9DF",
  tuvalIzgara: "#D8D0C4",
};

// Nunito: yuvarlak uçlu, sıcak ve okunaklı
export const fonts = {
  normal: "Nunito_400Regular",
  yari: "Nunito_700Bold",
  kalin: "Nunito_800ExtraBold",
};

export const spacing = { xs: 8, sm: 14, md: 18, lg: 26, xl: 36 };
export const radius = { kart: 24, buton: 20 };

export const type = {
  logo: { fontFamily: fonts.kalin, fontSize: 40, color: colors.vurgu },
  baslik: { fontFamily: fonts.kalin, fontSize: 32, lineHeight: 40, color: colors.ikincil },
  altBaslik: { fontFamily: fonts.yari, fontSize: 22, lineHeight: 30, color: colors.ikincil },
  govde: { fontFamily: fonts.normal, fontSize: 17, lineHeight: 26, color: colors.ikincil },
  etiket: { fontFamily: fonts.yari, fontSize: 14, letterSpacing: 0.5, color: colors.metinSolgun },
};

export const theme = { colors, fonts, spacing, radius, type };