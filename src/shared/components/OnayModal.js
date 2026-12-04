import { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { theme } from "@/theme";
import { onayBaglanti } from "@/shared/onayAl";

// Tek pencere, sıcak tema: onayAl()'ın açtığı kutu buradan çizilir.
// _layout'ta ToastProvider'ın yanında kök ağaca yerleştirilir.
export default function OnayModal() {
  const [istek, setIstek] = useState(null);
  const cevapla = useRef(null);

  useEffect(() => {
    onayBaglanti.cevirici = (i, cevapVer) => {
      setIstek(i);
      cevapla.current = cevapVer;
    };
    return () => (onayBaglanti.cevirici = null);
  }, []);

  const kapati = (sonuc) => {
    setIstek(null);
    cevapla.current?.(sonuc);
    cevapla.current = null;
  };

  if (!istek) return null;

  return (
    <View style={styles.perde} pointerEvents="auto">
      <View style={styles.kutu}>
        <Text style={theme.type.altBaslik}>Emin misin?</Text>
        <Text style={styles.mesaj}>{istek.mesaj}</Text>
        <View style={styles.butonlar}>
          <Pressable onPress={() => kapati(false)} style={styles.neytral} accessibilityRole="button">
            <Text style={styles.neytralYazi}>{istek.iptalEtiket}</Text>
          </Pressable>
          <Pressable
            onPress={() => kapati(true)}
            style={({ pressed }) => [styles.tehlikeli, pressed && styles.basili]}
            accessibilityRole="button"
          >
            <Text style={styles.tehlikeliYazi}>{istek.onayEtiket}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  perde: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(45, 40, 35, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 300,
  },
  kutu: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    padding: theme.spacing.lg,
    ...theme.shadows.buyuk,
  },
  mesaj: {
    fontFamily: theme.fonts.normal,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.ikincilYumusak,
    marginTop: theme.spacing.sm,
  },
  butonlar: {
    flexDirection: "row",
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xl,
  },
  neytral: {
    flex: 1,
    borderRadius: theme.radius.buton,
    paddingVertical: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.sinirKoyu,
    backgroundColor: theme.colors.kart,
  },
  neytralYazi: { fontFamily: theme.fonts.kalin, fontSize: 14, color: theme.colors.ikincil },
  tehlikeli: {
    flex: 1,
    borderRadius: theme.radius.buton,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: theme.colors.vurgu,
  },
  tehlikeliYazi: { fontFamily: theme.fonts.kalin, fontSize: 14, color: "#FFFFFF" },
  basili: { opacity: 0.9 },
});
