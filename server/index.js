import express from "express";
import cors from "cors";
import "dotenv/config";
import "./db.js";
import motivasyonRouter from "./routes/motivasyon.js";
import notlarRouter from "./routes/notlar.js";
import kullanicilarRouter from "./routes/kullanicilar.js";
import hareketlerRouter from "./routes/hareketler.js";
import gorevlerRouter from "./routes/gorevler.js";

const app = express();
const port = Number(process.env.PORT) || 3001;

// CORS_ORIGIN boşsa herkese açık, doluysa sadece listelenen adresler
const izinliKaynaklar = process.env.CORS_ORIGIN?.split(",").map((s) => s.trim());
app.use(cors({ origin: izinliKaynaklar ?? true }));
app.use(express.json());

// İstemcinin kimliği her istekte x-kullanici-id başlığıyla gelir
// Kimlik var ama kullanıcı yoksa (veritabanı sıfırlandıysa) oturumu geçersiz say
app.use((req, res, next) => {
  if (!req.kullaniciId) return next();
  if (req.originalUrl.startsWith("/api/kullanicilar")) return next();

  const var_mi = db.prepare("SELECT id FROM kullanicilar WHERE id = ?").get(req.kullaniciId);
  if (!var_mi) {
    return res.status(401).json({
      hata: "Oturum geçersiz, lütfen yeniden giriş yap",
      oturumSuz: true,
    });
  }
  next();
});
app.get("/api/saglik", (_req, res) => res.json({ tamam: true, surum: "kullanici-1" }));
app.use("/api/motivasyon", motivasyonRouter);
app.use("/api/notlar", notlarRouter);
app.use("/api/kullanicilar", kullanicilarRouter);
app.use("/api/hareketler", hareketlerRouter);
app.use("/api/gorevler", gorevlerRouter);

// Tüm route hatalarını terminale yazar ve istemciye mesajını döner
app.use((err, _req, res, _next) => {
  console.error("Sunucu hatası:", err);
  res.status(500).json({ hata: err.message });
});
app.listen(port, "0.0.0.0", () => {
  console.log(`API çalışıyor: http://localhost:${port}`);
});