import { View, Text, Pressable, StyleSheet } from "react-native";
import { theme } from "@/theme";

// Tek tip boş durum: yumuşak, kesikli kenarlıklı kart + ikincil metin.
// İsteğe bağlı bir alt metin ve CTA butonu (aksiyon) da gösterilebilir.
export default function BosDurum({ metin, altMetin, aksiyonMetni, onAksiyon }) {
  return (
    <View style={styles.kutu}>
      <Text style={styles.metin}>{metin}</Text>
      {altMetin ? <Text style={styles.altMetin}>{altMetin}</Text> : null}
      {aksiyonMetni && (
        <Pressable onPress={onAksiyon} style={styles.buton} accessibilityRole="button">
          <Text style={styles.butonYazi}>{aksiyonMetni}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  kutu: {
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    alignItems: "flex-start",
    gap: theme.spacing.sm,
  },
  metin: {
    fontFamily: theme.fonts.normal,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.metinSolgun,
  },
  altMetin: {
    fontFamily: theme.fonts.normal,
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.metinSolgun,
  },
  buton: {
    backgroundColor: theme.colors.vurgu,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  butonYazi: { fontFamily: theme.fonts.kalin, fontSize: 14, color: "#FFFFFF" },
});
