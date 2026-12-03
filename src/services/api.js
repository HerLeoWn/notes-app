const TABAN = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001";

let aktifKullaniciId = null;
let oturumSuzCb = null;

export function aktifKullaniciAyarla(id) {
  aktifKullaniciId = id;
}

// Oturum geçersiz olduğunda çağrılacak fonksiyonu kaydeder
export function oturumSuzDinle(cb) {
  oturumSuzCb = cb;
}

async function istek(yol, metod = "GET", govde) {
  const headers = { "Content-Type": "application/json" };
  if (aktifKullaniciId) headers["x-kullanici-id"] = String(aktifKullaniciId);

  const res = await fetch(`${TABAN}/api${yol}`, {
    method: metod,
    headers,
    body: govde ? JSON.stringify(govde) : undefined,
  });

  if (!res.ok) {
    const veri = await res.json().catch(() => ({}));
    if (res.status === 401 && veri.oturumSuz) oturumSuzCb?.();
    throw new Error(veri.hata ?? `İstek başarısız: ${res.status}`);
  }
  return res.status === 204 ? null : res.json();
}

export const api = {
  motivasyonBugun: () => istek("/motivasyon/bugun"),
  notlar: () => istek("/notlar"),
  notEkle: (not) => istek("/notlar", "POST", not),
  kullaniciGiris: (ad) => istek("/kullanicilar", "POST", { ad }),
  hareketler: () => istek("/hareketler?limit=15"),
  gorevler: () => istek("/gorevler"),
  gorevEkle: (baslik) => istek("/gorevler", "POST", { baslik }),
  gorevDurumu: (id, tamamlandi) => istek(`/gorevler/${id}`, "PATCH", { tamamlandi }),
  gorevSil: (id) => istek(`/gorevler/${id}`, "DELETE"),
};