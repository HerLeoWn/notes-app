import { Router } from "express";
import { sorgu } from "../db.js";
import { bugunTarih, gunEkle } from "../lib/tarih.js";
import { olayKaydet, konuOlayiSil } from "../lib/calisma.js";

const router = Router();

const tarihGecerli = (t) => !t || /^\d{4}-\d{2}-\d{2}$/.test(t);
const grupTemizle = (g) => String(g ?? "").trim().slice(0, 30) || "Genel";

async function sinavSahibiMi(sinavId, kullaniciId) {
  const { rowCount } = await sorgu("SELECT 1 FROM sinavlar WHERE id = $1 AND kullanici_id = $2", [
    sinavId,
    kullaniciId,
  ]);
  return rowCount > 0;
}

// Sınavlar ve dersler, her dersin konu ilerlemesiyle birlikte
router.get("/", async (req, res) => {
  const sinavlar = await sorgu(
    "SELECT id, ad, tarih FROM sinavlar WHERE kullanici_id = $1 ORDER BY id",
    [req.kullaniciId]
  );
  const dersler = await sorgu(
    `SELECT d.id, d.ad, d.grup, d.sinav_id,
       (SELECT COUNT(*)::int FROM konular k WHERE k.ders_id = d.id) AS toplam,
       (SELECT COUNT(*)::int FROM konular k WHERE k.ders_id = d.id AND k.tamamlandi) AS tamam
     FROM dersler d
     WHERE d.kullanici_id = $1
     ORDER BY d.id`,
    [req.kullaniciId]
  );
  res.json({ sinavlar: sinavlar.rows, dersler: dersler.rows });
});

router.post("/sinav", async (req, res) => {
  const ad = String(req.body?.ad ?? "").trim();
  const tarih = req.body?.tarih ? String(req.body.tarih) : null;
  if (!ad) return res.status(400).json({ hata: "Sınav adı gerekli" });
  if (!tarihGecerli(tarih)) return res.status(400).json({ hata: "Tarih YYYY-AA-GG biçiminde olmalı" });

  const { rows } = await sorgu(
    "INSERT INTO sinavlar (kullanici_id, ad, tarih, olusturma) VALUES ($1, $2, $3, $4) RETURNING id",
    [req.kullaniciId, ad, tarih, new Date().toISOString()]
  );
  res.status(201).json({ id: rows[0].id });
});

router.put("/sinav/:id", async (req, res) => {
  const ad = String(req.body?.ad ?? "").trim();
  const tarih = req.body?.tarih ? String(req.body.tarih) : null;
  if (!ad) return res.status(400).json({ hata: "Sınav adı gerekli" });
  if (!tarihGecerli(tarih)) return res.status(400).json({ hata: "Tarih YYYY-AA-GG biçiminde olmalı" });

  await sorgu("UPDATE sinavlar SET ad = $1, tarih = $2 WHERE id = $3 AND kullanici_id = $4", [
    ad,
    tarih,
    req.params.id,
    req.kullaniciId,
  ]);
  res.json({ ok: true });
});

// Sınavı ve bağlı dersleri, konuları siler (ON DELETE CASCADE)
router.delete("/sinav/:id", async (req, res) => {
  await sorgu("DELETE FROM sinavlar WHERE id = $1 AND kullanici_id = $2", [
    req.params.id,
    req.kullaniciId,
  ]);
  res.status(204).end();
});

// Bir sınava birden fazla ders ekler. Her satır bir ders. Aynı isimdeki dersler atlanır.
router.post("/toplu", async (req, res) => {
  const sinavId = Number(req.body?.sinavId);
  const grup = grupTemizle(req.body?.grup);
  const satirlar = String(req.body?.dersler ?? "")
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (satirlar.length === 0) return res.status(400).json({ hata: "En az bir ders yaz" });
  if (!(await sinavSahibiMi(sinavId, req.kullaniciId))) {
    return res.status(404).json({ hata: "Sınav bulunamadı" });
  }

  const mevcut = await sorgu("SELECT LOWER(ad) AS ad FROM dersler WHERE sinav_id = $1", [sinavId]);
  const kayitli = new Set(mevcut.rows.map((r) => r.ad));
  const simdi = new Date().toISOString();
  let eklenen = 0;

  for (const ad of [...new Set(satirlar)]) {
    const anahtar = ad.toLowerCase();
    if (kayitli.has(anahtar)) continue;
    await sorgu(
      "INSERT INTO dersler (kullanici_id, sinav_id, ad, grup, olusturma) VALUES ($1, $2, $3, $4, $5)",
      [req.kullaniciId, sinavId, ad.slice(0, 60), grup, simdi]
    );
    kayitli.add(anahtar);
    eklenen++;
  }
  res.status(201).json({ eklenen });
});

// Serbest ders (sınava bağlı değil) ya da tek bir ders
router.post("/", async (req, res) => {
  const ad = String(req.body?.ad ?? "").trim();
  const grup = grupTemizle(req.body?.grup);
  const sinavId = req.body?.sinavId ? Number(req.body.sinavId) : null;
  if (!ad) return res.status(400).json({ hata: "Ders adı gerekli" });

  if (sinavId && !(await sinavSahibiMi(sinavId, req.kullaniciId))) {
    return res.status(404).json({ hata: "Sınav bulunamadı" });
  }

  const { rows } = await sorgu(
    "INSERT INTO dersler (kullanici_id, sinav_id, ad, grup, olusturma) VALUES ($1, $2, $3, $4, $5) RETURNING id",
    [req.kullaniciId, sinavId, ad, grup, new Date().toISOString()]
  );
  res.status(201).json({ id: rows[0].id });
});

router.delete("/:id", async (req, res) => {
  await sorgu("DELETE FROM dersler WHERE id = $1 AND kullanici_id = $2", [req.params.id, req.kullaniciId]);
  res.status(204).end();
});

// Bir dersin tüm konuları, düz liste
router.get("/:dersId/konular", async (req, res) => {
  const { rows } = await sorgu(
    `SELECT id, ad, ust_id, tamamlandi FROM konular
     WHERE ders_id = $1 AND kullanici_id = $2
     ORDER BY id`,
    [req.params.dersId, req.kullaniciId]
  );
  res.json(rows);
});

router.post("/konu", async (req, res) => {
  const dersId = Number(req.body?.dersId);
  const ustId = req.body?.ustId ? Number(req.body.ustId) : null;
  const ad = String(req.body?.ad ?? "").trim();
  if (!ad) return res.status(400).json({ hata: "Konu adı gerekli" });

  const ders = await sorgu("SELECT id FROM dersler WHERE id = $1 AND kullanici_id = $2", [
    dersId,
    req.kullaniciId,
  ]);
  if (!ders.rowCount) return res.status(404).json({ hata: "Ders bulunamadı" });

  if (ustId) {
    const ust = await sorgu(
      "SELECT id FROM konular WHERE id = $1 AND ders_id = $2 AND kullanici_id = $3",
      [ustId, dersId, req.kullaniciId]
    );
    if (!ust.rowCount) return res.status(404).json({ hata: "Üst konu bulunamadı" });
  }

  const { rows } = await sorgu(
    `INSERT INTO konular (kullanici_id, ders_id, ust_id, ad, olusturma)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [req.kullaniciId, dersId, ustId, ad, new Date().toISOString()]
  );
  res.status(201).json({ id: rows[0].id });
});

router.patch("/konu/:id", async (req, res) => {
  const konuId = Number(req.params.id);
  const { rows, rowCount } = await sorgu(
    "SELECT id, ders_id FROM konular WHERE id = $1 AND kullanici_id = $2",
    [konuId, req.kullaniciId]
  );
  if (!rowCount) return res.status(404).json({ hata: "Konu bulunamadı" });

  const ad = req.body?.ad ? String(req.body.ad).trim() : null;
  const tamamlandi = typeof req.body?.tamamlandi === "boolean" ? req.body.tamamlandi : null;

  await sorgu(
    `UPDATE konular SET ad = COALESCE($1, ad), tamamlandi = COALESCE($2, tamamlandi)
     WHERE id = $3 AND kullanici_id = $4`,
    [ad, tamamlandi, konuId, req.kullaniciId]
  );

  if (tamamlandi !== null) {
    await sorgu("DELETE FROM tekrarlar WHERE konu_id = $1", [konuId]);

    if (tamamlandi) {
      const bugun = bugunTarih();
      for (const n of [1, 3, 7]) {
        await sorgu(
          "INSERT INTO tekrarlar (kullanici_id, konu_id, hedef_tarih) VALUES ($1, $2, $3)",
          [req.kullaniciId, konuId, gunEkle(bugun, n)]
        );
      }
      await olayKaydet(req.kullaniciId, "konu", { dersId: rows[0].ders_id, konuId });
    } else {
      await konuOlayiSil(req.kullaniciId, konuId);
    }
  }

  res.json({ ok: true });
});

router.delete("/konu/:id", async (req, res) => {
  await sorgu("DELETE FROM konular WHERE id = $1 AND kullanici_id = $2", [req.params.id, req.kullaniciId]);
  res.status(204).end();
});

export default router;