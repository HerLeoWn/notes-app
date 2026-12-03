import { db } from "../db.js";

// "Mesut şunu yaptı" kayıtları. Ana ekrandaki akış buradan beslenir.
export function hareketKaydet(kullaniciId, tip, metin) {
  db.prepare(
    "INSERT INTO hareketler (kullanici_id, tip, metin, zaman) VALUES (?, ?, ?, ?)"
  ).run(kullaniciId, tip, metin, new Date().toISOString());
}