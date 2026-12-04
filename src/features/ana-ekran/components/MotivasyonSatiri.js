import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { theme } from "@/theme";

export default function MotivasyonSatiri({ metin, hata }) {
  return (
    <View style={styles.kap}>
      {hata ? (
        <Text style={styles.metin}>Bugün küçük bir adım yeter.</Text>
      ) : metin ? (
        <Text style={styles.metin}>{metin}</Text>
      ) : (
        <ActivityIndicator size="small" color={theme.colors.vurguSari} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  kap: {
    marginTop: theme.spacing.md,
    paddingLeft: theme.spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.vurgu,
  },
  metin: {
    fontFamily: theme.fonts.normal,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.metinSolgun,
  },
});