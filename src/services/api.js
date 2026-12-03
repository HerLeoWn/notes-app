const HAM = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001";
const TABAN = HAM.replace(/\/+$/, "");

let aktifToken = null;
let oturumSuzCb = null;

export function oturumAyarla(token) {
  aktifToken = token;
}

export function oturumSuzDinle(cb) {
  oturumSuzCb = cb;
}

const durumMesaji = (durum) =>
  ({
    400: "Bilgileri kontrol edip tekrar dene.",
    401: "Oturumun sona ermiş, yeniden giriş yap.",
    404: "Aradığın şey bulunamadı.",
    500: "Sunucuda bir sorun oluştu, biraz sonra tekrar dene.",
  })[durum] ?? `Beklenmeyen bir hata oluştu (${durum}).`;

async function istek(yol, metod = "GET", govde) {
  const headers = { "Content-Type": "application/json" };
  if (aktifToken) headers.Authorization = `Bearer ${aktifToken}`;

  let res;
  try {
    res = await fetch(`${TABAN}/api${yol}`, {
      method: metod,
      headers,
      body: govde ? JSON.stringify(govde) : undefined,
    });
  } catch {
    throw new Error("Sunucuya bağlanılamadı. İnternetini kontrol edip tekrar dene.");
  }

  if (!res.ok) {
    const veri = await res.json().catch(() => ({}));
    if (res.status === 401 && veri.oturumSuz) oturumSuzCb?.();
    throw new Error(veri.hata ?? durumMesaji(res.status));
  }
  return res.status === 204 ? null : res.json();
}

export const api = {
  kayit: (ad, sifre) => istek("/auth/kayit", "POST", { ad, sifre }),
  giris: (ad, sifre) => istek("/auth/giris", "POST", { ad, sifre }),
  cikis: () => istek("/auth/cikis", "POST"),
  ben: () => istek("/auth/ben"),
  motivasyonBugun: () => istek("/motivasyon/bugun"),
  notlar: () => istek("/notlar"),
  notGetir: (id) => istek(`/notlar/${id}`),
  notEkle: (not) => istek("/notlar", "POST", not),
  notGuncelle: (id, not) => istek(`/notlar/${id}`, "PUT", not),
  notSil: (id) => istek(`/notlar/${id}`, "DELETE"),
  hareketler: () => istek("/hareketler?limit=15"),
  gorevler: () => istek("/gorevler"),
  gorevEkle: (baslik) => istek("/gorevler", "POST", { baslik }),
  gorevDurumu: (id, tamamlandi) => istek(`/gorevler/${id}`, "PATCH", { tamamlandi }),
  gorevSil: (id) => istek(`/gorevler/${id}`, "DELETE"),
};