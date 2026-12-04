import { useEffect, useRef } from "react";
import { View, Text, Pressable, StyleSheet, Animated, Platform, useColorScheme } from "react-native";
import { theme, temayiSec } from "@/theme";

const yerel = Platform.OS !== "web";

const sureYazi = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export default function MolaPerdesi({ kalan, onKapat, faz = "mola" }) {
  const opak = useRef(new Animated.Value(0)).current;
  const yuksel = useRef(new Animated.Value(0.9)).current;
  const renkSemasi = useColorScheme();
  const colors = temayiSec(renkSemasi === "dark");
  const isMola = faz === "mola";

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opak, { toValue: 1, duration: 350, useNativeDriver: yerel }),
      Animated.spring(yuksel, { toValue: 1, tension: 200, friction: 20, useNativeDriver: yerel }),
    ]).start();
  }, [opak, yuksel]);

  const fazRenk = isMola ? colors.pomodoroMola : colors.pomodoroCalisma;
  const fazRenkYumusak = isMola ? colors.pomodoroMolaYumusak : colors.pomodoroCalismaYumusak;

  return (
    <Animated.View
      style={[
        styles.perde,
        { opacity: opak, backgroundColor: "rgba(30, 29, 27, 0.5)" },
      ]}
    >
      <Animated.View
        style={[
          styles.kart,
          { backgroundColor: colors.kart },
          { transform: [{ scale: yuksel }] },
        ]}
      >
        <View style={styles.ikonKapsayici}>
          <Text style={styles.ikon}>{isMola ? "☕" : "🎯"}</Text>
        </View>
        <Text style={[styles.etiket, { color: fazRenk }]}>{isMola ? "Mola Zamanı" : "Odaklanma Zamanı"}</Text>
        <Text style={[styles.sayac, { color: colors.ikincil }]}>{sureYazi(kalan)}</Text>
        <Text style={[styles.metin, { color: colors.ikincilYumusak }]}>
          {isMola
            ? "Ekrandan uzaklaş, biraz dinlen. Süre dolunca çalışma kendiliğinden başlar."
            : "Hazır mısın? 25 dakika derin odaklanma başlıyor."}
        </Text>
        <Pressable
          onPress={onKapat}
          style={[
            styles.buton,
            { backgroundColor: fazRenkYumusak, borderColor: fazRenk, borderWidth: 1.5 },
          ]}
        >
          <Text style={[styles.butonYazi, { color: fazRenk }]}>{isMola ? "Erken Dön" : "Başlat"}</Text>
        </Pressable>
      </Animated.View>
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
    borderRadius: theme.radius.kart,
    padding: theme.spacing.xl,
    alignItems: "center",
    gap: theme.spacing.sm,
    shadowColor: "#1E1D1B",
    shadowOpacity: 0.15,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  ikonKapsayici: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  ikon: { fontSize: 40 },
  etiket: {
    fontFamily: theme.fonts.yari,
    fontSize: 14,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  sayac: { fontFamily: theme.fonts.kalin, fontSize: 56, lineHeight: 64 },
  metin: {
    fontFamily: theme.fonts.normal,
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
  },
  buton: {
    marginTop: theme.spacing.sm,
    borderRadius: theme.radius.buton,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderWidth: 1.5,
    minWidth: 200,
  },
  butonYazi: { fontFamily: theme.fonts.kalin, fontSize: 16 },
});