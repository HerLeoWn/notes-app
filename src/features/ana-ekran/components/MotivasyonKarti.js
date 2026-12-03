import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { theme } from "@/theme";

export default function MotivasyonKarti({ metin, hata }) {
  return (
    <View style={styles.kart}>
      <Text style={styles.etiket}>Bugünün cümlesi</Text>
      {hata ? (
        <Text style={styles.metin}>Sunucuya ulaşılamadı. Yine de bugün küçük bir adım atmayı unutma.</Text>
      ) : metin ? (
        <Text style={styles.metin}>{metin}</Text>
      ) : (
        <ActivityIndicator color={theme.colors.vurguSari} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  kart: {
    backgroundColor: theme.colors.ikincil,
    borderRadius: theme.radius.kart,
    padding: theme.spacing.lg,
    marginTop: theme.spacing.md,
    minHeight: 150,
    justifyContent: "center",
  },
  etiket: {
    fontFamily: theme.fonts.yari,
    fontSize: 13,
    letterSpacing: 0.8,
    color: theme.colors.vurguSari,
    marginBottom: theme.spacing.sm,
  },
  metin: {
    fontFamily: theme.fonts.normal,
    fontSize: 22,
    lineHeight: 34,
    color: "#FFFFFF",
  },
});