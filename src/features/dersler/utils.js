// Düz konu listesini, üst-alt ilişkisine göre ağaca çevirir
export function konuAgaci(liste, ustId = null) {
  return liste
    .filter((k) => (k.ust_id ?? null) === ustId)
    .map((k) => ({ ...k, alt: konuAgaci(liste, k.id) }));
}

// Sınava kaç gün kaldığını hesaplar. Tarih yoksa null döner.
export function sinaviKalanGun(tarih) {
  if (!tarih) return null;
  const bugun = new Date();
  bugun.setHours(0, 0, 0, 0);
  const hedef = new Date(`${tarih}T00:00:00`);
  return Math.ceil((hedef - bugun) / 86400000);
}

// Bugünün yerel tarihi, YYYY-AA-GG
export function yerelTarih(d = new Date()) {
  const ay = String(d.getMonth() + 1).padStart(2, "0");
  const gun = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${ay}-${gun}`;
}

// 0-1 gün: acil, 2-7 gün: yakın. Daha uzaktaki sınavlar için null.
export function aciliyet(kalan) {
  if (kalan === null || kalan < 0 || kalan > 7) return null;
  return kalan <= 1 ? "acil" : "yakin";
}

// Yalnızca en yakın sınav için bildirim üretir
export function sinavBildirimi(sinavlar) {
  const aday = sinavlar
    .map((s) => ({ sinav: s, kalan: sinaviKalanGun(s.tarih) }))
    .filter((x) => aciliyet(x.kalan) !== null)
    .sort((a, b) => a.kalan - b.kalan)[0];
  return aday ? { ...aday, aciliyet: aciliyet(aday.kalan) } : null;
}