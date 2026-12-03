// Düz konu listesini, üst-alt ilişkisine göre ağaca çevirir
export function konuAgaci(liste, ustId = null) {
  return liste
    .filter((k) => (k.ust_id ?? null) === ustId)
    .map((k) => ({ ...k, alt: konuAgaci(liste, k.id) }));
}

// Sınava kaç gün kaldığını hesaplar
export function sinaviKalanGun(tarih) {
  if (!tarih) return null;
  const bugun = new Date();
  bugun.setHours(0, 0, 0, 0);
  const hedef = new Date(`${tarih}T00:00:00`);
  return Math.ceil((hedef - bugun) / 86400000);
}