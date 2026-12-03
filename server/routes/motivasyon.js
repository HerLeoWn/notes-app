import { Router } from "express";
import { db } from "../db.js";

const router = Router();

// Her gün farklı bir söz döner, gün sayısına göre sırayla
router.get("/bugun", (_req, res) => {
  const hepsi = db.prepare("SELECT id, metin FROM motivasyonlar ORDER BY id").all();
  const bugun = new Date();
  const gun = Math.floor(Date.UTC(bugun.getFullYear(), bugun.getMonth(), bugun.getDate()) / 86400000);
  res.json(hepsi[gun % hepsi.length]);
});

export default router;