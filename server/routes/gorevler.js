import { Router } from "express";
import { sorgu } from "../db.js";
import { bugunTarih } from "../lib/tarih.js";
import { hareketKaydet } from "../lib/hareket.js";

const router = Router();

router.get("/", async (req, res) => {
  const bugun = String(req.query.tarih ?? bugunTarih());
  const { rows } = await sorgu(
    `SELECT g.id, g.baslik, g.tamamlandi, g.tarih, k.ad AS sahibi
     FROM gorevler g
     LEFT JOIN kullanicilar k ON k.id = g.kullanici_id
     WHERE g.kullanici_id = $2 AND (g.tarih = $1 OR (g.tamamlandi = FALSE AND g.tarih < $1))
     ORDER BY g.tamamlandi, g.tarih, g.id`,
    [bugun, req.kullaniciId]
  );
  res.json(rows.map((g) => ({ ...g, gecmis: g.tarih < bugun })));
});

router.post("/", async (req, res) => {
  const baslik = String(req.body?.baslik ?? "").trim();
  const konuId = req.body?.konuId ? Number(req.body.konuId) : null;
  if (!baslik) return res.status(400).json({ hata: "Görev boş olamaz" });

  if (konuId) {
    const { rowCount } = await sorgu("SELECT 1 FROM konular WHERE id = $1 AND kullanici_id = $2", [
      konuId,
      req.kullaniciId,
    ]);
    if (!rowCount) return res.status(404).json({ hata: "Konu bulunamadı" });
  }

  const { rows } = await sorgu(
    "INSERT INTO gorevler (kullanici_id, baslik, tarih, konu_id) VALUES ($1, $2, $3, $4) RETURNING id",
    [req.kullaniciId, baslik, bugunTarih(), konuId]
  );

  await hareketKaydet(req.kullaniciId, "gorev", `"${baslik}" görevini ekledi`);
  res.status(201).json({ id: rows[0].id });
});

router.patch("/:id", async (req, res) => {
  const tamamlandi = req.body?.tamamlandi === true;
  const { rows, rowCount } = await sorgu(
    "UPDATE gorevler SET tamamlandi = $1 WHERE id = $2 AND kullanici_id = $3 RETURNING baslik",
    [tamamlandi, req.params.id, req.kullaniciId]
  );
  if (!rowCount) return res.status(404).json({ hata: "Görev bulunamadı" });

  if (tamamlandi) {
    await hareketKaydet(req.kullaniciId, "gorev", `"${rows[0].baslik}" görevini tamamladı`);
  }
  res.json({ ok: true });
});

router.delete("/:id", async (req, res) => {
  const { rowCount } = await sorgu("DELETE FROM gorevler WHERE id = $1 AND kullanici_id = $2", [
    req.params.id,
    req.kullaniciId,
  ]);
  if (!rowCount) return res.status(404).json({ hata: "Görev bulunamadı" });
  res.status(204).end();
});

export default router;