import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Animated,
  Platform,
  useWindowDimensions,
  useColorScheme,
} from "react-native";
import { router, usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Line, Path, Rect, Circle } from "react-native-svg";
import { theme, temayiSec } from "@/theme";
import { useKullanici } from "@/shared/kullanici/KullaniciContext";

const SEKMELER = [
  { yol: "/", ad: "Bugün" },
  { yol: "/notlar", ad: "Notlar" },
  { yol: "/dersler", ad: "Dersler" },
  { yol: "/aktivite", ad: "Aktivite" },
];

// Sadece giriş sayfasında menü gizlenir
const gizliMi = (yol) =>
  ["/giris"].some((g) => yol === g || yol.startsWith(g + "/"));

const yerel = Platform.OS !== "web";

// Sekmelere ait ince çizgili (stroke) vektör ikonlar — emoji yok, temiz görünüm
function SekmeIkon({ ad, renk, boyut = 16 }) {
  const s = {
    stroke: renk,
    strokeWidth: 1.8,
    fill: "none",
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };
  switch (ad) {
    case "Bugün":
      return (
        <Svg width={boyut} height={boyut} viewBox="0 0 24 24">
          <Rect x="3.5" y="5" width="17" height="15.5" rx="3" {...s} />
          <Line x1="3.5" y1="10.2" x2="20.5" y2="10.2" {...s} />
          <Line x1="8.5" y1="3" x2="8.5" y2="7" {...s} />
          <Line x1="15.5" y1="3" x2="15.5" y2="7" {...s} />
        </Svg>
      );
    case "Notlar":
      return (
        <Svg width={boyut} height={boyut} viewBox="0 0 24 24">
          <Rect x="4.5" y="3" width="15" height="18" rx="2.5" {...s} />
          <Line x1="8.5" y1="8.5" x2="15.5" y2="8.5" {...s} />
          <Line x1="8.5" y1="12.5" x2="15.5" y2="12.5" {...s} />
          <Line x1="8.5" y1="16.5" x2="13" y2="16.5" {...s} />
        </Svg>
      );
    case "Dersler":
      return (
        <Svg width={boyut} height={boyut} viewBox="0 0 24 24">
          <Path
            d="M12 6.8C10.3 5.2 7.7 4.6 4.5 5.1V18.9C7.7 18.4 10.3 19 12 20.6C13.7 19 16.3 18.4 19.5 18.9V5.1C16.3 4.6 13.7 5.2 12 6.8Z"
            {...s}
          />
          <Line x1="12" y1="6.8" x2="12" y2="20.6" {...s} />
        </Svg>
      );
    case "Aktivite":
      return (
        <Svg width={boyut} height={boyut} viewBox="0 0 24 24">
          <Path d="M3 12h4.2l2.4 5.8 4.6-11.6 2.4 5.8H21" {...s} />
        </Svg>
      );
    default:
      return null;
  }
}

function MenuIkon({ renk, boyut = 20 }) {
  const s = { stroke: renk, strokeWidth: 2, fill: "none", strokeLinecap: "round" };
  return (
    <Svg width={boyut} height={boyut} viewBox="0 0 24 24">
      <Line x1="4" y1="7.5" x2="20" y2="7.5" {...s} />
      <Line x1="4" y1="12" x2="20" y2="12" {...s} />
      <Line x1="4" y1="16.5" x2="20" y2="16.5" {...s} />
    </Svg>
  );
}

// Dişli ayarlar ikonu
function AyarlarIkon({ renk, boyut = 16 }) {
  const s = { stroke: renk, strokeWidth: 1.8, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };
  return (
    <Svg width={boyut} height={boyut} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="3.2" {...s} />
      <Path
        d="M12 3.2l1.1 2.4a6.6 6.6 0 0 1 2.3.9l2.5-.5 1.6 2.8-1.5 2a6.6 6.6 0 0 1 0 2.2l1.5 2-1.6 2.8-2.5-.5a6.6 6.6 0 0 1-2.3.9L12 20.8 10.9 18.4a6.6 6.6 0 0 1-2.3-.9L6.1 18l-1.6-2.8 1.5-2a6.6 6.6 0 0 1 0-2.2l-1.5-2 1.6-2.8 2.5.5a6.6 6.6 0 0 1 2.3-.9Z"
        {...s}
      />
    </Svg>
  );
}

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
        {/* Marka — tıklanınca ana sayfaya döner */}
        <Pressable
          onPress={() => router.replace("/")}
          accessibilityRole="button"
          accessibilityLabel="NotEs — ana sayfa"
          style={({ pressed }) => [pressed && styles.markaBasili]}
          hitSlop={8}
        >
          <Text style={[styles.marka, { color: colors.vurgu }]}>NotEs</Text>
        </Pressable>

        {genis ? (
          <>
            {/* Yüzen pil navigasyon */}
            <View style={styles.navOrta}>
              <View style={[styles.pil, { backgroundColor: colors.zeminAlt, borderColor: colors.sinir }]}>
                {SEKMELER.map((s) => (
                  <Pressable
                    key={s.yol}
                    onPress={() => git(s)}
                    accessibilityRole="button"
                    accessibilityLabel={s.ad}
                    accessibilityState={{ selected: aktif(s) }}
                    style={({ pressed, hovered }) => [
                      styles.sekme,
                      aktif(s) && styles.sekmeAktif,
                      hovered && !aktif(s) && { backgroundColor: colors.kartYukselti },
                      pressed && styles.sekmeBasili,
                    ]}
                    hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                  >
                    <View style={styles.sekmeIcerik}>
                      <SekmeIkon ad={s.ad} renk={aktif(s) ? "#FFFFFF" : colors.ikincilYumusak} />
                      <Text style={[styles.sekmeYazi, aktif(s) && styles.sekmeYaziAktif]}>
                        {s.ad}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Sağ küme: Ayarlar + Çıkış */}
            <View style={styles.sagKume}>
              <Pressable
                onPress={() => router.push("/ayarlar")}
                accessibilityRole="button"
                accessibilityLabel="Ayarlar"
                style={({ pressed, hovered }) => [
                  styles.cikisBtn,
                  { borderColor: colors.sinir },
                  hovered && { backgroundColor: colors.kartYukselti },
                  pressed && styles.sekmeBasili,
                ]}
                hitSlop={{ top: 6, bottom: 6, left: 8, right: 8 }}
              >
                <AyarlarIkon renk={colors.ikincilYumusak} />
              </Pressable>

              {/* Çıkış butonu — temiz metin tabanlı pill */}
            <Pressable
              onPress={cikis}
              accessibilityRole="button"
              accessibilityLabel="Çıkış yap"
              style={({ pressed, hovered }) => [
                styles.cikisBtn,
                { borderColor: colors.sinir },
                hovered && { backgroundColor: colors.vurguCoralYumusak, borderColor: colors.vurgu },
                pressed && styles.sekmeBasili,
              ]}
              hitSlop={{ top: 6, bottom: 6, left: 8, right: 8 }}
            >
              <Text style={styles.cikisYazi}>Çıkış</Text>
            </Pressable>
            </View>
          </>
        ) : (
          <Pressable
            onPress={() => setAcik((v) => !v)}
            hitSlop={12}
            style={styles.acBtn}
            accessibilityRole="button"
            accessibilityLabel={acik ? "Menüyü kapat" : "Menüyü aç"}
            accessibilityState={{ expanded: acik }}
          >
            <Animated.View
              style={{
                transform: [
                  { rotate: anim.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "90deg"] }) },
                ],
              }}
            >
              <MenuIkon renk={colors.ikincil} />
            </Animated.View>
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
                accessibilityRole="button"
                accessibilityLabel={s.ad}
                accessibilityState={{ selected: aktif(s) }}
                style={({ pressed }) => [
                  styles.panelSatir,
                  aktif(s) && styles.panelAktif,
                  pressed && styles.panelBasili,
                ]}
                hitSlop={{ top: 4, bottom: 4, left: 8, right: 8 }}
              >
                <View style={styles.panelSatirIcerik}>
                  <SekmeIkon ad={s.ad} renk={aktif(s) ? colors.vurgu : colors.ikincilSolgun} boyut={18} />
                  <Text style={[styles.panelYazi, aktif(s) && styles.panelYaziAktif]}>
                    {s.ad}
                  </Text>
                </View>
              </Pressable>
            ))}
            <View style={[styles.ayirac, { backgroundColor: colors.sinir }]} />
            {/* Ayarlar — dişli ikonlu satır */}
            <Pressable
              onPress={() => {
                setAcik(false);
                router.push("/ayarlar");
              }}
              accessibilityRole="button"
              accessibilityLabel="Ayarlar"
              style={({ pressed }) => [styles.panelSatir, pressed && styles.panelBasili]}
              hitSlop={{ top: 4, bottom: 4, left: 8, right: 8 }}
            >
              <View style={styles.panelSatirIcerik}>
                <AyarlarIkon renk={colors.ikincilSolgun} boyut={18} />
                <Text style={styles.panelYazi}>Ayarlar</Text>
              </View>
            </Pressable>
            {/* Çıkış — yumuşak coral buton */}
            <Pressable
              onPress={cikis}
              accessibilityRole="button"
              accessibilityLabel="Çıkış yap"
              style={({ pressed }) => [styles.cikisPanel, pressed && styles.panelBasili]}
            >
              <Text style={styles.cikisPanelYazi}>Çıkış yap</Text>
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
    zIndex: 10,
    ...theme.shadows.kucuk,
  },
  // Logo — Archivo Black ile kalın, karakterli (marka vurgusu)
  marka: {
    fontFamily: theme.fonts.dis,
    fontSize: 24,
    letterSpacing: -0.5,
  },
  markaBasili: { opacity: 0.7 },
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
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  sekmeAktif: {
    backgroundColor: theme.colors.vurgu,
    ...theme.shadows.kucuk,
  },
  sekmeIcerik: { flexDirection: "row", alignItems: "center", gap: 7 },
  sekmeBasili: {
    transform: [{ scale: 0.96 }],
  },
  sekmeYazi: { fontFamily: theme.fonts.yari, fontSize: 13, color: theme.colors.ikincilYumusak },
  sekmeYaziAktif: { fontFamily: theme.fonts.kalin, fontSize: 13, color: "#FFFFFF" },
  // Sağ küme: Ayarlar + Çıkış pill
  sagKume: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
  },
  // Sağ — çıkış butonu (metin tabanlı pill)
  cikisBtn: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: theme.colors.kart,
    borderWidth: 1,
    ...theme.shadows.kucuk,
  },
  cikisYazi: { fontFamily: theme.fonts.yari, fontSize: 13, color: theme.colors.ikincilYumusak },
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
  panelSatirIcerik: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  panelBasili: {
    backgroundColor: theme.colors.sinir,
  },
  panelAktif: {
    backgroundColor: theme.colors.vurguYumusak,
  },
  panelYazi: { fontFamily: theme.fonts.yari, fontSize: 16, color: theme.colors.ikincil },
  panelYaziAktif: { color: theme.colors.vurgu, fontFamily: theme.fonts.kalin },
  ayirac: {
    height: 1,
    marginVertical: theme.spacing.xs,
    marginHorizontal: theme.spacing.sm,
  },
  cikisPanel: {
    backgroundColor: theme.colors.vurguCoralYumusak,
    borderRadius: theme.radius.buton,
    margin: theme.spacing.sm,
    paddingVertical: 12,
    alignItems: "center",
  },
  cikisPanelYazi: {
    fontFamily: theme.fonts.kalin,
    fontSize: 14,
    color: theme.colors.vurguCoral,
  },
});
