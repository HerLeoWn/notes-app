import { View, Text, StyleSheet } from "react-native";
import { theme } from "@/theme";

export default function HareketAkisi({ hareketler }) {
  if (hareketler.length === 0) {
    return <Text style={styles.bos}>Henüz hareket yok. İlk adımı sen at.</Text>;
  }

  return (
    <View style={styles.liste}>
      {hareketler.map((h) => (
        <View key={h.id} style={styles.satir}>
          <View style={styles.nokta} />
          <Text style={styles.metin}>
            <Text style={styles.isim}>{h.kullanici}</Text> {h.metin}
          </Text>
          <Text style={styles.saat}>
            {new Date(h.zaman).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  liste: { marginTop: theme.spacing.sm, gap: theme.spacing.sm },
  bos: { fontFamily: theme.fonts.normal, fontSize: 16, color: theme.colors.metinSolgun, marginTop: theme.spacing.sm },
  satir: { flexDirection: "row", alignItems: "center", gap: theme.spacing.sm },
  nokta: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.vurgu },
  metin: { flex: 1, fontFamily: theme.fonts.normal, fontSize: 16, color: theme.colors.ikincil },
  isim: { fontFamily: theme.fonts.kalin, color: theme.colors.vurgu },
  saat: { fontFamily: theme.fonts.normal, fontSize: 13, color: theme.colors.metinSolgun },
});