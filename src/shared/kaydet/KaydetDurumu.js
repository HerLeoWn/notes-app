import { View, Text, Pressable, StyleSheet } from "react-native";
import { theme } from "@/theme";

const YAZI = {
  hazir: "",
  bekliyor: "Değişiklik var",
  kaydediliyor: "Kaydediliyor…",
  kaydedildi: "Kaydedildi",
  hata: "Kaydedilemedi",
};

export default function KaydetDurumu({ durum, onKaydet }) {
  const kaydediliyor = durum === "kaydediliyor";
  return (
    <View style={styles.satir}>
      <Text style={[styles.yazi, durum === "hata" && styles.hata]}>{YAZI[durum]}</Text>
      <Pressable
        onPress={onKaydet}
        disabled={kaydediliyor}
        style={({ pressed }) => [
          styles.buton,
          kaydediliyor && styles.pasif,
          pressed && { transform: [{ scale: 0.97 }] },
        ]}
      >
        <Text style={styles.butonYazi}>Kaydet</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  satir: { flexDirection: "row", alignItems: "center", gap: theme.spacing.sm },
  yazi: { fontFamily: theme.fonts.normal, fontSize: 13, color: theme.colors.metinSolgun },
  hata: { color: theme.colors.vurguCoral },
  buton: {
    backgroundColor: theme.colors.vurgu,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 18,
  },
  pasif: { opacity: 0.5 },
  butonYazi: { fontFamily: theme.fonts.kalin, fontSize: 14, color: "#FFFFFF" },
});