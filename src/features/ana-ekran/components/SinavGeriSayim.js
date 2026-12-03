import { Pressable, Text, View, StyleSheet } from "react-native";
import { router } from "expo-router";
import { theme } from "@/theme";
import { sinaviKalanGun } from "@/features/dersler/utils";

export default function SinavGeriSayim({ sinavlar }) {
  const siradaki = sinavlar
    .filter((s) => s.tarih)
    .map((s) => ({ ...s, kalan: sinaviKalanGun(s.tarih) }))
    .filter((s) => s.kalan >= 0)
    .sort((a, b) => a.kalan - b.kalan)[0];

  return (
    <Pressable onPress={() => router.push("/dersler")} style={styles.kart}>
      {siradaki ? (
        <View>
          <Text style={styles.etiket}>{siradaki.ad}</Text>
          <Text style={styles.sayi}>{siradaki.kalan}</Text>
          <Text style={styles.alt}>gün kaldı</Text>
        </View>
      ) : (
        <Text style={styles.alt}>Hedef sınavını ekle, geri sayım burada başlasın</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kart: {
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    padding: theme.spacing.lg,
    marginTop: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  etiket: { fontFamily: theme.fonts.yari, fontSize: 14, color: theme.colors.metinSolgun },
  sayi: { fontFamily: theme.fonts.kalin, fontSize: 48, color: theme.colors.vurgu, lineHeight: 56 },
  alt: { fontFamily: theme.fonts.normal, fontSize: 15, color: theme.colors.ikincil },
});