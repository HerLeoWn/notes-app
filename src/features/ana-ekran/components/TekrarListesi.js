import { View, Text, Pressable, StyleSheet } from "react-native";
import { theme } from "@/theme";

export default function TekrarListesi({ tekrarlar, onTamam }) {
  if (tekrarlar.length === 0) {
    return <Text style={styles.bos}>Bugün tekrar yok. Konuları tamamladıkça burada görünecek.</Text>;
  }

  return (
    <View style={styles.liste}>
      {tekrarlar.map((t) => (
        <Pressable
          key={t.id}
          onPress={() => onTamam(t.id)}
          style={({ pressed }) => [styles.satir, pressed && { opacity: 0.85 }]}
        >
          <View style={styles.onay} />
          <View style={styles.metinAlan}>
            <Text style={styles.konu}>{t.konu}</Text>
            <Text style={styles.ders}>{t.ders}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bos: { fontFamily: theme.fonts.normal, fontSize: 15, color: theme.colors.metinSolgun, marginTop: theme.spacing.sm },
  liste: { marginTop: theme.spacing.sm, gap: theme.spacing.sm },
  satir: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.buton,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  onay: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: theme.colors.vurgu,
  },
  metinAlan: { flex: 1 },
  konu: { fontFamily: theme.fonts.yari, fontSize: 16, color: theme.colors.ikincil },
  ders: { fontFamily: theme.fonts.normal, fontSize: 13, color: theme.colors.metinSolgun, marginTop: 2 },
});