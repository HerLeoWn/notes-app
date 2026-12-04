export const CALISMA_MS = 25 * 60 * 1000;
export const MOLA_MS = 5 * 60 * 1000;
export const DONGU_MS = CALISMA_MS + MOLA_MS;

// Oda başlangıcından itibaren hangi aşamada olunduğunu hesaplar
export function durumHesapla(baslangicIso, simdi = Date.now()) {
  const gecen = Math.max(0, simdi - new Date(baslangicIso).getTime());
  const dongu = Math.floor(gecen / DONGU_MS);
  const icerde = gecen % DONGU_MS;
  const mola = icerde >= CALISMA_MS;
  const kalan = mola ? DONGU_MS - icerde : CALISMA_MS - icerde;
  return { dongu, mola, kalan, faz: `${dongu}-${mola ? "mola" : "ders"}` };
}