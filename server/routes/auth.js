import { Router } from "express";
import { randomBytes } from "node:crypto";
import { sorgu } from "../db.js";
import { sifreHashle, sifreDogrula } from "../lib/sifre.js";

const router = Router();

async function oturumAc(kullaniciId) {
  const token = randomBytes(32).toString("hex");
  await sorgu("INSERT INTO oturumlar (token, kullanici_id, olusturma) VALUES ($1, $2, $3)", [
    token,
    kullaniciId,
    new Date().toISOString(),
  ]);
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

  const mevcut = await sorgu("SELECT id FROM kullanicilar WHERE LOWER(ad) = LOWER($1)", [girdi.ad]);
  if (mevcut.rowCount > 0) {
    return res.status(409).json({ hata: "Bu isim zaten kayıtlı, giriş yapmayı dene" });
  }

  const hash = await sifreHashle(girdi.sifre);
  const { rows } = await sorgu(
    "INSERT INTO kullanicilar (ad, sifre_hash, olusturma) VALUES ($1, $2, $3) RETURNING id, ad",
    [girdi.ad, hash, new Date().toISOString()]
  );

  const kullanici = rows[0];
  res.status(201).json({ token: await oturumAc(kullanici.id), kullanici });
});

router.post("/giris", async (req, res) => {
  const girdi = girdiyiKontrolEt(req);
  if (girdi.hata) return res.status(400).json({ hata: girdi.hata });

  const { rows } = await sorgu(
    "SELECT id, ad, sifre_hash FROM kullanicilar WHERE LOWER(ad) = LOWER($1)",
    [girdi.ad]
  );
  const kayit = rows[0];
  const gecerli = kayit && (await sifreDogrula(girdi.sifre, kayit.sifre_hash));
  if (!gecerli) return res.status(401).json({ hata: "İsim ya da şifre hatalı" });

  res.json({ token: await oturumAc(kayit.id), kullanici: { id: kayit.id, ad: kayit.ad } });
});

router.post("/cikis", async (req, res) => {
  if (req.oturumToken) {
    await sorgu("DELETE FROM oturumlar WHERE token = $1", [req.oturumToken]);
  }
  res.status(204).end();
});

router.get("/ben", async (req, res) => {
  if (!req.kullaniciId) {
    return res.status(401).json({ hata: "Oturum yok", oturumSuz: true });
  }
  const { rows } = await sorgu("SELECT id, ad FROM kullanicilar WHERE id = $1", [req.kullaniciId]);
  if (!rows[0]) return res.status(401).json({ hata: "Oturum geçersiz", oturumSuz: true });
  res.json(rows[0]);
});

export default router;