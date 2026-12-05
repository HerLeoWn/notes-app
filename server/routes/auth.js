import { Router } from "express";
import { randomBytes } from "node:crypto";
import { sorgu } from "../db.js";
import { sifreHashle, sifreDogrula } from "../lib/sifre.js";

const router = Router();

// Riot ID gibi: Ad#1234. Aynı ad iki kez alınamadığı için ad + etiket yeterli.
const etiketUret = () => String(1000 + Math.floor(Math.random() * 9000));

async function oturumAc(kullaniciId) {
  const token = randomBytes(32).toString("hex");
  await sorgu("INSERT INTO oturumlar (token, kullanici_id, olusturma) VALUES ($1, $2, $3)", [
    token,
    kullaniciId,
    new Date().toISOString(),
  ]);
  return token;
}

function girdiyiKontrolEt(req, asgariSifre = 6) {
  const ad = String(req.body?.ad ?? "").trim();
  const sifre = String(req.body?.sifre ?? "");
  if (ad.length < 2 || ad.length > 30) return { hata: "Ad 2 ile 30 karakter arasında olmalı" };
  if (sifre.length < asgariSifre) return { hata: `Şifre en az ${asgariSifre} karakter olmalı` };
  return { ad, sifre };
}

router.post("/kayit", async (req, res) => {
  const girdi = girdiyiKontrolEt(req, 8);
  if (girdi.hata) return res.status(400).json({ hata: girdi.hata });

  const mevcut = await sorgu("SELECT id FROM kullanicilar WHERE LOWER(ad) = LOWER($1)", [girdi.ad]);
  if (mevcut.rowCount > 0) {
    return res.status(409).json({ hata: "Bu isim zaten kayıtlı, giriş yapmayı dene" });
  }

  const hash = await sifreHashle(girdi.sifre);
  const { rows } = await sorgu(
    "INSERT INTO kullanicilar (ad, sifre_hash, olusturma, etiket) VALUES ($1, $2, $3, $4) RETURNING id, ad, etiket",
    [girdi.ad, hash, new Date().toISOString(), etiketUret()]
  );

  const kullanici = rows[0];
  res.status(201).json({
    token: await oturumAc(kullanici.id),
    kullanici: { ...kullanici, gecici: false },
  });
});

router.post("/giris", async (req, res) => {
  const girdi = girdiyiKontrolEt(req);
  if (girdi.hata) return res.status(400).json({ hata: girdi.hata });

  const { rows } = await sorgu(
    "SELECT id, ad, etiket, sifre_hash, gecici FROM kullanicilar WHERE LOWER(ad) = LOWER($1)",
    [girdi.ad]
  );
  const kayit = rows[0];
  const gecerli = kayit && (await sifreDogrula(girdi.sifre, kayit.sifre_hash));
  if (!gecerli) return res.status(401).json({ hata: "İsim ya da şifre hatalı" });

  res.json({
    token: await oturumAc(kayit.id),
    kullanici: { id: kayit.id, ad: kayit.ad, etiket: kayit.etiket, gecici: kayit.gecici ?? false },
  });
});

// Şifre unuttum: e-posta altyapısı olmadığı için hesaba tek seferlik geçici şifre üretir.
// Eski oturumlar da kapatılır; ilk girişte kullanıcı yeni şifreyi belirler.
router.post("/sifre-sifirla", async (req, res) => {
  if (req.kullaniciId) return res.status(400).json({ hata: "Zaten oturum açmışsın" });
  const ad = String(req.body?.ad ?? "").trim();
  if (ad.length < 2 || ad.length > 30) return res.status(400).json({ hata: "Ad 2 ile 30 karakter arasında olmalı" });

  const { rows } = await sorgu("SELECT id FROM kullanicilar WHERE LOWER(ad) = LOWER($1)", [ad]);
  if (!rows[0]) return res.status(404).json({ hata: "Bu isimle bir hesap bulunamadı" });

  const set = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const gecici = "NE-" + Array.from(randomBytes(6)).map((b) => set[b % set.length]).join("");
  const hash = await sifreHashle(gecici);
  await sorgu("UPDATE kullanicilar SET sifre_hash = $1, gecici = TRUE WHERE id = $2", [hash, rows[0].id]);
  await sorgu("DELETE FROM oturumlar WHERE kullanici_id = $1", [rows[0].id]);

  res.json({ gecici });
});

// Şifre gücü: en az 8 karakter + 4 kriterden en az ikisi (büyük, küçük, rakam)
function sifreGucUnle(sifre) {
  if (sifre.length < 8) return "Şifre en az 8 karakter olmalı";
  const puan =
    /[A-ZÇĞİÖŞÜ]/.test(sifre) +
    /[a-zçğıöşü]/.test(sifre) +
    /\d/.test(sifre);
  if (puan < 2) {
    return "Şifre en az 8 karakter olmalı ve büyük + küçük harf, rakam kriterlerinden en az ikisini içermeli";
  }
  return null;
}

// Oturum açıkken şifre yenileme: eski şifre doğruysa yeni şifre kurulur,
// geçici durum kalkar ve diğer cihazlardaki oturumlar kapanır
router.post("/sifre-degistir", async (req, res) => {
  if (!req.kullaniciId) return res.status(401).json({ hata: "Oturum yok", oturumSuz: true });
  const eski = String(req.body?.eskisifre ?? "");
  const yeni = String(req.body?.yenisifre ?? "");
  if (!eski || !yeni) return res.status(400).json({ hata: "Eski ve yeni şifre gerekli" });

  const gucHata = sifreGucUnle(yeni);
  if (gucHata) return res.status(400).json({ hata: gucHata });

  const { rows } = await sorgu(
    "SELECT sifre_hash FROM kullanicilar WHERE id = $1",
    [req.kullaniciId]
  );
  const kayit = rows[0];
  if (!kayit || !(await sifreDogrula(eski, kayit.sifre_hash))) {
    return res.status(400).json({ hata: "Eski şifre hatalı" });
  }

  const hash = await sifreHashle(yeni);
  await sorgu(
    "UPDATE kullanicilar SET sifre_hash = $1, gecici = FALSE WHERE id = $2",
    [hash, req.kullaniciId]
  );
  // Eski oturumlar düşsün; bu oturum hariç
  await sorgu(
    "DELETE FROM oturumlar WHERE kullanici_id = $1 AND token <> $2",
    [req.kullaniciId, req.oturumToken]
  );
  res.json({ ok: true });
});

router.post("/cikis", async (req, res) => {
  if (req.oturumToken) {
    await sorgu("DELETE FROM oturumlar WHERE token = $1", [req.oturumToken]);
  }
  res.status(204).end();
});

router.get("/ben", async (req, res) => {
  if (!req.kullaniciId) {
    return res.status(401).json({ hata: "Oturum yok", oturumSuz: true });
  }
  const { rows } = await sorgu("SELECT id, ad, etiket, gecici FROM kullanicilar WHERE id = $1", [
    req.kullaniciId,
  ]);
  if (!rows[0]) return res.status(401).json({ hata: "Oturum geçersiz", oturumSuz: true });
  res.json(rows[0]);
});

// Telefonun bildirim adresi. Uygulama açılınca kaydedilir.
router.post("/push", async (req, res) => {
  if (!req.kullaniciId) {
    return res.status(401).json({ hata: "Oturum yok", oturumSuz: true });
  }
  const token = String(req.body?.token ?? "");
  if (!token) return res.status(400).json({ hata: "Token gerekli" });

  await sorgu("UPDATE kullanicilar SET push_token = $1 WHERE id = $2", [token, req.kullaniciId]);
  res.json({ ok: true });
});

export default router;