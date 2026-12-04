import { Router } from "express";
import { sorgu } from "../db.js";
import { bugunTarih } from "../lib/tarih.js";

const router = Router();

// Bugün ve geçmişte kalmış, henüz tamamlanmamış tekrarlar
router.get("/", async (req, res) => {
  const tarih = String(req.query.tarih ?? bugunTarih());
  const { rows } = await sorgu(
    `SELECT t.id, t.hedef_tarih, k.ad AS konu, d.ad AS ders
     FROM tekrarlar t
     JOIN konular k ON k.id = t.konu_id
     JOIN dersler d ON d.id = k.ders_id
     WHERE t.kullanici_id = $1 AND t.tamamlandi = FALSE AND t.hedef_tarih <= $2
     ORDER BY t.hedef_tarih, t.id`,
    [req.kullaniciId, tarih]
  );
  res.json(rows);
});

router.patch("/:id", async (req, res) => {
  const tamamlandi = req.body?.tamamlandi === true;
  await sorgu("UPDATE tekrarlar SET tamamlandi = $1 WHERE id = $2 AND kullanici_id = $3", [
    tamamlandi,
    req.params.id,
    req.kullaniciId,
  ]);
  res.json({ ok: true });
});

export default router;