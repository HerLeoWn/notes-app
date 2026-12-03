import { Router } from "express";
import { db } from "../db.js";
import { bugunTarih } from "../lib/tarih.js";
import { hareketKaydet } from "../lib/hareket.js";

const router = Router();

router.get("/", (req, res) => {
  const tarih = String(req.query.tarih ?? bugunTarih());
  const liste = db
    .prepare(
      `SELECT g.id, g.baslik, g.tamamlandi, k.ad AS sahibi
       FROM gorevler g
       LEFT JOIN kullanicilar k ON k.id = g.kullanici_id
       WHERE g.tarih = ?
       ORDER BY g.id`
    )
    .all(tarih);
  res.json(liste.map((g) => ({ ...g, tamamlandi: !!g.tamamlandi })));
});

router.post("/", (req, res) => {
  const baslik = String(req.body?.baslik ?? "").trim();
  if (!baslik) return res.status(400).json({ hata: "Görev boş olamaz" });

  const sonuc = db
    .prepare("INSERT INTO gorevler (kullanici_id, baslik, tarih) VALUES (?, ?, ?)")
    .run(req.kullaniciId, baslik, bugunTarih());

  if (req.kullaniciId) hareketKaydet(req.kullaniciId, "gorev", `"${baslik}" görevini ekledi`);
  res.status(201).json({ id: sonuc.lastInsertRowid });
});

router.patch("/:id", (req, res) => {
  const tamamlandi = req.body?.tamamlandi ? 1 : 0;
  db.prepare("UPDATE gorevler SET tamamlandi = ? WHERE id = ?").run(tamamlandi, req.params.id);

  if (tamamlandi && req.kullaniciId) {
    const gorev = db.prepare("SELECT baslik FROM gorevler WHERE id = ?").get(req.params.id);
    if (gorev) hareketKaydet(req.kullaniciId, "gorev", `"${gorev.baslik}" görevini tamamladı`);
  }
  res.json({ ok: true });
});

router.delete("/:id", (req, res) => {
  db.prepare("DELETE FROM gorevler WHERE id = ?").run(req.params.id);
  res.status(204).end();
});

export default router;