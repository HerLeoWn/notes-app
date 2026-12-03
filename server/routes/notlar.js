import { Router } from "express";
import { db } from "../db.js";
import { hareketKaydet } from "../lib/hareket.js";

const router = Router();

router.get("/", (_req, res) => {
  const liste = db
    .prepare(
      `SELECT n.id, n.baslik, n.olusturma, n.guncelleme, k.ad AS sahibi
       FROM notlar n
       LEFT JOIN kullanicilar k ON k.id = n.kullanici_id
       ORDER BY n.guncelleme DESC`
    )
    .all();
  res.json(liste);
});

router.get("/:id", (req, res) => {
  const not = db
    .prepare(
      `SELECT n.id, n.baslik, n.tuval, n.olusturma, n.guncelleme, k.ad AS sahibi
       FROM notlar n
       LEFT JOIN kullanicilar k ON k.id = n.kullanici_id
       WHERE n.id = ?`
    )
    .get(req.params.id);
  if (!not) return res.status(404).json({ hata: "Not bulunamadı" });

  const { tuval, ...alanlar } = not;
  res.json({ ...alanlar, icerik: JSON.parse(tuval).icerik ?? "" });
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

router.put("/:id", (req, res) => {
  const baslik = String(req.body?.baslik ?? "").trim();
  const icerik = String(req.body?.icerik ?? "");
  if (!baslik) return res.status(400).json({ hata: "Başlık boş olamaz" });

  const mevcut = db.prepare("SELECT tuval FROM notlar WHERE id = ?").get(req.params.id);
  if (!mevcut) return res.status(404).json({ hata: "Not bulunamadı" });

  const tuval = { ...JSON.parse(mevcut.tuval), icerik };
  db.prepare("UPDATE notlar SET baslik = ?, tuval = ?, guncelleme = ? WHERE id = ?").run(
    baslik,
    JSON.stringify(tuval),
    new Date().toISOString(),
    req.params.id
  );
  res.json({ ok: true });
});

router.delete("/:id", (req, res) => {
  db.prepare("DELETE FROM notlar WHERE id = ?").run(req.params.id);
  res.status(204).end();
});

export default router;