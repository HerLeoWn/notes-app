import { Router } from "express";
import { db } from "../db.js";

const router = Router();

router.get("/", (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  const liste = db
    .prepare(
      `SELECT h.id, h.tip, h.metin, h.zaman, k.ad AS kullanici
       FROM hareketler h
       JOIN kullanicilar k ON k.id = h.kullanici_id
       ORDER BY h.zaman DESC
       LIMIT ?`
    )
    .all(limit);
  res.json(liste);
});

export default router;