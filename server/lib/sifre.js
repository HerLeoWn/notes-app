import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb);

// Şifre düz metin saklanmaz, rastgele tuzla hashlenir
export async function sifreHashle(sifre) {
  const tuz = randomBytes(16).toString("hex");
  const anahtar = await scrypt(sifre, tuz, 64);
  return `${tuz}:${anahtar.toString("hex")}`;
}

export async function sifreDogrula(sifre, kayitli) {
  const [tuz, hashHex] = kayitli.split(":");
  const beklenen = Buffer.from(hashHex, "hex");
  const gelen = await scrypt(sifre, tuz, 64);
  return beklenen.length === gelen.length && timingSafeEqual(beklenen, gelen);
}