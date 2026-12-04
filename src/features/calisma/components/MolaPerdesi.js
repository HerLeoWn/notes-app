import { useEffect, useRef } from "react";
<<<<<<< HEAD
import { View, Text, Pressable, StyleSheet, Animated, Platform, useColorScheme } from "react-native";
import { theme, temayiSec } from "@/theme";
=======
import { View, Text, Pressable, StyleSheet, Animated, Platform } from "react-native";
import { theme } from "@/theme";
>>>>>>> parent of d5e1eeb (Geri dönülüceğini düşündüğüm işlem v8)

const yerel = Platform.OS !== "web";

const sureYazi = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export default function MolaPerdesi({ kalan, onKapat }) {
  const opak = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opak, { toValue: 1, duration: 350, useNativeDriver: yerel }).start();
  }, [opak]);

  return (
<<<<<<< HEAD
    <Animated.View style={[styles.perde, { opacity: opak, backgroundColor: "rgba(0,0,0,0.5)" }]}>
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
=======
    <Animated.View style={[styles.perde, { opacity: opak }]}>
      <View style={styles.kart}>
        <Text style={styles.etiket}>Mola</Text>
        <Text style={styles.sayac}>{sureYazi(kalan)}</Text>
        <Text style={styles.metin}>
          Ekrandan uzaklaş, biraz dinlen. Süre dolunca çalışma kendiliğinden başlar.
        </Text>
        <Pressable onPress={onKapat} style={styles.buton}>
          <Text style={styles.butonYazi}>Erken dön</Text>
>>>>>>> parent of d5e1eeb (Geri dönülüceğini düşündüğüm işlem v8)
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  perde: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(251, 248, 243, 0.82)",
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing.lg,
    zIndex: 50,
  },
  kart: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: theme.colors.kart,
    borderRadius: 24,
    padding: theme.spacing.xl,
    alignItems: "center",
    gap: theme.spacing.sm,
    shadowColor: theme.colors.ikincil,
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  etiket: {
    fontFamily: theme.fonts.yari,
    fontSize: 13,
    letterSpacing: 1,
    color: theme.colors.vurgu,
    textTransform: "uppercase",
  },
  sayac: { fontFamily: theme.fonts.kalin, fontSize: 52, color: theme.colors.ikincil },
  metin: {
    fontFamily: theme.fonts.normal,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.metinSolgun,
    textAlign: "center",
  },
  buton: {
    marginTop: theme.spacing.sm,
    backgroundColor: theme.colors.ikincilYumusak,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 22,
  },
  butonYazi: { fontFamily: theme.fonts.yari, fontSize: 14, color: theme.colors.ikincil },
});