import { Router } from "express";
import { sorgu } from "../db.js";
import { hareketKaydet } from "../lib/hareket.js";
import { olayKaydet } from "../lib/calisma.js";

const router = Router();

// Notlar kişiye özeldir. Başka kullanıcının notu bulunamaz gibi davranır.
async function notBul(id, kullaniciId) {
  const { rows } = await sorgu(
    `SELECT n.id, n.baslik, n.tuval, n.olusturma, n.guncelleme, k.ad AS sahibi
     FROM notlar n
     JOIN kullanicilar k ON k.id = n.kullanici_id
     WHERE n.id = $1 AND n.kullanici_id = $2`,
    [id, kullaniciId]
  );
  return rows[0] ?? null;
}

async function konuSahibiMi(konuId, kullaniciId) {
  if (!konuId) return true;
  const { rowCount } = await sorgu("SELECT 1 FROM konular WHERE id = $1 AND kullanici_id = $2", [
    konuId,
    kullaniciId,
  ]);
  return rowCount > 0;
}

// Yalnızca kendi notların listelenir
router.get("/", async (req, res) => {
  const { rows } = await sorgu(
    `SELECT n.id, n.baslik, n.olusturma, n.guncelleme, k.ad AS sahibi
     FROM notlar n
     JOIN kullanicilar k ON k.id = n.kullanici_id
     WHERE n.kullanici_id = $1
     ORDER BY n.guncelleme DESC`,
    [req.kullaniciId]
  );
  res.json(rows);
});

router.get("/:id", async (req, res) => {
  const not = await notBul(req.params.id, req.kullaniciId);
  if (!not) return res.status(404).json({ hata: "Not bulunamadı" });

  const tuval = JSON.parse(not.tuval);
  const { tuval: _ham, ...alanlar } = not;
  res.json({
    ...alanlar,
    icerik: tuval.icerik ?? "",
    tuval: { kutular: tuval.kutular ?? [], oklar: tuval.oklar ?? [] },
  });
});

router.post("/", async (req, res) => {
  const baslik = String(req.body?.baslik ?? "").trim();
  const icerik = String(req.body?.icerik ?? "").trim();
  const konuId = req.body?.konuId ? Number(req.body.konuId) : null;
  if (!baslik) return res.status(400).json({ hata: "Başlık gerekli" });
  if (!(await konuSahibiMi(konuId, req.kullaniciId))) {
    return res.status(404).json({ hata: "Konu bulunamadı" });
  }

  const simdi = new Date().toISOString();
  const { rows } = await sorgu(
    `INSERT INTO notlar (kullanici_id, baslik, tuval, olusturma, guncelleme, konu_id)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [req.kullaniciId, baslik, JSON.stringify({ icerik, kutular: [], oklar: [] }), simdi, simdi, konuId]
  );

  let dersId = null;
  if (konuId) {
    const { rows: k } = await sorgu("SELECT ders_id FROM konular WHERE id = $1", [konuId]);
    dersId = k[0]?.ders_id ?? null;
  }
  await olayKaydet(req.kullaniciId, "not", { dersId, konuId, notId: rows[0].id });

  await hareketKaydet(req.kullaniciId, "not", "yeni bir not ekledi");
  res.status(201).json({ id: rows[0].id, baslik });
});

router.put("/:id/tuval", async (req, res) => {
  const not = await notBul(req.params.id, req.kullaniciId);
  if (!not) return res.status(404).json({ hata: "Not bulunamadı" });

  const kutular = (Array.isArray(req.body?.kutular) ? req.body.kutular : []).slice(0, 300).map((k) => ({
    id: String(k.id).slice(0, 24),
    x: Number(k.x) || 0,
    y: Number(k.y) || 0,
    metin: String(k.metin ?? "").slice(0, 300),
  }));

  const kutuIdleri = new Set(kutular.map((k) => k.id));
  const oklar = (Array.isArray(req.body?.oklar) ? req.body.oklar : [])
    .slice(0, 600)
    .filter((o) => kutuIdleri.has(String(o.from)) && kutuIdleri.has(String(o.to)))
    .map((o) => ({
      id: String(o.id).slice(0, 24),
      from: String(o.from),
      to: String(o.to),
      soru: String(o.soru ?? "").slice(0, 200),
    }));

  const mevcut = JSON.parse(not.tuval);
  await sorgu("UPDATE notlar SET tuval = $1, guncelleme = $2 WHERE id = $3 AND kullanici_id = $4", [
    JSON.stringify({ ...mevcut, kutular, oklar }),
    new Date().toISOString(),
    req.params.id,
    req.kullaniciId,
  ]);
  res.json({ ok: true });
});

router.put("/:id", async (req, res) => {
  const not = await notBul(req.params.id, req.kullaniciId);
  if (!not) return res.status(404).json({ hata: "Not bulunamadı" });

  const baslik = String(req.body?.baslik ?? "").trim();
  const icerik = String(req.body?.icerik ?? "");
  if (!baslik) return res.status(400).json({ hata: "Başlık boş olamaz" });

  const tuval = { ...JSON.parse(not.tuval), icerik };
  await sorgu(
    "UPDATE notlar SET baslik = $1, tuval = $2, guncelleme = $3 WHERE id = $4 AND kullanici_id = $5",
    [baslik, JSON.stringify(tuval), new Date().toISOString(), req.params.id, req.kullaniciId]
  );
  res.json({ ok: true });
});

router.delete("/:id", async (req, res) => {
  const { rowCount } = await sorgu("DELETE FROM notlar WHERE id = $1 AND kullanici_id = $2", [
    req.params.id,
    req.kullaniciId,
  ]);
  if (!rowCount) return res.status(404).json({ hata: "Not bulunamadı" });
  res.status(204).end();
});

export default router;