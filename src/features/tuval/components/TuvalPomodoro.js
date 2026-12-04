import { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, StyleSheet, Animated, useColorScheme, Platform } from "react-native";
import { theme, temayiSec } from "@/theme";

const FAZLAR = [
  { adi: "çalışma", sure: 25 * 60 * 1000, renk: "pomodoroCalisma", yumuSak: "pomodoroCalismaYumusak" },
  { adi: "mola", sure: 5 * 60 * 1000, renk: "pomodoroMola", yumuSak: "pomodoroMolaYumusak" },
];

export default function TuvalPomodoro({ baslangic, onAc, onKapat, konum = "sag-ust" }) {
  const renkSemasi = useColorScheme();
  const colors = temayiSec(renkSemasi === "dark");
  const [genis, setGenis] = useState(false);
  const [fazIndex, setFazIndex] = useState(0);
  const [kalan, setKalan] = useState(FAZLAR[0].sure);
  const [calisiyor, setCalisiyor] = useState(false);
  const anim = useRef(new Animated.Value(0)).current;

  const anlikFaz = FAZLAR[fazIndex];
  const anlikRenk = colors[anlikFaz.renk];
  const anlikYumusak = colors[anlikFaz.yumuSak];

  useEffect(() => {
    let interval;
    if (calisiyor) {
      interval = setInterval(() => {
        setKalan(k => {
          if (k <= 1000) {
            setFazIndex(f => (f + 1) % FAZLAR.length);
            return FAZLAR[(fazIndex + 1) % FAZLAR.length].sure;
          }
          return k - 1000;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [calisiyor, fazIndex]);

  useEffect(() => {
    Animated.timing(anim, {
      toValue: genis ? 1 : 0,
      duration: 200,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [genis]);

  const formatla = (ms) => {
    const s = Math.ceil(ms / 1000);
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  };

  const kap = () => {
    setCalisiyor(false);
    setKalan(FAZLAR[0].sure);
    setFazIndex(0);
    onKapat?.();
  };

  const pozisyon = {
    "sag-ust": { right: 12, top: 12 },
    "sol-ust": { left: 12, top: 12 },
    "sag-alt": { right: 12, bottom: 12 },
    "sol-alt": { left: 12, bottom: 12 },
  }[konum];

  return (
    <Animated.View
      style={[
        styles.kapsayici,
        pozisyon,
        { width: genis ? 220 : 60, backgroundColor: anlikYumusak },
      ]}
    >
      <Pressable onPress={() => setGenis(!genis)} style={styles.buton} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Animated.View style={[styles.daire, { borderColor: anlikRenk }]}>
          <Text style={[styles.sayac, { color: anlikRenk }]}>{formatla(kalan)}</Text>
        </Animated.View>
      </Pressable>

      {genis && (
        <View style={styles.genisIcerik}>
          <Text style={[styles.fazAdi, { color: anlikRenk }]}>{anlikFaz.adi.toUpperCase()}</Text>
          <View style={styles.butonlar}>
            <Pressable
              onPress={() => setCalisiyor(!calisiyor)}
              style={[styles.aksiyonButon, { backgroundColor: calisiyor ? colors.ikincilSolgun : anlikRenk }]}
            >
              <Text style={styles.aksiyonYazi}>{calisiyor ? "Duraklat" : "Başlat"}</Text>
            </Pressable>
            <Pressable onPress={kap} style={[styles.aksiyonButon, { backgroundColor: colors.hataYumusak }]}>
              <Text style={[styles.aksiyonYazi, { color: colors.hata }]}>Sıfırla</Text>
            </Pressable>
          </View>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  kapsayici: {
    position: "absolute",
    borderRadius: 999,
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
    zIndex: 99,
  },
  buton: { flexDirection: "row", alignItems: "center", gap: 8 },
  daire: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  sayac: { fontFamily: theme.fonts.kalin, fontSize: 12 },
  genisIcerik: { flexDirection: "column", gap: 6 },
  fazAdi: { fontFamily: theme.fonts.yari, fontSize: 11, letterSpacing: 0.5, textTransform: "uppercase" },
  butonlar: { flexDirection: "row", gap: 6 },
  aksiyonButon: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 6,
    alignItems: "center",
  },
  aksiyonYazi: { fontFamily: theme.fonts.yari, fontSize: 11, color: "#FFFFFF" },
});