import { Alert, Platform } from "react-native";

export function onayAl(mesaj) {
  if (Platform.OS === "web") return Promise.resolve(window.confirm(mesaj));

  return new Promise((resolve) => {
    Alert.alert("Emin misin?", mesaj, [
      { text: "Vazgeç", style: "cancel", onPress: () => resolve(false) },
      { text: "Evet", style: "destructive", onPress: () => resolve(true) },
    ]);
  });
}