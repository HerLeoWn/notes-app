import { Router } from "express";
import { db } from "../db.js";
import { hareketKaydet } from "../lib/hareket.js";

const router = Router();

router.get("/", (_req, res) => {
  const liste = db
    .prepare(
      `SELECT n.id, n.baslik, n.olusturma, k.ad AS sahibi
       FROM notlar n
       LEFT JOIN kullanicilar k ON k.id = n.kullanici_id
       ORDER BY n.guncelleme DESC`
    )
    .all();
  res.json(liste);
});

router.post("/", (req, res) => {
  const baslik = String(req.body?.baslik ?? "").trim();
  const icerik = String(req.body?.icerik ?? "").trim();
  if (!baslik) return res.status(400).json({ hata: "Başlık gerekli" });

  const simdi = new Date().toISOString();
  const sonuc = db
    .prepare(
      "INSERT INTO notlar (kullanici_id, baslik, tuval, olusturma, guncelleme) VALUES (?, ?, ?, ?, ?)"
    )
    .run(
      req.kullaniciId,
      baslik,
      JSON.stringify({ icerik, kutular: [], oklar: [] }),
      simdi,
      simdi
    );

  if (req.kullaniciId) hareketKaydet(req.kullaniciId, "not", `"${baslik}" notunu ekledi`);
  res.status(201).json({ id: sonuc.lastInsertRowid, baslik });
});

router.delete("/:id", (req, res) => {
  db.prepare("DELETE FROM notlar WHERE id = ?").run(req.params.id);
  res.status(204).end();
});

export default router;