import { Router } from "express";
import { sorgu } from "../db.js";
import { hareketKaydet } from "../lib/hareket.js";
import { pushGonder } from "../lib/push.js";

const router = Router();
const OTOMATIK_KAPANMA_SAAT = 3;

// Süresi dolmuş açık odaları kapatır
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

// Kullanıcının şu an katıldığı ve bitirmediği oda (ortak ya da kişisel)
async function benimAktifOdam(kullaniciId) {
  const { rows } = await sorgu(
    `SELECT o.id, o.kisisel, o.baslangic
     FROM calisma_odalari o
     JOIN calisma_katilimcilar kt ON kt.oda_id = o.id
     WHERE o.durum = 'aktif' AND kt.kullanici_id = $1 AND kt.bitirdi IS NULL
     LIMIT 1`,
    [kullaniciId]
  );
  return rows[0] ?? null;
}

async function arkadasMi(a, b) {
  const { rowCount } = await sorgu(
    "SELECT 1 FROM arkadaslar WHERE kullanici_id = $1 AND arkadas_id = $2",
    [a, b]
  );
  return rowCount > 0;
}

async function adBul(id) {
  const { rows } = await sorgu("SELECT ad FROM kullanicilar WHERE id = $1", [id]);
  return rows[0]?.ad ?? "Birisi";
}

// Odadaki diğer katılımcılar (bildirim için)
async function katilimciIdleri(odaId, haricId) {
  const { rows } = await sorgu(
    "SELECT kullanici_id FROM calisma_katilimcilar WHERE oda_id = $1 AND kullanici_id <> $2",
    [odaId, haricId]
  );
  return rows.map((r) => r.kullanici_id);
}

// Kimse kalmadıysa odayı kapatır
async function odayiKapatGerekirse(odaId, simdi) {
  const { rows } = await sorgu(
    "SELECT COUNT(*)::int AS n FROM calisma_katilimcilar WHERE oda_id = $1 AND bitirdi IS NULL",
    [odaId]
  );
  if (rows[0].n > 0) return false;
  await sorgu("UPDATE calisma_odalari SET durum = 'bitti', bitis = $2 WHERE id = $1", [odaId, simdi]);
  return true;
}

function gruplaDers(satirlar) {
  const harita = new Map();
  for (const s of satirlar) {
    if (!harita.has(s.ders)) harita.set(s.ders, []);
    harita.get(s.ders).push(s.konu);
  }
  return [...harita.entries()].map(([ders, konular]) => ({ ders, konular }));
}

// Benim durumum, açık ortak oda (yalnızca ben ya da arkadaşım başlattıysa görünür)
router.get("/aktif", async (req, res) => {
  await otomatikKapat();
  const benim = await benimAktifOdam(req.kullaniciId);

  const { rows: odaRows } = await sorgu(
    `SELECT o.id, o.baslangic, o.baslatan_id, k.ad AS baslatan_ad
     FROM calisma_odalari o
     JOIN kullanicilar k ON k.id = o.baslatan_id
     WHERE o.durum = 'aktif' AND o.kisisel = FALSE
       AND (
         o.baslatan_id = $1
         OR EXISTS (SELECT 1 FROM calisma_katilimcilar kt WHERE kt.oda_id = o.id AND kt.kullanici_id = $1)
         OR EXISTS (SELECT 1 FROM arkadaslar a WHERE a.kullanici_id = $1 AND a.arkadas_id = o.baslatan_id)
       )
     ORDER BY o.id DESC
     LIMIT 1`,
    [req.kullaniciId]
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
     WHERE o.durum = 'bitti' AND o.kisisel = FALSE AND kt.panel_gorundu = FALSE
     ORDER BY o.id DESC LIMIT 1`,
    [req.kullaniciId]
  );

  res.json({
    oda,
    katilimcilar,
    benimKatildim: katilimcilar.some((k) => k.kullanici_id === req.kullaniciId),
    kisisel: benim?.kisisel ? { id: benim.id, baslangic: benim.baslangic } : null,
    bekleyenPanel: bekleyen[0]?.id ?? null,
  });
});

// Ortak oda başlatır, arkadaşlara bildirim gider
router.post("/baslat", async (req, res) => {
  await otomatikKapat();
  if (await benimAktifOdam(req.kullaniciId)) {
    return res.status(409).json({ hata: "Zaten açık bir çalışman var" });
  }
  const { rows: acik } = await sorgu(
    "SELECT 1 FROM calisma_odalari WHERE durum = 'aktif' AND kisisel = FALSE LIMIT 1"
  );
  if (acik[0]) return res.status(409).json({ hata: "Zaten açık bir ortak çalışma var" });

  const simdi = new Date().toISOString();
  const { rows } = await sorgu(
    "INSERT INTO calisma_odalari (baslatan_id, baslangic, kisisel) VALUES ($1, $2, FALSE) RETURNING id",
    [req.kullaniciId, simdi]
  );
  await sorgu(
    "INSERT INTO calisma_katilimcilar (oda_id, kullanici_id, katildi) VALUES ($1, $2, $3)",
    [rows[0].id, req.kullaniciId, simdi]
  );

  const ad = await adBul(req.kullaniciId);
  const { rows: arkadaslar } = await sorgu(
    "SELECT arkadas_id FROM arkadaslar WHERE kullanici_id = $1",
    [req.kullaniciId]
  );
  await pushGonder(arkadaslar.map((r) => r.arkadas_id), "Birlikte çalışma", `${ad} ders çalışmaya başladı`);
  await hareketKaydet(req.kullaniciId, "calisma", "birlikte çalışmayı başlattı");

  res.status(201).json({ id: rows[0].id });
});

// Arkadaşın başlattığı ortak odaya katılır
router.post("/katil", async (req, res) => {
  await otomatikKapat();
  const { rows } = await sorgu(
    "SELECT id, baslatan_id FROM calisma_odalari WHERE durum = 'aktif' AND kisisel = FALSE ORDER BY id DESC LIMIT 1"
  );
  const oda = rows[0];
  if (!oda) return res.status(404).json({ hata: "Açık bir ortak çalışma yok" });

  const erisim =
    oda.baslatan_id === req.kullaniciId || (await arkadasMi(oda.baslatan_id, req.kullaniciId));
  if (!erisim) return res.status(404).json({ hata: "Açık bir ortak çalışma yok" });

  const benim = await benimAktifOdam(req.kullaniciId);
  if (benim && benim.id !== oda.id) {
    return res.status(409).json({ hata: "Önce mevcut çalışmanı bitir" });
  }

  await sorgu(
    `INSERT INTO calisma_katilimcilar (oda_id, kullanici_id, katildi) VALUES ($1, $2, $3)
     ON CONFLICT (oda_id, kullanici_id) DO UPDATE SET bitirdi = NULL`,
    [oda.id, req.kullaniciId, new Date().toISOString()]
  );

  const ad = await adBul(req.kullaniciId);
  await pushGonder(await katilimciIdleri(oda.id, req.kullaniciId), "Birlikte çalışma", `${ad} katıldı`);
  await hareketKaydet(req.kullaniciId, "calisma", "birlikte çalışmaya katıldı");

  res.json({ ok: true });
});

// Kişisel çalışma: yalnızca sana görünür, bildirim gitmez
router.post("/kisisel/baslat", async (req, res) => {
  await otomatikKapat();
  if (await benimAktifOdam(req.kullaniciId)) {
    return res.status(409).json({ hata: "Zaten açık bir çalışman var" });
  }
  const simdi = new Date().toISOString();
  const { rows } = await sorgu(
    "INSERT INTO calisma_odalari (baslatan_id, baslangic, kisisel) VALUES ($1, $2, TRUE) RETURNING id",
    [req.kullaniciId, simdi]
  );
  await sorgu(
    "INSERT INTO calisma_katilimcilar (oda_id, kullanici_id, katildi) VALUES ($1, $2, $3)",
    [rows[0].id, req.kullaniciId, simdi]
  );
  res.status(201).json({ id: rows[0].id });
});

// Kendi çalışmanı bitirir. Ortak odada son kişi bitirirse oda kapanır.
router.post("/bitir", async (req, res) => {
  const benim = await benimAktifOdam(req.kullaniciId);
  if (!benim) return res.status(404).json({ hata: "Açık bir çalışman yok" });

  const simdi = new Date().toISOString();
  await sorgu(
    "UPDATE calisma_katilimcilar SET bitirdi = $3 WHERE oda_id = $1 AND kullanici_id = $2",
    [benim.id, req.kullaniciId, simdi]
  );
  const odaBitti = await odayiKapatGerekirse(benim.id, simdi);

  if (!benim.kisisel) {
    const ad = await adBul(req.kullaniciId);
    await pushGonder(
      await katilimciIdleri(benim.id, req.kullaniciId),
      "Çalışma",
      `${ad} çalışmasını tamamladı`
    );
  }

  res.json({ odaId: benim.id, odaBitti, kisisel: benim.kisisel });
});

// Benim listemdeki bitmiş ortak oturumlar (gizlediklerim hariç)
router.get("/gecmis", async (req, res) => {
  const { rows: odalar } = await sorgu(
    `SELECT o.id, o.baslangic, o.bitis
     FROM calisma_odalari o
     JOIN calisma_katilimcilar kt ON kt.oda_id = o.id AND kt.kullanici_id = $1
     WHERE o.durum = 'bitti' AND o.kisisel = FALSE AND kt.gizli = FALSE
     ORDER BY o.id DESC
     LIMIT 30`,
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

// Tek bir oturumu yalnızca benim listemden gizler. Arkadaşımın listesi etkilenmez.
router.delete("/gecmis/:odaId", async (req, res) => {
  await sorgu(
    "UPDATE calisma_katilimcilar SET gizli = TRUE WHERE oda_id = $1 AND kullanici_id = $2",
    [req.params.odaId, req.kullaniciId]
  );
  res.status(204).end();
});

// Tüm ortak geçmişi yalnızca benim listemden gizler
router.delete("/gecmis", async (req, res) => {
  await sorgu("UPDATE calisma_katilimcilar SET gizli = TRUE WHERE kullanici_id = $1", [req.kullaniciId]);
  res.status(204).end();
});

// Benim kişisel çalışmalarım, gün gün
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

// Bitmiş ortak odanın özeti. Panel yalnızca herkes bitirince dolar.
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

export default router;