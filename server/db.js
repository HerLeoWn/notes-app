import Database from "better-sqlite3";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mkdirSync } from "node:fs";

const klasor = process.env.DB_KLASORU ?? path.join(path.dirname(fileURLToPath(import.meta.url)), "data");
mkdirSync(klasor, { recursive: true });

export const db = new Database(path.join(klasor, "notlar.db"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Şema sürümü. Yapı değişince bu sayıyı artır, eski uygulama verisi bir kez yeniden kurulur.
const SEMA_SURUMU = 2;

if (db.pragma("user_version", { simple: true }) < SEMA_SURUMU) {
  db.exec(`
    DROP TABLE IF EXISTS hareketler;
    DROP TABLE IF EXISTS gorevler;
    DROP TABLE IF EXISTS notlar;
    DROP TABLE IF EXISTS kullanicilar;
    DROP TABLE IF EXISTS konular;
    DROP TABLE IF EXISTS dersler;
    DROP TABLE IF EXISTS sinavlar;
  `);
  db.pragma(`user_version = ${SEMA_SURUMU}`);
}

db.exec(`
  CREATE TABLE IF NOT EXISTS kullanicilar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ad TEXT NOT NULL UNIQUE COLLATE NOCASE,
    olusturma TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS hareketler (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
    tip TEXT NOT NULL,
    metin TEXT NOT NULL,
    zaman TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS gorevler (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kullanici_id INTEGER REFERENCES kullanicilar(id) ON DELETE SET NULL,
    baslik TEXT NOT NULL,
    tarih TEXT NOT NULL,
    tamamlandi INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS notlar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kullanici_id INTEGER REFERENCES kullanicilar(id) ON DELETE SET NULL,
    baslik TEXT NOT NULL,
    tuval TEXT NOT NULL DEFAULT '{"kutular":[],"oklar":[]}',
    olusturma TEXT NOT NULL,
    guncelleme TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS motivasyonlar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    metin TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sinavlar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ad TEXT NOT NULL,
    tarih TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS dersler (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sinav_id INTEGER REFERENCES sinavlar(id) ON DELETE CASCADE,
    ad TEXT NOT NULL,
    grup TEXT
  );

  CREATE TABLE IF NOT EXISTS konular (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ders_id INTEGER NOT NULL REFERENCES dersler(id) ON DELETE CASCADE,
    ust_id INTEGER REFERENCES konular(id) ON DELETE CASCADE,
    ad TEXT NOT NULL,
    sira INTEGER NOT NULL DEFAULT 0
  );
`);

const MOTIVASYONLAR = [
  "Bugün attığın küçük adım, yarının büyük farkı.",
  "Yavaş ilerlemek de ilerlemektir.",
  "Notunu tuttuğun her konu, hedefine bir adım daha yakın.",
  "Zor olan an, öğrenmenin tam ortasıdır.",
  "Dün yapamadığını bugün denemek cesaret ister.",
  "Kendine verdiğin söz, en değerli sözdür.",
  "Bir sayfa daha, bir konu daha.",
  "Sabır, bilginin en sessiz dostudur.",
  "Bugün biraz daha iyi olman yeterli.",
  "Emek, sonuçtan önce gelir ve asla boşa gitmez.",
];

if (db.prepare("SELECT COUNT(*) AS n FROM motivasyonlar").get().n === 0) {
  const ekle = db.prepare("INSERT INTO motivasyonlar (metin) VALUES (?)");
  for (const metin of MOTIVASYONLAR) ekle.run(metin);
}