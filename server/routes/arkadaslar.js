import { Router } from "express";
import { sorgu } from "../db.js";

const router = Router();

// Ben ve arkadaş listesi
router.get("/", async (req, res) => {
  const { rows: benRows } = await sorgu("SELECT id, ad, etiket FROM kullanicilar WHERE id = $1", [
    req.kullaniciId,
  ]);
  const { rows } = await sorgu(
    `SELECT k.id, k.ad, k.etiket
     FROM arkadaslar a
     JOIN kullanicilar k ON k.id = a.arkadas_id
     WHERE a.kullanici_id = $1
     ORDER BY k.ad`,
    [req.kullaniciId]
  );
  res.json({ ben: benRows[0], arkadaslar: rows });
});

// "Ad#1234" formatında arar. Bulursa iki taraflı arkadaş olur.
router.post("/ekle", async (req, res) => {
  const girdi = String(req.body?.id ?? "").trim();
  const [ad, etiket] = girdi.split("#").map((s) => s.trim());
  if (!ad || !etiket) return res.status(400).json({ hata: "ID formatı: Ad#1234" });

  const { rows } = await sorgu(
    "SELECT id, ad FROM kullanicilar WHERE LOWER(ad) = LOWER($1) AND etiket = $2",
    [ad, etiket]
  );
  const hedef = rows[0];
  if (!hedef) return res.status(404).json({ hata: "Bu ID bulunamadı" });
  if (hedef.id === req.kullaniciId) return res.status(400).json({ hata: "Kendini ekleyemezsin" });

  await sorgu(
    `INSERT INTO arkadaslar (kullanici_id, arkadas_id, olusturma)
     VALUES ($1, $2, $3), ($2, $1, $3)
     ON CONFLICT DO NOTHING`,
    [req.kullaniciId, hedef.id, new Date().toISOString()]
  );
  res.status(201).json({ ok: true, ad: hedef.ad });
});

router.delete("/:id", async (req, res) => {
  await sorgu(
    `DELETE FROM arkadaslar
     WHERE (kullanici_id = $1 AND arkadas_id = $2) OR (kullanici_id = $2 AND arkadas_id = $1)`,
    [req.kullaniciId, req.params.id]
  );
  res.status(204).end();
});

export default router;