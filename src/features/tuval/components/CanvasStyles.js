import { StyleSheet } from "react-native";
import { theme } from "@/theme";

export const getCanvasStyles = (colors) => StyleSheet.create({
  kok: { flex: 1, backgroundColor: colors.zemin },
  tuvalKapsayici: {
    flex: 1,
    minHeight: 0,
    backgroundColor: colors.tuvalZemin,
    borderRadius: theme.radius.kart,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.tuvalKenar,
  },
  kutu: {
    position: "absolute",
    justifyContent: "center",
    backgroundColor: colors.tuvalKutu,
    borderWidth: 1.5,
    borderColor: colors.tuvalKenar,
    ...theme.shadows.tuvalKutu,
  },
  kutuSecili: {
    borderColor: colors.tuvalVurgu,
    borderWidth: 2,
    ...theme.shadows.tuvalKutuSecili,
  },
  kutuMetin: {
    fontFamily: theme.fonts.normal,
    color: colors.tuvalMetin,
    textAlign: "left",
  },
  okEtiketYazi: {
    fontFamily: theme.fonts.yari,
    fontSize: 13,
    color: colors.tuvalMetin,
    backgroundColor: colors.tuvalZemin,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  ipucu: {
    fontFamily: theme.fonts.normal,
    fontSize: 13,
    color: colors.ikincilSolgun,
    textAlign: "center",
  },
  // Diğer tüm stiller buraya taşınacak...
});