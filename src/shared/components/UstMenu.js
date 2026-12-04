import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Animated,
  Platform,
  useWindowDimensions,
} from "react-native";
import { router, usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { theme, temayiSec } from "@/theme";
import { useKullanici } from "@/shared/kullanici/KullaniciContext";
import { useColorScheme } from "react-native";

const SEKMELER = [
  { yol: "/", ad: "Bugün", ikon: "📅" },
  { yol: "/notlar", ad: "Notlar", ikon: "📝" },
  { yol: "/dersler", ad: "Dersler", ikon: "📚" },
  { yol: "/aktivite", ad: "Aktivite", ikon: "📊" },
];

// Sadece giriş sayfasında menü gizlenir
const gizliMi = (yol) =>
  ["/giris"].some((g) => yol === g || yol.startsWith(g + "/"));

const yerel = Platform.OS !== "web";

export default function UstMenu() {
  const yol = usePathname();
  const { kullanici, cikisYap } = useKullanici();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const renkSemasi = useColorScheme();
  const colors = temayiSec(renkSemasi === "dark");
  const genis = width >= 768;
  const [acik, setAcik] = useState(false);
  const anim = useRef(new Animated.Value(0)).current;
  const cikisAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: acik ? 1 : 0,
      duration: 300,
      useNativeDriver: yerel,
    }).start();
  }, [acik, anim]);

  // Bar açılış animasyonu: cikisAnim başlangıçta 0, bir kez 1'e animasyonla
  useEffect(() => {
    Animated.timing(cikisAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: yerel,
    }).start();
  }, [cikisAnim]);

  if (!kullanici || gizliMi(yol)) return null;

  const aktif = (s) => (s.yol === "/" ? yol === "/" : yol.startsWith(s.yol));

  const git = (s) => {
    setAcik(false);
    if (!aktif(s)) router.replace(s.yol);
  };

  const cikis = async () => {
    setAcik(false);
    await cikisYap();
  };

  const panelStil = {
    opacity: anim,
    transform: [
      { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] }) },
      { scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) },
    ],
  };

  const cikisStil = {
    opacity: cikisAnim,
    transform: [
      { translateY: cikisAnim.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) },
    ],
  };

  return (
    <>
      <Animated.View
        style={[
          styles.bar,
          { paddingTop: insets.top + theme.spacing.md, backgroundColor: colors.zemin },
          cikisStil,
        ]}
      >
        <Text style={[styles.marka, { color: colors.vurgu }]}>NotEs</Text>

        {genis ? (
          <>
            {/* Yüzen pil navigasyon */}
            <View style={styles.navOrta}>
              <View style={[styles.pil, { backgroundColor: colors.zeminAlt, borderColor: colors.sinir }]}>
                {SEKMELER.map((s) => (
                  <Pressable
                    key={s.yol}
                    onPress={() => git(s)}
                    style={({ pressed, hovered }) => [
                      styles.sekme,
                      aktif(s) && [styles.sekmeAktif, { backgroundColor: colors.kart }],
                      hovered && !aktif(s) && { backgroundColor: colors.kartYukselti },
                      pressed && styles.sekmeBasili,
                    ]}
                    hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                  >
                    <View style={styles.sekmeIcerik}>
                      <Text style={styles.sekmeIkon}>{s.ikon}</Text>
                      <Text style={[styles.sekmeYazi, aktif(s) && styles.sekmeYaziAktif]}>
                        {s.ad}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Yuvarlak çıkış butonu */}
            <Pressable
              onPress={cikis}
              style={({ pressed, hovered }) => [
                styles.cikisBtn,
                { borderColor: colors.sinir },
                hovered && { backgroundColor: colors.vurguCoralYumusak, borderColor: colors.vurgu },
                pressed && { transform: [{ scale: 0.96 }] },
              ]}
              hitSlop={{ top: 6, bottom: 6, left: 8, right: 8 }}
            >
              <Text style={styles.cikisIkon}>🚪</Text>
              <Text style={styles.cikisYazi}>Çıkış</Text>
            </Pressable>
          </>
        ) : (
          <Pressable onPress={() => setAcik((v) => !v)} hitSlop={12} style={styles.acBtn}>
            <Animated.Text
              style={[
                styles.acIkon,
                { color: colors.ikincil },
                {
                  transform: [{ rotate: anim.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "90deg"] }) }],
                },
              ]}
            >
              ☰
            </Animated.Text>
          </Pressable>
        )}
      </Animated.View>

      {!genis && (
        <>
          <View
            pointerEvents={acik ? "auto" : "none"}
            style={[StyleSheet.absoluteFill, { zIndex: 20 }]}
          >
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setAcik(false)} />
          </View>

          <Animated.View
            pointerEvents={acik ? "auto" : "none"}
            style={[
              styles.panel,
              { top: insets.top + 60, backgroundColor: colors.kart, borderColor: colors.sinir },
              panelStil,
            ]}
          >
            {SEKMELER.map((s) => (
              <Pressable
                key={s.yol}
                onPress={() => git(s)}
                style={({ pressed }) => [
                  styles.panelSatir,
                  aktif(s) && styles.panelAktif,
                  pressed && styles.panelBasili,
                ]}
                hitSlop={{ top: 4, bottom: 4, left: 8, right: 8 }}
              >
                <View style={styles.panelSatirIcerik}>
                  <Text style={styles.panelIkon}>{s.ikon}</Text>
                  <Text
                    style={[
                      styles.panelYazi,
                      aktif(s) && styles.panelYaziAktif,
                    ]}
                  >
                    {s.ad}
                  </Text>
                </View>
              </Pressable>
            ))}
            <View style={[styles.ayirac, { backgroundColor: colors.sinir }]} />
            <Pressable
              onPress={cikis}
              style={({ pressed }) => [styles.panelSatir, pressed && styles.panelBasili]}
              hitSlop={{ top: 4, bottom: 4, left: 8, right: 8 }}
            >
              <View style={styles.panelSatirIcerik}>
                <Text style={styles.panelIkon}>🚪</Text>
                <Text style={[styles.panelYazi, { color: colors.vurguCoral }]}>Çıkış yap</Text>
              </View>
            </Pressable>
          </Animated.View>
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    borderBottomWidth: 1,
    zIndex: 10,
    ...theme.shadows.kucuk,
  },
  // Logo — Archivo Black ile kalın, karakterli (marka vurgusu)
  marka: {
    fontFamily: theme.fonts.dis,
    fontSize: 24,
    letterSpacing: -0.5,
  },
  // Orta — yüzen pil navigasyon
  navOrta: { flex: 1, alignItems: "center" },
  pil: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.xs,
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 5,
    paddingHorizontal: 6,
    ...theme.shadows.orta,
  },
  sekme: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  sekmeAktif: { ...theme.shadows.kucuk },
  sekmeBasili: {
    transform: [{ scale: 0.96 }],
  },
  sekmeIcerik: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sekmeIkon: { fontSize: 14 },
  sekmeYazi: { fontFamily: theme.fonts.yari, fontSize: 13, color: theme.colors.ikincilYumusak },
  sekmeYaziAktif: { fontFamily: theme.fonts.kalin, fontSize: 13, color: theme.colors.ikincil },
  // Sağ — yuvarlak çıkış butonu
  cikisBtn: {
    width: 58,
    height: 58,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    gap: 1,
    backgroundColor: theme.colors.kart,
    borderWidth: 1,
    ...theme.shadows.kucuk,
  },
  cikisIkon: { fontSize: 15 },
  cikisYazi: { fontFamily: theme.fonts.yari, fontSize: 10, color: theme.colors.ikincilYumusak },
  acBtn: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.yuvarlak,
    backgroundColor: theme.colors.kart,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    alignItems: "center",
    justifyContent: "center",
  },
  acIkon: { fontFamily: theme.fonts.kalin, fontSize: 20 },
  panel: {
    position: "absolute",
    right: theme.spacing.lg,
    width: 220,
    borderRadius: theme.radius.kart,
    borderWidth: 1,
    padding: theme.spacing.sm,
    ...theme.shadows.buyuk,
    zIndex: 30,
  },
  panelSatir: {
    paddingVertical: 14,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.buton,
    marginHorizontal: theme.spacing.xs,
  },
  panelBasili: {
    backgroundColor: theme.colors.sinir,
  },
  panelAktif: {
    backgroundColor: theme.colors.vurguYumusak,
  },
  panelSatirIcerik: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.md,
  },
  panelIkon: { fontSize: 20 },
  panelYazi: { fontFamily: theme.fonts.yari, fontSize: 16, color: theme.colors.ikincil },
  panelYaziAktif: { color: theme.colors.vurgu, fontFamily: theme.fonts.kalin },
  ayirac: {
    height: 1,
    marginVertical: theme.spacing.xs,
    marginHorizontal: theme.spacing.sm,
  },
});