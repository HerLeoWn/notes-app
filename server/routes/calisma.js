import { Router } from "express";
import { sorgu } from "../db.js";
import { hareketKaydet } from "../lib/hareket.js";

const router = Router();
const OTOMATIK_KAPANMA_SAAT = 3;

// Süresi dolmuş açık odaları kapatır, kalan katılımcıların bitişini de işaretler
async function otomatikKapat() {
  const simdi = new Date().toISOString();
  const siniri = new Date(Date.now() - OTOMATIK_KAPANMA_SAAT * 3600000).toISOString();
  const { rows } = await sorgu(
    "SELECT id FROM calisma_odalari WHERE durum = 'aktif' AND baslangic < $1",
    [siniri]
  );
  for (const { id } of rows) {
    await sorgu("UPDATE calisma_katilimcilar SET bitirdi = COALESCE(bitirdi, $2) WHERE oda_id = $1", [id, simdi]);
    await sorgu("UPDATE calisma_odalari SET durum = 'bitti', bitis = $2 WHERE id = $1", [id, simdi]);
  }
}

function gruplaDers(satirlar) {
  const harita = new Map();
  for (const s of satirlar) {
    if (!harita.has(s.ders)) harita.set(s.ders, []);
    harita.get(s.ders).push(s.konu);
  }
  return [...harita.entries()].map(([ders, konular]) => ({ ders, konular }));
}

// Açık oda, katılımcılar ve bu kullanıcıya bekleyen ortak panel
router.get("/aktif", async (req, res) => {
  await otomatikKapat();

  const { rows: odaRows } = await sorgu(
    `SELECT o.id, o.baslangic, o.baslatan_id, k.ad AS baslatan_ad
     FROM calisma_odalari o
     JOIN kullanicilar k ON k.id = o.baslatan_id
     WHERE o.durum = 'aktif'
     ORDER BY o.id DESC LIMIT 1`
  );
  const oda = odaRows[0] ?? null;

  let katilimcilar = [];
  if (oda) {
    const { rows } = await sorgu(
      `SELECT kt.kullanici_id, k.ad, (kt.bitirdi IS NOT NULL) AS bitirdi
       FROM calisma_katilimcilar kt
       JOIN kullanicilar k ON k.id = kt.kullanici_id
       WHERE kt.oda_id = $1
       ORDER BY kt.id`,
      [oda.id]
    );
    katilimcilar = rows;
  }

  const { rows: bekleyen } = await sorgu(
    `SELECT o.id FROM calisma_odalari o
     JOIN calisma_katilimcilar kt ON kt.oda_id = o.id AND kt.kullanici_id = $1
     WHERE o.durum = 'bitti' AND kt.panel_gorundu = FALSE
     ORDER BY o.id DESC LIMIT 1`,
    [req.kullaniciId]
  );

  res.json({
    oda,
    katilimcilar,
    benimKatildim: katilimcilar.some((k) => k.kullanici_id === req.kullaniciId),
    bekleyenPanel: bekleyen[0]?.id ?? null,
  });
});

router.post("/baslat", async (req, res) => {
  await otomatikKapat();

  const { rows: acik } = await sorgu("SELECT id FROM calisma_odalari WHERE durum = 'aktif' LIMIT 1");
  if (acik[0]) return res.status(409).json({ hata: "Zaten açık bir birlikte çalışma var, katılabilirsin" });

  const simdi = new Date().toISOString();
  const { rows } = await sorgu(
    "INSERT INTO calisma_odalari (baslatan_id, baslangic) VALUES ($1, $2) RETURNING id",
    [req.kullaniciId, simdi]
  );
  await sorgu(
    "INSERT INTO calisma_katilimcilar (oda_id, kullanici_id, katildi) VALUES ($1, $2, $3)",
    [rows[0].id, req.kullaniciId, simdi]
  );

  await hareketKaydet(req.kullaniciId, "calisma", "birlikte çalışmayı başlattı");
  res.status(201).json({ id: rows[0].id });
});

router.post("/katil", async (req, res) => {
  await otomatikKapat();

  const { rows } = await sorgu("SELECT id FROM calisma_odalari WHERE durum = 'aktif' LIMIT 1");
  if (!rows[0]) return res.status(404).json({ hata: "Açık bir birlikte çalışma yok" });

  // Daha önce bitirip geri dönen kişi de aynı satırda yeniden aktif olur
  await sorgu(
    `INSERT INTO calisma_katilimcilar (oda_id, kullanici_id, katildi)
     VALUES ($1, $2, $3)
     ON CONFLICT (oda_id, kullanici_id) DO UPDATE SET bitirdi = NULL`,
    [rows[0].id, req.kullaniciId, new Date().toISOString()]
  );

  await hareketKaydet(req.kullaniciId, "calisma", "birlikte çalışmaya katıldı");
  res.json({ ok: true });
});

// Kişinin kendi çalışmasını bitirir. Herkes bitirince oda kapanır.
router.post("/bitir", async (req, res) => {
  const { rows } = await sorgu("SELECT id FROM calisma_odalari WHERE durum = 'aktif' LIMIT 1");
  if (!rows[0]) return res.status(404).json({ hata: "Açık bir birlikte çalışma yok" });

  const odaId = rows[0].id;
  const simdi = new Date().toISOString();

  await sorgu(
    "UPDATE calisma_katilimcilar SET bitirdi = $3 WHERE oda_id = $1 AND kullanici_id = $2 AND bitirdi IS NULL",
    [odaId, req.kullaniciId, simdi]
  );

  const { rows: kalan } = await sorgu(
    "SELECT COUNT(*)::int AS n FROM calisma_katilimcilar WHERE oda_id = $1 AND bitirdi IS NULL",
    [odaId]
  );

  let odaBitti = false;
  if (kalan[0].n === 0) {
    await sorgu("UPDATE calisma_odalari SET durum = 'bitti', bitis = $2 WHERE id = $1", [odaId, simdi]);
    odaBitti = true;
  }

  res.json({ odaId, odaBitti });
});

// Kişisel özet her zaman açılır. Ortak panel yalnızca oda bittiğinde dolar.
router.get("/ozet/:odaId", async (req, res) => {
  const odaId = Number(req.params.odaId);

  const { rowCount } = await sorgu(
    "SELECT 1 FROM calisma_katilimcilar WHERE oda_id = $1 AND kullanici_id = $2",
    [odaId, req.kullaniciId]
  );
  if (!rowCount) return res.status(404).json({ hata: "Oturum bulunamadı" });

  const { rows: odaRows } = await sorgu("SELECT durum FROM calisma_odalari WHERE id = $1", [odaId]);
  const hazir = odaRows[0]?.durum === "bitti";

  const { rows: benimRows } = await sorgu(
    `SELECT DISTINCT d.ad AS ders,
       CASE WHEN ust.id IS NULL THEN ko.ad ELSE ust.ad || ' › ' || ko.ad END AS konu
     FROM calisma_olaylari o
     JOIN konular ko ON ko.id = o.konu_id
     JOIN dersler d ON d.id = ko.ders_id
     LEFT JOIN konular ust ON ust.id = ko.ust_id
     WHERE o.oda_id = $1 AND o.kullanici_id = $2 AND o.tip = 'konu'
     ORDER BY d.ad, konu`,
    [odaId, req.kullaniciId]
  );

  let panel = null;
  if (hazir) {
    const { rows } = await sorgu(
      `SELECT k.id AS kullanici_id, k.ad, COALESCE(d.ad, 'Dersiz') AS ders,
         COUNT(DISTINCT o.konu_id) FILTER (WHERE o.tip = 'konu')::int AS konu,
         COUNT(o.id) FILTER (WHERE o.tip = 'not')::int AS notsayisi
       FROM calisma_katilimcilar kt
       JOIN kullanicilar k ON k.id = kt.kullanici_id
       LEFT JOIN calisma_olaylari o ON o.oda_id = kt.oda_id AND o.kullanici_id = kt.kullanici_id
       LEFT JOIN dersler d ON d.id = o.ders_id
       WHERE kt.oda_id = $1
       GROUP BY k.id, k.ad, COALESCE(d.ad, 'Dersiz')
       ORDER BY k.ad`,
      [odaId]
    );

    const kisiler = new Map();
    for (const r of rows) {
      if (!kisiler.has(r.kullanici_id)) {
        kisiler.set(r.kullanici_id, {
          kullanici_id: r.kullanici_id,
          ad: r.ad,
          toplamKonu: 0,
          toplamNot: 0,
          dersler: [],
        });
      }
      if (r.konu === 0 && r.notsayisi === 0) continue;
      const kisi = kisiler.get(r.kullanici_id);
      kisi.toplamKonu += r.konu;
      kisi.toplamNot += r.notsayisi;
      kisi.dersler.push({ ders: r.ders, konu: r.konu, not: r.notsayisi });
    }
    panel = [...kisiler.values()];
  }

  res.json({ hazir, benim: gruplaDers(benimRows), panel });
});

router.post("/panel-gordu/:odaId", async (req, res) => {
  await sorgu(
    "UPDATE calisma_katilimcilar SET panel_gorundu = TRUE WHERE oda_id = $1 AND kullanici_id = $2",
    [req.params.odaId, req.kullaniciId]
  );
  res.json({ ok: true });
});

// Bitmiş odalar: yalnızca kullanıcının katıldığı oturumlar, her katılımcının özetiyle
router.get("/gecmis", async (req, res) => {
  const { rows: odalar } = await sorgu(
    `SELECT o.id, o.baslangic, o.bitis FROM calisma_odalari o
     JOIN calisma_katilimcilar kt ON kt.oda_id = o.id AND kt.kullanici_id = $1
     WHERE o.durum = 'bitti'
     ORDER BY o.id DESC LIMIT 30`,
    [req.kullaniciId]
  );

  const sonuc = [];
  for (const oda of odalar) {
    const { rows } = await sorgu(
      `SELECT k.id AS kullanici_id, k.ad,
         COUNT(DISTINCT o.konu_id) FILTER (WHERE o.tip = 'konu')::int AS konu,
         COUNT(o.id) FILTER (WHERE o.tip = 'not')::int AS notsayisi
       FROM calisma_katilimcilar kt
       JOIN kullanicilar k ON k.id = kt.kullanici_id
       LEFT JOIN calisma_olaylari o ON o.oda_id = kt.oda_id AND o.kullanici_id = kt.kullanici_id
       WHERE kt.oda_id = $1
       GROUP BY k.id, k.ad
       ORDER BY k.ad`,
      [oda.id]
    );
    sonuc.push({ id: oda.id, baslangic: oda.baslangic, bitis: oda.bitis, kisiler: rows });
  }
  res.json(sonuc);
});

// Yalnızca kendi kişisel olayların. Başka kimse bu veriyi görmez.
router.get("/kisisel", async (req, res) => {
  const { rows } = await sorgu(
    `SELECT o.id, o.tip, o.zaman, d.ad AS ders, ko.ad AS konu, n.baslik AS not_baslik
     FROM calisma_olaylari o
     LEFT JOIN dersler d ON d.id = o.ders_id
     LEFT JOIN konular ko ON ko.id = o.konu_id
     LEFT JOIN notlar n ON n.id = o.not_id
     WHERE o.kullanici_id = $1
     ORDER BY o.zaman DESC
     LIMIT 100`,
    [req.kullaniciId]
  );
  res.json(rows);
});


export default router;