import { Router } from "express";
import { sorgu } from "../db.js";

const router = Router();

router.get("/", async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  const { rows } = await sorgu(
    `SELECT h.id, h.tip, h.metin, h.zaman, k.ad AS kullanici
     FROM hareketler h
     JOIN kullanicilar k ON k.id = h.kullanici_id
     ORDER BY h.zaman DESC
     LIMIT $1`,
    [limit]
  );
  res.json(rows);
});

// Tek bir hareketi siler
router.delete("/:id", async (req, res) => {
  await sorgu("DELETE FROM hareketler WHERE id = $1", [req.params.id]);
  res.status(204).end();
});

// Tüm hareketleri siler. İki kişilik uygulamada akış ortaktır, bu yüzden herkes için temizler.
router.delete("/", async (_req, res) => {
  await sorgu("DELETE FROM hareketler");
  res.status(204).end();
});

export default router;