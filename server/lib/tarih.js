// Yerel saate göre YYYY-MM-DD
export function bugunTarih() {
  const d = new Date();
  const ay = String(d.getMonth() + 1).padStart(2, "0");
  const gun = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${ay}-${gun}`;
}

// Verilen YYYY-AA-GG tarihine n gün ekler
export function gunEkle(tarih, n) {
  const [y, m, d] = tarih.split("-").map(Number);
  const t = new Date(y, m - 1, d + n);
  const ay = String(t.getMonth() + 1).padStart(2, "0");
  const gun = String(t.getDate()).padStart(2, "0");
  return `${t.getFullYear()}-${ay}-${gun}`;
}