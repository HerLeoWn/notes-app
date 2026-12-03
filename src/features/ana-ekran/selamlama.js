// 06-12 günaydın, 12-19 iyi günler, 19-24 iyi akşamlar, 00-06 iyi geceler
export function selamlama(saat = new Date().getHours()) {
  if (saat >= 6 && saat < 12) return "Günaydın";
  if (saat >= 12 && saat < 19) return "İyi günler";
  if (saat >= 19) return "İyi akşamlar";
  return "İyi geceler";
}