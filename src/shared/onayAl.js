// Tema uyumlu onay kutusu — web'de tarayıcının native window.confirm'i yerine geçer.
// onayAl() bu modalın kaydettiği ceviriciyi kullanır; native platformda Alert kullanılır.
import { Platform, Alert } from "react-native";

// OnayModal'un kaydettiği çağrı noktası: (istek, cevaplama) => void
export const onayBaglanti = { cevirici: null };

function webGoster(mesaj, onayEtiket, iptalEtiket) {
  // Modal yoksa (örn. henüz mount edilmemiş) native kutuya düş
  if (!onayBaglanti.cevirici) return Promise.resolve(window.confirm(mesaj));
  return new Promise((resolve) => {
    onayBaglanti.cevirici({ mesaj, onayEtiket, iptalEtiket }, resolve);
  });
}

export function onayAl(mesaj, onayEtiket = "Evet", iptalEtiket = "Vazgeç") {
  if (Platform.OS === "web") return webGoster(mesaj, onayEtiket, iptalEtiket);

  return new Promise((resolve) => {
    Alert.alert("Emin misin?", mesaj, [
      { text: iptalEtiket, style: "cancel", onPress: () => resolve(false) },
      { text: onayEtiket, style: "destructive", onPress: () => resolve(true) },
    ]);
  });
}
