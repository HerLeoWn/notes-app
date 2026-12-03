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

export default router;