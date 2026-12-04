import { View, Text, Pressable, StyleSheet } from "react-native";
import { router, usePathname } from "expo-router";
import { theme } from "@/theme";

const SEKMELER = [
  { yol: "/", ad: "Bugün" },
  { yol: "/notlar", ad: "Notlar" },
  { yol: "/dersler", ad: "Dersler" },
  { yol: "/aktivite", ad: "Aktivite" },
];

export default function AltMenu() {
  const yol = usePathname();
  if (!SEKMELER.some((s) => s.yol === yol)) return null;

  return (
    <View style={styles.kap}>
      <View style={styles.bar}>
        {SEKMELER.map((s) => {
          const aktif = s.yol === yol;
          return (
            <Pressable
              key={s.yol}
              onPress={() => !aktif && router.replace(s.yol)}
              style={styles.sekme}
            >
              <View style={[styles.nokta, aktif && styles.noktaAktif]} />
              <Text style={[styles.yazi, aktif && styles.yaziAktif]}>{s.ad}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  kap: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
    backgroundColor: theme.colors.zemin,
  },
  bar: {
    flexDirection: "row",
    backgroundColor: theme.colors.kart,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    shadowColor: theme.colors.ikincil,
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  sekme: { flex: 1, alignItems: "center", paddingVertical: 12, gap: 4 },
  nokta: { width: 6, height: 6, borderRadius: 3, backgroundColor: theme.colors.sinir },
  noktaAktif: { backgroundColor: theme.colors.vurgu },
  yazi: { fontFamily: theme.fonts.normal, fontSize: 12, color: theme.colors.metinSolgun },
  yaziAktif: { fontFamily: theme.fonts.kalin, color: theme.colors.ikincil },
});