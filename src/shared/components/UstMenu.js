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
import { theme } from "@/theme";
import { useKullanici } from "@/shared/kullanici/KullaniciContext";

const SEKMELER = [
  { yol: "/", ad: "Bugün" },
  { yol: "/notlar", ad: "Notlar" },
  { yol: "/dersler", ad: "Dersler" },
  { yol: "/aktivite", ad: "Aktivite" },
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
  const genis = width >= 900;
  const [acik, setAcik] = useState(false);
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: acik ? 1 : 0,
      duration: 260,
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
      { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) },
      { scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
    ],
  };

  return (
    <>
      <View style={[styles.bar, { paddingTop: insets.top + theme.spacing.sm }]}>
        <Text style={styles.marka}>NotEs</Text>

        {genis ? (
          <View style={styles.yatay}>
            {SEKMELER.map((s) => (
              <Pressable
                key={s.yol}
                onPress={() => git(s)}
                style={[styles.sekme, aktif(s) && styles.sekmeAktif]}
              >
                <Text style={[styles.sekmeYazi, aktif(s) && styles.sekmeYaziAktif]}>{s.ad}</Text>
              </Pressable>
            ))}
            <Pressable onPress={cikis} style={styles.cikisBtn}>
              <Text style={styles.cikisYazi}>Çıkış</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable onPress={() => setAcik((v) => !v)} hitSlop={10} style={styles.acBtn}>
            <Text style={styles.acIkon}>{acik ? "✕" : "☰"}</Text>
          </Pressable>
        )}
      </View>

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
            style={[styles.panel, { top: insets.top + 64 }, panelStil]}
          >
            {SEKMELER.map((s) => (
              <Pressable
                key={s.yol}
                onPress={() => git(s)}
                style={[styles.panelSatir, aktif(s) && styles.panelAktif]}
              >
                <Text style={[styles.panelYazi, aktif(s) && styles.panelYaziAktif]}>{s.ad}</Text>
              </Pressable>
            ))}
            <View style={styles.ayirac} />
            <Pressable onPress={cikis} style={styles.panelSatir}>
              <Text style={styles.cikisYazi}>Çıkış yap</Text>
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
    backgroundColor: theme.colors.zemin,
    zIndex: 10,
  },
  marka: { fontFamily: theme.fonts.kalin, fontSize: 20, color: theme.colors.vurgu },
  yatay: { flexDirection: "row", alignItems: "center", gap: theme.spacing.xs },
  sekme: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999 },
  sekmeAktif: { backgroundColor: theme.colors.ikincil },
  sekmeYazi: { fontFamily: theme.fonts.yari, fontSize: 14, color: theme.colors.ikincil },
  sekmeYaziAktif: { color: "#FFFFFF" },
  cikisBtn: {
    marginLeft: theme.spacing.sm,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: "#FDE7E5",
  },
  cikisYazi: { fontFamily: theme.fonts.yari, fontSize: 14, color: "#D9423A" },
  acBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.kart,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    alignItems: "center",
    justifyContent: "center",
  },
  acIkon: { fontFamily: theme.fonts.kalin, fontSize: 18, color: theme.colors.ikincil },
  panel: {
    position: "absolute",
    right: theme.spacing.lg,
    width: 200,
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    padding: theme.spacing.sm,
    shadowColor: theme.colors.ikincil,
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
    zIndex: 30,
  },
  panelSatir: { paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14 },
  panelAktif: { backgroundColor: theme.colors.ikincilYumusak },
  panelYazi: { fontFamily: theme.fonts.yari, fontSize: 15, color: theme.colors.ikincil },
  panelYaziAktif: { color: theme.colors.ikincil, fontFamily: theme.fonts.kalin },
  ayirac: {
    height: 1,
    backgroundColor: theme.colors.sinir,
    marginVertical: theme.spacing.xs,
    marginHorizontal: theme.spacing.sm,
  },
});