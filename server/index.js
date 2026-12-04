import express from "express";
import cors from "cors";
import "dotenv/config";
import { sorgu, semayiKur } from "./db.js";
import authRouter from "./routes/auth.js";
import motivasyonRouter from "./routes/motivasyon.js";
import notlarRouter from "./routes/notlar.js";
import hareketlerRouter from "./routes/hareketler.js";
import gorevlerRouter from "./routes/gorevler.js";
import dersRouter from "./routes/dersler.js";
import tekrarlarRouter from "./routes/tekrarlar.js";
import calismaRouter from "./routes/calisma.js";
import arkadaslarRouter from "./routes/arkadaslar.js";

const app = express();
const port = Number(process.env.PORT) || 3001;

const izinliKaynaklar = process.env.CORS_ORIGIN?.split(",").map((s) => s.trim());
app.use(cors({ origin: izinliKaynaklar ?? true }));
app.use(express.json());

// Her istekte Authorization: Bearer <token> okunur, oturum varsa kullanıcı bulunur
app.use(async (req, _res, next) => {
  const baslik = req.get("authorization") ?? "";
  req.oturumToken = baslik.startsWith("Bearer ") ? baslik.slice(7) : null;
  req.kullaniciId = null;

  if (req.oturumToken) {
    const { rows } = await sorgu("SELECT kullanici_id FROM oturumlar WHERE token = $1", [
      req.oturumToken,
    ]);
    if (rows[0]) req.kullaniciId = rows[0].kullanici_id;
  }
  next();
});

// Giriş gerektirmeyen uçlar. Bunların dışındaki her /api isteği oturum ister.
const acikYollar = ["/api/saglik", "/api/auth", "/api/motivasyon"];
app.use("/api", (req, res, next) => {
  if (acikYollar.some((y) => req.originalUrl.startsWith(y))) return next();
  if (!req.kullaniciId) {
    return res.status(401).json({ hata: "Giriş yapman gerekiyor", oturumSuz: true });
  }
  next();
});

app.get("/api/saglik", (_req, res) => res.json({ tamam: true, surum: "postgres-1" }));
app.use("/api/auth", authRouter);
app.use("/api/motivasyon", motivasyonRouter);
app.use("/api/notlar", notlarRouter);
app.use("/api/hareketler", hareketlerRouter);
app.use("/api/gorevler", gorevlerRouter);
app.use("/api/dersler", dersRouter);
app.use("/api/tekrarlar", tekrarlarRouter);
app.use("/api/calisma", calismaRouter);
app.use("/api/arkadaslar", arkadaslarRouter);

app.use((err, _req, res, _next) => {
  console.error("Sunucu hatası:", err);
  res.status(500).json({ hata: err.message });
});

// Tablolar hazır olmadan sunucu açılmaz
await semayiKur();

app.listen(port, "0.0.0.0", () => {
  console.log(`API çalışıyor: http://localhost:${port}`);
});