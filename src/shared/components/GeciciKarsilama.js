import { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, StyleSheet, Animated } from "react-native";
import { router } from "expo-router";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";
import { theme } from "@/theme";

// Kilit + kalp + kıpırtı: "buraya geçtin, seni bekliyorduk" hissi veren vektör
function KarshilamaVektoru({ boyut = 76 }) {
  const s = {
    stroke: theme.colors.vurgu,
    strokeWidth: 1.8,
    fill: "none",
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };
  const sKucuk = { ...s, strokeWidth: 1.6, stroke: theme.colors.vurguAmber };
  return (
    <Svg width={boyut} height={boyut} viewBox="0 0 72 72" accessibilityLabel="Hoş geldin vektörü">
      <Circle cx="36" cy="36" r="33" fill={theme.colors.vurguYumusak} stroke="none" />
      {/* Kilit gövdesi */}
      <Rect x="25" y="35" width="22" height="17" rx="4" {...s} />
      {/* Kilit yayı */}
      <Path d="M29 35v-4a7 7 0 0 1 14 0v4" {...s} />
      {/* Gövdede kilit deliği */}
      <Line x1="36" y1="40" x2="36" y2="44" {...s} />
      <Circle cx="36" cy="47" r="1" fill={theme.colors.vurgu} stroke="none" />
      {/* Sağ üstte küçük kalp */}
      <Path
        d="M53 21c-1.8-2.4-5.4-1.6-6.2 1c-.8 2.8 3.2 5.4 6.2 7.2c3-1.8 7-4.4 6.2-7.2c-.8-2.6-4.4-3.4-6.2-1Z"
        {...sKucuk}
      />
      {/* Sol altta yıldız kıpırtısı */}
      <Path d="M17 49l1.2 2.8L21 53l-2.8 1.2L17 57l-1.2-2.8L13 53l2.8-1.2Z" {...sKucuk} />
    </Svg>
  );
}

// Geçici şifreyle oturulan hesaplarda _layout.js üzerinden örülen karşılama ekranı
export default function GeciciKarsilama() {
  const [acik, setAcik] = useState(true);
  const kaydir = useRef(new Animated.Value(0)).current;

  // Montta yumuşak beliriş (opacity 0 → 1)
  useEffect(() => {
    Animated.timing(kaydir, { toValue: 1, duration: 260, useNativeDriver: true }).start();
  }, [kaydir]);

  const git = (yol) => {
    Animated.timing(kaydir, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => {
      setAcik(false);
      if (yol) router.push(yol);
    });
  };

  if (!acik) return null;

  return (
    <Animated.View
      pointerEvents={acik ? "auto" : "none"}
      style={[styles.kapsayici, { opacity: kaydir }]}
      accessibilityViewIsModal
    >
      <View style={styles.kart}>
        <View style={styles.vesiz}>
          <KarshilamaVektoru />
        </View>

        <Text style={styles.baslik}>Hoş geldin, seni bekliyorduk 👋</Text>
        <Text style={styles.metin}>
          Duyduk ki şifreni unutup buraya düştün. Olur, başımıza hepimize gelir. Korkma,
          hesabın güvende — tek ihtiyacımız senin belirleyeceğin yeni bir şifre.
        </Text>

        <Pressable
          onPress={() => git("/ayarlar")}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.cta,
            pressed && { transform: [{ scale: 0.97 }] },
          ]}
        >
          <Text style={styles.ctaYazi}>Yeni şifreni belirle</Text>
        </Pressable>

        <Pressable
          onPress={() => git(null)}
          hitSlop={12}
          accessibilityRole="button"
          style={styles.ikincilAlan}
        >
          <Text style={styles.ikincilYazi}>Şimdilik, daha sonra ayarlardan yaparım</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  kapsayici: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(45, 40, 35, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: theme.spacing.lg,
    zIndex: 40,
  },
  kart: {
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    padding: theme.spacing.xl,
    maxWidth: 460,
    width: "100%",
    alignItems: "center",
    gap: theme.spacing.sm,
    ...theme.shadows.buyuk,
  },
  vesiz: {
    marginBottom: theme.spacing.xs,
  },
  baslik: {
    fontFamily: theme.fonts.kalin,
    fontSize: 21,
    color: theme.colors.ikincil,
    textAlign: "center",
  },
  metin: {
    fontFamily: theme.fonts.normal,
    fontSize: 15,
    color: theme.colors.ikincilYumusak,
    textAlign: "center",
    lineHeight: 22,
  },
  cta: {
    backgroundColor: theme.colors.vurgu,
    borderRadius: theme.radius.buton,
    paddingVertical: 14,
    paddingHorizontal: theme.spacing.xl,
    marginTop: theme.spacing.sm,
  },
  ctaYazi: { fontFamily: theme.fonts.kalin, fontSize: 16, color: "#FFFFFF" },
  ikincilAlan: { marginTop: theme.spacing.xs },
  ikincilYazi: {
    fontFamily: theme.fonts.yari,
    fontSize: 13.5,
    color: theme.colors.metinSolgun,
    textDecorationLine: "underline",
  },
});
