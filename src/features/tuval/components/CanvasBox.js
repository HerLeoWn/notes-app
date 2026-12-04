import { View, TextInput, Text, StyleSheet } from "react-native";
import { theme } from "@/theme";

export default function CanvasBox({ kutu, r, olcek, secili, duzenleniyor, taslak, onTaslak, colors }) {
  const yazi = Math.max(16 * olcek, 11);
  const styles = StyleSheet.create({
    kutu: {
      position: "absolute",
      justifyContent: "center",
      backgroundColor: colors.tuvalKutu,
      borderWidth: 1.5,
      borderColor: colors.tuvalKenar,
      left: r.x - r.w / 2,
      top: r.y - r.h / 2,
      width: r.w,
      minHeight: r.h,
      paddingHorizontal: 14 * olcek,
      paddingVertical: 10 * olcek,
      borderRadius: 18 * olcek,
    },
    secili: { borderColor: colors.tuvalVurgu, borderWidth: 2 },
    metin: { fontFamily: theme.fonts.normal, color: colors.tuvalMetin, fontSize: yazi },
    girdi: { fontFamily: theme.fonts.normal, color: colors.tuvalMetin, fontSize: yazi, padding: 0, width: '100%' }
  });

  return (
    <View style={[styles.kutu, secili && styles.secili]}>
      {duzenleniyor ? (
        <TextInput
            value={taslak}
            onChangeText={onTaslak}
            autoFocus
            multiline
            style={styles.girdi}
            placeholder="Yaz..."
            placeholderTextColor={colors.ikincilSolgun}
        />
      ) : (
        <Text style={styles.metin}>{kutu.metin || "Yazmak için dokun"}</Text>
      )}
    </View>
  );
}