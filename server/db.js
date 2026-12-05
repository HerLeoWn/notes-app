import pg from "pg";

// Railway'in verdiği DATABASE_URL ile bağlanır
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  // Railway'in iç ağında SSL gerekmez. Bağlantı SSL hatası verirse DB_SSL=1 ekle.
  ssl: process.env.DB_SSL === "1" ? { rejectUnauthorized: false } : false,
});

export const sorgu = (metin, degerler) => pool.query(metin, degerler);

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

// Tablolar yoksa oluşturur, motivasyon sözlerini ilk seferde yükler
export async function semayiKur() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS kullanicilar (
      id SERIAL PRIMARY KEY,
      ad TEXT NOT NULL,
      sifre_hash TEXT NOT NULL,
      olusturma TEXT NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS kullanicilar_ad_idx ON kullanicilar (LOWER(ad));

    CREATE TABLE IF NOT EXISTS oturumlar (
      token TEXT PRIMARY KEY,
      kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
      olusturma TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS hareketler (
      id SERIAL PRIMARY KEY,
      kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
      tip TEXT NOT NULL,
      metin TEXT NOT NULL,
      zaman TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS gorevler (
      id SERIAL PRIMARY KEY,
      kullanici_id INTEGER REFERENCES kullanicilar(id) ON DELETE SET NULL,
      baslik TEXT NOT NULL,
      tarih TEXT NOT NULL,
      tamamlandi BOOLEAN NOT NULL DEFAULT FALSE
    );

    CREATE TABLE IF NOT EXISTS notlar (
      id SERIAL PRIMARY KEY,
      kullanici_id INTEGER REFERENCES kullanicilar(id) ON DELETE SET NULL,
      baslik TEXT NOT NULL,
      tuval TEXT NOT NULL DEFAULT '{"kutular":[],"oklar":[]}',
      olusturma TEXT NOT NULL,
      guncelleme TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS motivasyonlar (
      id SERIAL PRIMARY KEY,
      metin TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS tekrarlar (
      id SERIAL PRIMARY KEY,
      kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
      konu_id INTEGER NOT NULL REFERENCES konular(id) ON DELETE CASCADE,
      hedef_tarih TEXT NOT NULL,
      tamamlandi BOOLEAN NOT NULL DEFAULT FALSE
    );
      CREATE TABLE IF NOT EXISTS calisma_oturumlari (
      id SERIAL PRIMARY KEY,
      kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
      konu_id INTEGER REFERENCES konular(id) ON DELETE SET NULL,
      baslangic TEXT NOT NULL,
      bitis TEXT NOT NULL,
      aktif BOOLEAN NOT NULL DEFAULT TRUE
    );
    CREATE TABLE IF NOT EXISTS calisma_odalari (
        id SERIAL PRIMARY KEY,
        baslatan_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
        baslangic TEXT NOT NULL,
        durum TEXT NOT NULL DEFAULT 'aktif',
        bitis TEXT
      );

      CREATE TABLE IF NOT EXISTS calisma_katilimcilar (
        id SERIAL PRIMARY KEY,
        oda_id INTEGER NOT NULL REFERENCES calisma_odalari(id) ON DELETE CASCADE,
        kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
        katildi TEXT NOT NULL,
        bitirdi TEXT,
        panel_gorundu BOOLEAN NOT NULL DEFAULT FALSE,
        UNIQUE (oda_id, kullanici_id)
      );

      CREATE TABLE IF NOT EXISTS calisma_olaylari (
        id SERIAL PRIMARY KEY,
        oda_id INTEGER NOT NULL REFERENCES calisma_odalari(id) ON DELETE CASCADE,
        kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
        tip TEXT NOT NULL,
        ders_id INTEGER REFERENCES dersler(id) ON DELETE CASCADE,
        konu_id INTEGER REFERENCES konular(id) ON DELETE CASCADE,
        not_id INTEGER REFERENCES notlar(id) ON DELETE CASCADE,
        zaman TEXT NOT NULL
      );


    CREATE TABLE IF NOT EXISTS sinavlar (
        id SERIAL PRIMARY KEY,
        kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
        ad TEXT NOT NULL,
        tarih TEXT,
        olusturma TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS dersler (
        id SERIAL PRIMARY KEY,
        kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
        sinav_id INTEGER REFERENCES sinavlar(id) ON DELETE CASCADE,
        ad TEXT NOT NULL,
        grup TEXT NOT NULL DEFAULT 'Serbest',
        olusturma TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS konular (
        id SERIAL PRIMARY KEY,
        kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
        ders_id INTEGER NOT NULL REFERENCES dersler(id) ON DELETE CASCADE,
        ust_id INTEGER REFERENCES konular(id) ON DELETE CASCADE,
        ad TEXT NOT NULL,
        tamamlandi BOOLEAN NOT NULL DEFAULT FALSE,
        olusturma TEXT NOT NULL
      );
      ALTER TABLE kullanicilar ADD COLUMN IF NOT EXISTS etiket TEXT;
      ALTER TABLE kullanicilar ADD COLUMN IF NOT EXISTS push_token TEXT;
      -- Geçici şifreyle oturulan hesaplar; kullanıcı yeni şifre belirleyince FALSE olur
      ALTER TABLE kullanicilar ADD COLUMN IF NOT EXISTS gecici BOOLEAN NOT NULL DEFAULT FALSE;
      UPDATE kullanicilar SET etiket = ((1000 + FLOOR(RANDOM() * 9000))::int)::text WHERE etiket IS NULL;

      ALTER TABLE calisma_odalari ADD COLUMN IF NOT EXISTS kisisel BOOLEAN NOT NULL DEFAULT FALSE;
      ALTER TABLE calisma_katilimcilar ADD COLUMN IF NOT EXISTS gizli BOOLEAN NOT NULL DEFAULT FALSE;

      CREATE TABLE IF NOT EXISTS arkadaslar (
        kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
        arkadas_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
        olusturma TEXT NOT NULL,
        PRIMARY KEY (kullanici_id, arkadas_id)
      );

      CREATE TABLE IF NOT EXISTS arkadas_istekleri (
        id SERIAL PRIMARY KEY,
        gonderen_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
        alan_id INTEGER NOT NULL REFERENCES kullanicilar(id) ON DELETE CASCADE,
        olusturma TEXT NOT NULL,
        UNIQUE (gonderen_id, alan_id)
      );

      ALTER TABLE gorevler ADD COLUMN IF NOT EXISTS konu_id INTEGER REFERENCES konular(id) ON DELETE SET NULL;
      ALTER TABLE notlar ADD COLUMN IF NOT EXISTS konu_id INTEGER REFERENCES konular(id) ON DELETE SET NULL;
  `);

  const { rows } = await sorgu("SELECT COUNT(*)::int AS n FROM motivasyonlar");
  if (rows[0].n === 0) {
    for (const metin of MOTIVASYONLAR) {
      await sorgu("INSERT INTO motivasyonlar (metin) VALUES ($1)", [metin]);
    }
  }
}