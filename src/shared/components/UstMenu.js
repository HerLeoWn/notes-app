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

// Tuval ve not detay ekranlarında menü gizlenir, kutular için yer açık kalsın
const gizliMi = (yol) =>
  ["/giris", "/tuval", "/not"].some((g) => yol === g || yol.startsWith(g + "/"));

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
          { paddingTop: insets.top + theme.spacing.sm, backgroundColor: colors.zemin },
          cikisStil,
        ]}
      >
        <View style={styles.solKisim}>
          <Text style={[styles.marka, { color: colors.vurgu }]}>NotEs</Text>
          {genis && (
            <View style={styles.ayiracDikey} />
          )}
        </View>

        {genis ? (
          <View style={styles.yatay}>
            {SEKMELER.map((s) => (
              <Pressable
                key={s.yol}
                onPress={() => git(s)}
                onHoverIn={() => s.hover?.setValue(1)}
                onHoverOut={() => s.hover?.setValue(0)}
                style={({ pressed, hovered }) => [
                  styles.sekme,
                  aktif(s) && styles.sekmeAktif,
                  pressed && styles.sekmeBasili,
                  hovered && styles.sekmeHover,
                ]}
                hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
              >
                <View style={styles.sekmeIcerik}>
                  <Text style={styles.sekmeIkon}>{s.ikon}</Text>
                  <Text
                    style={[
                      styles.sekmeYazi,
                      aktif(s) && styles.sekmeYaziAktif,
                      hovered && !aktif(s) && styles.sekmeYaziHover,
                    ]}
                  >
                    {s.ad}
                  </Text>
                </View>
              </Pressable>
            ))}
            <Pressable
              onPress={cikis}
              onHoverIn={() => cikisAnim.setValue(1)}
              onHoverOut={() => cikisAnim.setValue(0)}
              style={({ pressed, hovered }) => [
                styles.cikisBtn,
                pressed && { transform: [{ scale: 0.96 }] },
                hovered && { backgroundColor: colors.vurguCoralYumusak },
              ]}
              hitSlop={{ top: 6, bottom: 6, left: 8, right: 8 }}
            >
              <View style={styles.cikisBtnIcerik}>
                <Text style={styles.cikisIkon}>🚪</Text>
                <Text style={[styles.cikisYazi, { color: colors.vurguCoral }]}>Çıkış</Text>
              </View>
            </Pressable>
          </View>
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
    shadowColor: "#1E1D1B",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  solKisim: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.md,
  },
  marka: { fontFamily: theme.fonts.kalin, fontSize: 22, letterSpacing: -0.5 },
  ayiracDikey: {
    width: 1,
    height: 24,
    backgroundColor: theme.colors.sinir,
    marginLeft: theme.spacing.sm,
  },
  yatay: { flexDirection: "row", alignItems: "center", gap: theme.spacing.xs },
  sekme: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: theme.radius.buton,
    minWidth: 100,
    alignItems: "center",
  },
  sekmeAktif: {
    backgroundColor: theme.colors.vurgu,
  },
  sekmeBasili: {
    transform: [{ scale: 0.96 }],
  },
  sekmeHover: {
    backgroundColor: theme.colors.vurguYumusak,
  },
  sekmeIcerik: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sekmeIkon: { fontSize: 16 },
  sekmeYazi: { fontFamily: theme.fonts.yari, fontSize: 14, color: theme.colors.ikincil },
  sekmeYaziAktif: { color: "#FFFFFF", fontFamily: theme.fonts.kalin },
  sekmeYaziHover: { color: theme.colors.vurgu },
  cikisBtn: {
    marginLeft: theme.spacing.sm,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: theme.radius.buton,
    backgroundColor: theme.colors.kart,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    minWidth: 88,
  },
  cikisBtnIcerik: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    justifyContent: "center",
  },
  cikisIkon: { fontSize: 14 },
  cikisYazi: { fontFamily: theme.fonts.kalin, fontSize: 14 },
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
    shadowColor: "#1E1D1B",
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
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