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

router.delete("/:id", async (req, res) => {
  const { rowCount } = await sorgu("DELETE FROM hareketler WHERE id = $1 AND kullanici_id = $2", [
    req.params.id,
    req.kullaniciId,
  ]);
  if (!rowCount) return res.status(404).json({ hata: "Hareket bulunamadı" });
  res.status(204).end();
});

router.delete("/", async (_req, res) => {
  await sorgu("DELETE FROM hareketler");
  res.status(204).end();
});

export default router;