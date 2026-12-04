import { useEffect, useRef } from "react";
import { View, Text, Pressable, StyleSheet, Animated, Platform, useColorScheme } from "react-native";
import { theme, temayiSec } from "@/theme";

const yerel = Platform.OS !== "web";

const sureYazi = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export default function MolaPerdesi({ kalan, onKapat, faz = "mola" }) {
  const opak = useRef(new Animated.Value(0));
  const renkSemasi = useColorScheme();
  const colors = temayiSec(renkSemasi === "dark");
  const isMola = faz === "mola";

  useEffect(() => {
    Animated.timing(opak.current, { toValue: 1, duration: 350, useNativeDriver: yerel }).start();
  }, [opak]);

  return (
    <Animated.View style={[styles.perde, { opacity: opak.current, backgroundColor: "rgba(0,0,0,0.5)" }]}>
      <View style={[styles.kart, { backgroundColor: colors.kart }]}>
        <Text style={[styles.etiket, { color: isMola ? colors.pomodoroMola : colors.pomodoroCalisma }]}>
          {isMola ? "Mola" : "Çalışma"}
        </Text>
        <Text style={[styles.sayac, { color: colors.ikincil }]}>
          {sureYazi(kalan)}
        </Text>
        <Text style={[styles.metin, { color: colors.ikincilSolgun }]}>
          {isMola ? "Ekrandan uzaklaş, biraz dinlen. Süre dolunca çalışma kendiliğinden başlar." : "Odaklan, başla! 25 dakika çalışma süresi."}
        </Text>
        <Pressable
          onPress={onKapat}
          style={[styles.buton, { backgroundColor: isMola ? colors.pomodoroMolaYumusak : colors.pomodoroCalismaYumusak }]}
        >
          <Text style={[styles.butonYazi, { color: isMola ? colors.pomodoroMola : colors.pomodoroCalisma }]}>
            {isMola ? "Erken dön" : "Başlat"}
          </Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  perde: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing.lg,
    zIndex: 50,
  },
  kart: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 24,
    padding: theme.spacing.xl,
    alignItems: "center",
    gap: theme.spacing.sm,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  etiket: {
    fontFamily: theme.fonts.yari,
    fontSize: 13,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  sayac: { fontFamily: theme.fonts.kalin, fontSize: 52 },
  metin: {
    fontFamily: theme.fonts.normal,
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
  buton: {
    marginTop: theme.spacing.sm,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 22,
  },
  butonYazi: { fontFamily: theme.fonts.yari, fontSize: 14 },
});