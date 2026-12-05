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
    409: "Bu işlem şu an yapılamaz.",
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
  // Oturum
  kayit: (ad, sifre) => istek("/auth/kayit", "POST", { ad, sifre }),
  giris: (ad, sifre) => istek("/auth/giris", "POST", { ad, sifre }),
  cikis: () => istek("/auth/cikis", "POST"),
  ben: () => istek("/auth/ben"),
  sifreSifirla: (ad) => istek("/auth/sifre-sifirla", "POST", { ad }),
  sifreDegistir: (eskisifre, yenisifre) => istek("/auth/sifre-degistir", "POST", { eskisifre, yenisifre }),
  pushTokenKaydet: (token) => istek("/auth/push", "POST", { token }),

  // Motivasyon
  motivasyonBugun: () => istek("/motivasyon/bugun"),

  // Notlar ve tuval
  notlar: () => istek("/notlar"),
  notGetir: (id) => istek(`/notlar/${id}`),
  notEkle: (not) => istek("/notlar", "POST", not),
  notGuncelle: (id, not) => istek(`/notlar/${id}`, "PUT", not),
  notSil: (id) => istek(`/notlar/${id}`, "DELETE"),
  tuvalKaydet: (id, veri) => istek(`/notlar/${id}/tuval`, "PUT", veri),

  // Hareketler
  hareketler: () => istek("/hareketler?limit=15"),
  hareketSil: (id) => istek(`/hareketler/${id}`, "DELETE"),
  hareketleriTemizle: () => istek("/hareketler", "DELETE"),

  // Görevler
  gorevler: () => istek("/gorevler"),
  gorevEkle: (baslik, konuId) => istek("/gorevler", "POST", { baslik, konuId }),
  gorevDurumu: (id, tamamlandi) => istek(`/gorevler/${id}`, "PATCH", { tamamlandi }),
  gorevSil: (id) => istek(`/gorevler/${id}`, "DELETE"),

  // Tekrarlar
  tekrarlar: () => istek("/tekrarlar"),
  tekrarTamam: (id, tamamlandi) => istek(`/tekrarlar/${id}`, "PATCH", { tamamlandi }),

  // Dersler ve konular
  dersler: () => istek("/dersler"),
  sinavEkle: (ad, tarih) => istek("/dersler/sinav", "POST", { ad, tarih }),
  sinavSil: (id) => istek(`/dersler/sinav/${id}`, "DELETE"),
  topluDersEkle: (sinavId, grup, dersler) => istek("/dersler/toplu", "POST", { sinavId, grup, dersler }),
  dersEkle: (ad, grup, sinavId) => istek("/dersler", "POST", { ad, grup, sinavId }),
  dersSil: (id) => istek(`/dersler/${id}`, "DELETE"),
  konular: (dersId) => istek(`/dersler/${dersId}/konular`),
  konuEkle: (dersId, ustId, ad) => istek("/dersler/konu", "POST", { dersId, ustId, ad }),
  konuGuncelle: (id, alanlar) => istek(`/dersler/konu/${id}`, "PATCH", alanlar),
  konuSil: (id) => istek(`/dersler/konu/${id}`, "DELETE"),

  // Birlikte çalışma
  calismaAktif: () => istek("/calisma/aktif"),
  calismaBaslat: () => istek("/calisma/baslat", "POST"),
  calismaKatil: () => istek("/calisma/katil", "POST"),
  calismaKisiselBaslat: () => istek("/calisma/kisisel/baslat", "POST"),
  calismaBitir: () => istek("/calisma/bitir", "POST"),
  calismaOzet: (odaId) => istek(`/calisma/ozet/${odaId}`),
  calismaPanelGordu: (odaId) => istek(`/calisma/panel-gordu/${odaId}`, "POST"),
  calismaGecmis: () => istek("/calisma/gecmis"),
  calismaGecmisSil: (odaId) => istek(`/calisma/gecmis/${odaId}`, "DELETE"),
  calismaGecmisTemizle: () => istek("/calisma/gecmis", "DELETE"),
  calismaKisisel: () => istek("/calisma/kisisel"),

  // Arkadaşlar
  arkadaslar: () => istek("/arkadaslar"),
  arkadasEkle: (id) => istek("/arkadaslar/ekle", "POST", { id }),
  arkadasKabul: (id) => istek(`/arkadaslar/kabul/${id}`, "POST"),
  arkadasReddet: (id) => istek(`/arkadaslar/reddet/${id}`, "POST"),
  arkadasIstekIptal: (id) => istek(`/arkadaslar/istek/${id}`, "DELETE"),
  arkadasSil: (id) => istek(`/arkadaslar/${id}`, "DELETE"),
};