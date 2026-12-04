import { sorgu } from "../db.js";

// Kullanıcının bitirmediği ve açık olan odası
export async function aktifOda(kullaniciId) {
  const { rows } = await sorgu(
    `SELECT o.id FROM calisma_odalari o
     JOIN calisma_katilimcilar kt ON kt.oda_id = o.id
     WHERE o.durum = 'aktif' AND kt.kullanici_id = $1 AND kt.bitirdi IS NULL
     LIMIT 1`,
    [kullaniciId]
  );
  return rows[0]?.id ?? null;
}

// Yalnızca kullanıcı odadayken çağrılır, oda yoksa sessizce çıkar
export async function olayKaydet(kullaniciId, tip, { dersId = null, konuId = null, notId = null } = {}) {
  const odaId = await aktifOda(kullaniciId);
  if (!odaId) return;
  await sorgu(
    `INSERT INTO calisma_olaylari (oda_id, kullanici_id, tip, ders_id, konu_id, not_id, zaman)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [odaId, kullaniciId, tip, dersId, konuId, notId, new Date().toISOString()]
  );
}

// Konu geri alınırsa, o odadaki konu olayı silinir
export async function konuOlayiSil(kullaniciId, konuId) {
  const odaId = await aktifOda(kullaniciId);
  if (!odaId) return;
  await sorgu(
    "DELETE FROM calisma_olaylari WHERE oda_id = $1 AND kullanici_id = $2 AND tip = 'konu' AND konu_id = $3",
    [odaId, kullaniciId, konuId]
  );
}