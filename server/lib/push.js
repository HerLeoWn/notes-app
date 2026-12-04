import { sorgu } from "../db.js";

// Expo push servisi üzerinden bildirim gönderir. Token'ı olmayan kullanıcı atlanır.
export async function pushGonder(kullaniciIdler, baslik, govde) {
  if (!kullaniciIdler?.length) return;

  const { rows } = await sorgu(
    "SELECT push_token FROM kullanicilar WHERE id = ANY($1) AND push_token IS NOT NULL",
    [kullaniciIdler]
  );
  const mesajlar = rows.map((r) => ({
    to: r.push_token,
    title: baslik,
    body: govde,
    sound: "default",
  }));
  if (!mesajlar.length) return;

  try {
    await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(mesajlar),
    });
  } catch (e) {
    console.error("Push gönderilemedi:", e.message);
  }
}