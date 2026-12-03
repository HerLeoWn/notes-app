import { Router } from "express";
import { db } from "../db.js";

const router = Router();

router.get("/", (_req, res) => {
  res.json(db.prepare("SELECT id, ad FROM kullanicilar ORDER BY ad").all());
});

// Aynı isim tekrar girilirse mevcut hesap döner
router.post("/", (req, res) => {
  const ad = String(req.body?.ad ?? "").trim();
  if (!ad) return res.status(400).json({ hata: "Ad gerekli" });
  if (ad.length > 30) return res.status(400).json({ hata: "Ad çok uzun" });

  db.prepare("INSERT OR IGNORE INTO kullanicilar (ad, olusturma) VALUES (?, ?)").run(
    ad,
    new Date().toISOString()
  );
  const kullanici = db.prepare("SELECT id, ad FROM kullanicilar WHERE ad = ?").get(ad);
  res.status(201).json(kullanici);
});

export default router;