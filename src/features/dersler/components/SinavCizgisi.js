import { View, Text, StyleSheet } from "react-native";
import { theme } from "@/theme";
import { sinaviKalanGun, aciliyet } from "@/features/dersler/utils";

export default function SinavCizgisi({ sinavlar }) {
  const liste = sinavlar
    .map((s) => ({ ...s, kalan: sinaviKalanGun(s.tarih) }))
    .filter((s) => s.kalan !== null && s.kalan >= 0)
    .sort((a, b) => a.kalan - b.kalan);

  if (liste.length === 0) return null;

  const ufuk = Math.max(liste[liste.length - 1].kalan, 14);

  return (
    <View style={styles.kart}>
      <Text style={theme.type.altBaslik}>Sınav takvimi</Text>

      <View style={styles.cizgi}>
        {liste.map((s) => {
          const a = aciliyet(s.kalan);
          return (
            <View
              key={s.id}
              style={[
                styles.nokta,
                { left: `${(s.kalan / ufuk) * 100}%` },
                a === "yakin" && styles.noktaYakin,
                a === "acil" && styles.noktaAcil,
              ]}
            />
          );
        })}
      </View>

      <View style={styles.eksen}>
        <Text style={styles.kucuk}>bugün</Text>
        <Text style={styles.kucuk}>{ufuk} gün</Text>
      </View>

      {liste.map((s) => {
        const a = aciliyet(s.kalan);
        return (
          <View key={s.id} style={styles.satir}>
            <View style={[styles.renk, a === "yakin" && styles.renkYakin, a === "acil" && styles.renkAcil]} />
            <Text style={[styles.ad, a === "acil" && styles.acilYazi]}>{s.ad}</Text>
            <Text style={[styles.gun, a === "acil" && styles.acilYazi]}>
              {s.kalan === 0 ? "bugün" : `${s.kalan} gün`}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  kart: {
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  cizgi: {
    height: 4,
    backgroundColor: theme.colors.sinir,
    borderRadius: 2,
    marginVertical: theme.spacing.lg,
  },
  nokta: {
    position: "absolute",
    top: -5,
    width: 14,
    height: 14,
    borderRadius: 7,
    marginLeft: -7,
    backgroundColor: theme.colors.ikincil,
  },
  noktaYakin: { backgroundColor: theme.colors.vurguAmber, top: -6, width: 16, height: 16, borderRadius: 8, marginLeft: -8 },
  noktaAcil: { backgroundColor: theme.colors.vurgu, top: -8, width: 20, height: 20, borderRadius: 10, marginLeft: -10 },
  eksen: { flexDirection: "row", justifyContent: "space-between" },
  kucuk: { fontFamily: theme.fonts.normal, fontSize: 12, color: theme.colors.metinSolgun },
  satir: { flexDirection: "row", alignItems: "center", gap: theme.spacing.sm, marginTop: theme.spacing.sm },
  renk: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.colors.ikincil },
  renkYakin: { backgroundColor: theme.colors.vurguAmber },
  renkAcil: { backgroundColor: theme.colors.vurgu },
  ad: { flex: 1, fontFamily: theme.fonts.yari, fontSize: 15, color: theme.colors.ikincil },
  gun: { fontFamily: theme.fonts.kalin, fontSize: 15, color: theme.colors.ikincil },
  acilYazi: { color: theme.colors.vurgu },
});