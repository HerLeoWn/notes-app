import { Router } from "express";
import { sorgu } from "../db.js";

const router = Router();

// Her gün farklı bir söz döner
router.get("/bugun", async (_req, res) => {
  const { rows } = await sorgu("SELECT id, metin FROM motivasyonlar ORDER BY id");
  const bugun = new Date();
  const gun = Math.floor(Date.UTC(bugun.getFullYear(), bugun.getMonth(), bugun.getDate()) / 86400000);
  res.json(rows[gun % rows.length]);
});

export default router;