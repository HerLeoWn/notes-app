import { theme } from "@/theme";

// Şifre gücü: 4 kriter, her biri bir seviye kazandırır (4 = çok güçlü)
export const KRITERLER = [
  { ad: "8+ karakter", kontrol: (s) => s.length >= 8 },
  { ad: "Büyük harf", kontrol: (s) => /[A-ZÇĞİÖŞÜ]/.test(s) },
  { ad: "Küçük harf", kontrol: (s) => /[a-zçğıöşü]/.test(s) },
  { ad: "Rakam", kontrol: (s) => /\d/.test(s) },
];
export const sifrePuani = (s) => KRITERLER.filter((k) => k.kontrol(s)).length;
export const SEVIYE_YAZILARI = ["Çok zayıf", "Zayıf", "Orta", "Güçlü", "Çok güçlü"];
export const SEVIYE_RENKLERI = [
  theme.colors.vurguCoral,
  theme.colors.vurguCoral,
  theme.colors.vurguAmber,
  theme.colors.basari,
  theme.colors.basari,
];
