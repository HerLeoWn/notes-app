import { Router } from "express";
import { sorgu } from "../db.js";

const router = Router();

async function arkadasMi(a, b) {
  const { rowCount } = await sorgu(
    "SELECT 1 FROM arkadaslar WHERE kullanici_id = $1 AND arkadas_id = $2",
    [a, b]
  );
  return rowCount > 0;
}

// İki taraflı arkadaşlık kaydı oluşturur
async function arkadasOlustur(a, b) {
  await sorgu(
    `INSERT INTO arkadaslar (kullanici_id, arkadas_id, olusturma)
     VALUES ($1, $2, $3), ($2, $1, $3)
     ON CONFLICT DO NOTHING`,
    [a, b, new Date().toISOString()]
  );
}

// Ben, arkadaşlarım, bana gelen istekler ve benim gönderdiklerim
router.get("/", async (req, res) => {
  const { rows: ben } = await sorgu("SELECT id, ad, etiket FROM kullanicilar WHERE id = $1", [
    req.kullaniciId,
  ]);
  const { rows: arkadaslar } = await sorgu(
    `SELECT k.id, k.ad, k.etiket
     FROM arkadaslar a
     JOIN kullanicilar k ON k.id = a.arkadas_id
     WHERE a.kullanici_id = $1
     ORDER BY k.ad`,
    [req.kullaniciId]
  );
  const { rows: gelen } = await sorgu(
    `SELECT i.id, k.id AS kullanici_id, k.ad, k.etiket
     FROM arkadas_istekleri i
     JOIN kullanicilar k ON k.id = i.gonderen_id
     WHERE i.alan_id = $1
     ORDER BY i.id`,
    [req.kullaniciId]
  );
  const { rows: giden } = await sorgu(
    `SELECT i.id, k.id AS kullanici_id, k.ad, k.etiket
     FROM arkadas_istekleri i
     JOIN kullanicilar k ON k.id = i.alan_id
     WHERE i.gonderen_id = $1
     ORDER BY i.id`,
    [req.kullaniciId]
  );
  res.json({ ben: ben[0], arkadaslar, gelen, giden });
});

// "Ad#1234" ile istek gönderir. Karşı taraf zaten istek göndermişse otomatik arkadaş olunur.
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
  if (await arkadasMi(req.kullaniciId, hedef.id)) {
    return res.status(409).json({ hata: "Zaten arkadaşsınız" });
  }

  const ters = await sorgu(
    "SELECT id FROM arkadas_istekleri WHERE gonderen_id = $1 AND alan_id = $2",
    [hedef.id, req.kullaniciId]
  );
  if (ters.rowCount > 0) {
    await arkadasOlustur(req.kullaniciId, hedef.id);
    await sorgu(
      `DELETE FROM arkadas_istekleri
       WHERE (gonderen_id = $1 AND alan_id = $2) OR (gonderen_id = $2 AND alan_id = $1)`,
      [req.kullaniciId, hedef.id]
    );
    return res.status(201).json({ durum: "arkadas", ad: hedef.ad });
  }

  await sorgu(
    `INSERT INTO arkadas_istekleri (gonderen_id, alan_id, olusturma) VALUES ($1, $2, $3)
     ON CONFLICT (gonderen_id, alan_id) DO NOTHING`,
    [req.kullaniciId, hedef.id, new Date().toISOString()]
  );
  res.status(201).json({ durum: "istek", ad: hedef.ad });
});

// Gelen isteği kabul eder
router.post("/kabul/:id", async (req, res) => {
  const { rows } = await sorgu(
    "SELECT gonderen_id FROM arkadas_istekleri WHERE id = $1 AND alan_id = $2",
    [req.params.id, req.kullaniciId]
  );
  if (!rows[0]) return res.status(404).json({ hata: "İstek bulunamadı" });

  await arkadasOlustur(rows[0].gonderen_id, req.kullaniciId);
  await sorgu("DELETE FROM arkadas_istekleri WHERE id = $1", [req.params.id]);
  res.json({ ok: true });
});

// Gelen isteği reddeder
router.post("/reddet/:id", async (req, res) => {
  await sorgu("DELETE FROM arkadas_istekleri WHERE id = $1 AND alan_id = $2", [
    req.params.id,
    req.kullaniciId,
  ]);
  res.json({ ok: true });
});

// Benim gönderdiğim bekleyen isteği iptal eder
router.delete("/istek/:id", async (req, res) => {
  await sorgu("DELETE FROM arkadas_istekleri WHERE id = $1 AND gonderen_id = $2", [
    req.params.id,
    req.kullaniciId,
  ]);
  res.status(204).end();
});

// Arkadaşlığı kaldırır (iki taraftan da)
router.delete("/:id", async (req, res) => {
  await sorgu(
    `DELETE FROM arkadaslar
     WHERE (kullanici_id = $1 AND arkadas_id = $2) OR (kullanici_id = $2 AND arkadas_id = $1)`,
    [req.kullaniciId, req.params.id]
  );
  res.status(204).end();
});

export default router;