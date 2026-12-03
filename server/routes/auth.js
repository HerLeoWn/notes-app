import { Router } from "express";
import { randomBytes } from "node:crypto";
import { db } from "../db.js";
import { sifreHashle, sifreDogrula } from "../lib/sifre.js";

const router = Router();

function oturumAc(kullaniciId) {
  const token = randomBytes(32).toString("hex");
  db.prepare("INSERT INTO oturumlar (token, kullanici_id, olusturma) VALUES (?, ?, ?)").run(
    token,
    kullaniciId,
    new Date().toISOString()
  );
  return token;
}

function girdiyiKontrolEt(req) {
  const ad = String(req.body?.ad ?? "").trim();
  const sifre = String(req.body?.sifre ?? "");
  if (ad.length < 2 || ad.length > 30) return { hata: "Ad 2 ile 30 karakter arasında olmalı" };
  if (sifre.length < 6) return { hata: "Şifre en az 6 karakter olmalı" };
  return { ad, sifre };
}

router.post("/kayit", async (req, res) => {
  const girdi = girdiyiKontrolEt(req);
  if (girdi.hata) return res.status(400).json({ hata: girdi.hata });

  const mevcut = db.prepare("SELECT id FROM kullanicilar WHERE ad = ?").get(girdi.ad);
  if (mevcut) return res.status(409).json({ hata: "Bu isim zaten kayıtlı, giriş yapmayı dene" });

  const hash = await sifreHashle(girdi.sifre);
  const sonuc = db
    .prepare("INSERT INTO kullanicilar (ad, sifre_hash, olusturma) VALUES (?, ?, ?)")
    .run(girdi.ad, hash, new Date().toISOString());

  const kullanici = { id: Number(sonuc.lastInsertRowid), ad: girdi.ad };
  res.status(201).json({ token: oturumAc(kullanici.id), kullanici });
});

router.post("/giris", async (req, res) => {
  const girdi = girdiyiKontrolEt(req);
  if (girdi.hata) return res.status(400).json({ hata: girdi.hata });

  const kayit = db.prepare("SELECT id, ad, sifre_hash FROM kullanicilar WHERE ad = ?").get(girdi.ad);
  const gecerli = kayit && (await sifreDogrula(girdi.sifre, kayit.sifre_hash));
  if (!gecerli) return res.status(401).json({ hata: "İsim ya da şifre hatalı" });

  res.json({ token: oturumAc(kayit.id), kullanici: { id: kayit.id, ad: kayit.ad } });
});

router.post("/cikis", (req, res) => {
  if (req.oturumToken) db.prepare("DELETE FROM oturumlar WHERE token = ?").run(req.oturumToken);
  res.status(204).end();
});

// Uygulama açılınca kayıtlı oturumun hâlâ geçerli olup olmadığını kontrol eder
router.get("/ben", (req, res) => {
  if (!req.kullaniciId) return res.status(401).json({ hata: "Oturum yok", oturumSuz: true });
  const kullanici = db.prepare("SELECT id, ad FROM kullanicilar WHERE id = ?").get(req.kullaniciId);
  res.json(kullanici);
});

export default router;