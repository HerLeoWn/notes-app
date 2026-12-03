import { View, Text, StyleSheet } from "react-native";
import { theme } from "@/theme";

export default function IlerlemeCubugu({ tamam, toplam }) {
  const oran = toplam === 0 ? 0 : tamam / toplam;
  const hepsiBitti = toplam > 0 && tamam === toplam;

  return (
    <View style={styles.kart}>
      <View style={styles.satir}>
        <Text style={styles.metin}>
          {hepsiBitti ? "Bugünün hepsi tamam, harika!" : `${tamam} / ${toplam} tamamlandı`}
        </Text>
        <Text style={styles.yuzde}>{Math.round(oran * 100)}%</Text>
      </View>
      <View style={styles.zemin}>
        <View style={[styles.dolu, { width: `${oran * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  kart: {
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.buton,
    padding: theme.spacing.md,
    marginTop: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  satir: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  metin: { fontFamily: theme.fonts.yari, fontSize: 15, color: theme.colors.ikincil },
  yuzde: { fontFamily: theme.fonts.kalin, fontSize: 15, color: theme.colors.vurgu },
  zemin: {
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.colors.ikincilYumusak,
    marginTop: theme.spacing.sm,
    overflow: "hidden",
  },
  dolu: { height: "100%", backgroundColor: theme.colors.vurgu, borderRadius: 5 },
});