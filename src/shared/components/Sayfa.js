import { ScrollView, View, StyleSheet, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { theme } from "@/theme";

// Telefonda tam genişlik, masaüstünde ortalanmış ve sınırlı genişlikte
export default function Sayfa({ children, kaydirilabilir = true }) {
  const { width } = useWindowDimensions();
  const genis = width >= 900;

  const kolon = (
    <View
      style={[
        styles.kolon,
        genis && styles.kolonGenis,
        !kaydirilabilir && styles.tamYukseklik,
      ]}
    >
      {children}
    </View>
  );

  return (
    <SafeAreaView style={styles.sayfa}>
      {kaydirilabilir ? (
        <ScrollView
          contentContainerStyle={styles.kaydirma}
          showsVerticalScrollIndicator={false}
        >
          {kolon}
        </ScrollView>
      ) : (
        kolon
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: theme.colors.zemin },
  kaydirma: { flexGrow: 1, alignItems: "center" },
  kolon: {
    width: "100%",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.lg,
  },
  kolonGenis: {
    maxWidth: 1100,
    alignSelf: "center",
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.xl,
  },
  tamYukseklik: { flex: 1 },
});