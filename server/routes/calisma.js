import { Router } from "express";
import { sorgu } from "../db.js";
import { hareketKaydet } from "../lib/hareket.js";

const router = Router();

// Devam eden oturumlar. Yalnızca kim, hangi ders ve kalan süre döner, not içeriği yoktur.
router.get("/", async (_req, res) => {
  const { rows } = await sorgu(
    `SELECT c.id, c.kullanici_id, c.bitis, k.ad AS kullanici, d.ad AS ders, ko.ad AS konu
     FROM calisma_oturumlari c
     JOIN kullanicilar k ON k.id = c.kullanici_id
     LEFT JOIN konular ko ON ko.id = c.konu_id
     LEFT JOIN dersler d ON d.id = ko.ders_id
     WHERE c.aktif = TRUE AND c.bitis > $1
     ORDER BY c.baslangic DESC`,
    [new Date().toISOString()]
  );
  res.json(rows);
});

// Yeni oturum başlatır. Aynı anda kullanıcının yalnızca bir oturumu olur.
router.post("/", async (req, res) => {
  const dakika = Math.min(Math.max(Number(req.body?.dakika) || 25, 5), 180);
  const konuId = req.body?.konuId ? Number(req.body.konuId) : null;

  if (konuId) {
    const { rowCount } = await sorgu("SELECT 1 FROM konular WHERE id = $1 AND kullanici_id = $2", [
      konuId,
      req.kullaniciId,
    ]);
    if (!rowCount) return res.status(404).json({ hata: "Konu bulunamadı" });
  }

  await sorgu("UPDATE calisma_oturumlari SET aktif = FALSE WHERE kullanici_id = $1", [req.kullaniciId]);

  const simdi = new Date();
  const bitis = new Date(simdi.getTime() + dakika * 60000);
  const { rows } = await sorgu(
    `INSERT INTO calisma_oturumlari (kullanici_id, konu_id, baslangic, bitis)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [req.kullaniciId, konuId, simdi.toISOString(), bitis.toISOString()]
  );

  await hareketKaydet(req.kullaniciId, "calisma", "birlikte çalışmaya başladı");
  res.status(201).json({ id: rows[0].id });
});

router.post("/bitir", async (req, res) => {
  await sorgu("UPDATE calisma_oturumlari SET aktif = FALSE WHERE kullanici_id = $1", [req.kullaniciId]);
  res.json({ ok: true });
});

// Başka birinin oturumuna katılma: yalnızca bir hareket kaydı düşer
router.post("/:id/katil", async (req, res) => {
  const { rows } = await sorgu(
    "SELECT kullanici_id FROM calisma_oturumlari WHERE id = $1 AND aktif = TRUE",
    [req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ hata: "Oturum bulunamadı" });
  if (rows[0].kullanici_id === req.kullaniciId) {
    return res.status(400).json({ hata: "Kendi oturumuna katılamazsın" });
  }

  await hareketKaydet(req.kullaniciId, "calisma", "birlikte çalışmaya katıldı");
  res.json({ ok: true });
});

export default router;