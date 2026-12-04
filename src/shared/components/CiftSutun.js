import { View, StyleSheet, useWindowDimensions } from "react-native";
import { theme } from "@/theme";

// Geniş ekranda iki bağımsız sütun, dar ekranda üst üste tek akış.
// Çocuklar kendi dikey ritmini (bölüm aralıkları) taşır; dar modda hiçbir
// ek boşluk eklemeden sıralarız, geniş modda sütunlar yan yana açılır.
// 900px alt sınırı Sayfa'nın geniş düzen eşiyle aynıdır.
export default function CiftSutun({ sol, sag, oranSol = 1, oranSag = 1 }) {
  const { width } = useWindowDimensions();

  if (width < 900) {
    return (
      <View>
        {sol}
        {sag}
      </View>
    );
  }

  return (
    <View style={styles.konteyner}>
      <View style={{ flex: oranSol }}>{sol}</View>
      <View style={{ flex: oranSag, marginLeft: theme.spacing.xl }}>{sag}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  konteyner: { flexDirection: "row", alignItems: "flex-start" },
});
