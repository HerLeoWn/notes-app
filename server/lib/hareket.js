import { sorgu } from "../db.js";

// "Mesut şunu yaptı" kayıtları. Ana ekrandaki akış buradan beslenir.
export async function hareketKaydet(kullaniciId, tip, metin) {
  await sorgu(
    "INSERT INTO hareketler (kullanici_id, tip, metin, zaman) VALUES ($1, $2, $3, $4)",
    [kullaniciId, tip, metin, new Date().toISOString()]
  );
}