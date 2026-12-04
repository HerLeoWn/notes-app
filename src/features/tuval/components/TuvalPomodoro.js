import { useEffect, useRef, useState, useCallback } from "react";
import { View, Text, Pressable, StyleSheet, Animated, Platform, useColorScheme } from "react-native";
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
  const [molaZorunlu, setMolaZorunlu] = useState(false); // Zorunlu mola modali
  const anim = useRef(new Animated.Value(0)).current;
  const daireAnim = useRef(new Animated.Value(0)).current;

  const anlikFaz = FAZLAR[fazIndex];
  const anlikRenk = colors[anlikFaz.renk];
  const anlikYumusak = colors[anlikFaz.yumuSak];

  // Dairesel progress animasyonu
  useEffect(() => {
    if (calisiyor) {
      const toplamSure = FAZLAR[fazIndex].sure;
      const baslangicDeger = 1 - kalan / toplamSure;
      daireAnim.setValue(baslangicDeger);
      Animated.timing(daireAnim, {
        toValue: 1,
        duration: kalan,
        easing: (t) => t, // Linear
        useNativeDriver: Platform.OS !== "web",
      }).start();
    } else {
      daireAnim.setValue(0);
    }
  }, [calisiyor, kalan, fazIndex]);

  useEffect(() => {
    let interval;
    if (calisiyor) {
      interval = setInterval(() => {
        setKalan(k => {
          if (k <= 1000) {
            // Faz bitti
            const yeniFaz = (fazIndex + 1) % FAZLAR.length;
            setFazIndex(yeniFaz);

            // Çalışma fazı bittiyse zorunlu mola başlat
            if (fazIndex === 0 && yeniFaz === 1) {
              setCalisiyor(false);
              setMolaZorunlu(true);
            }

            return FAZLAR[yeniFaz].sure;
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
      duration: 250,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [genis, anim]);

  const formatla = (ms) => {
    const s = Math.ceil(ms / 1000);
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  };

  const kap = useCallback(() => {
    setCalisiyor(false);
    setKalan(FAZLAR[0].sure);
    setFazIndex(0);
    setMolaZorunlu(false);
    onKapat?.();
  }, [onKapat]);

  const molaKapat = useCallback(() => {
    setMolaZorunlu(false);
    setCalisiyor(true); // Mola biter, otomatik çalışmaya başla
  }, []);

  const calismayaDevam = useCallback(() => {
    setMolaZorunlu(false);
    setFazIndex(0);
    setKalan(FAZLAR[0].sure);
    setCalisiyor(true);
  }, []);

  const pozisyon = {
    "sag-ust": { right: 14, top: 14 },
    "sol-ust": { left: 14, top: 14 },
    "sag-alt": { right: 14, bottom: 14 },
    "sol-alt": { left: 14, bottom: 14 },
  }[konum];

  const progress = daireAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <>
      <Animated.View
        style={[
          styles.kapsayici,
          pozisyon,
          { width: genis ? 240 : 64, backgroundColor: anlikYumusak },
        ]}
      >
        <Pressable onPress={() => setGenis(!genis)} style={styles.buton} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Animated.View style={[styles.daire, { borderColor: anlikRenk }]}>
            <Animated.View
              style={[
                styles.daireProgress,
                { borderTopColor: anlikRenk, borderRightColor: anlikRenk },
                { transform: [{ rotate: progress }] },
              ]}
            />
            <View style={styles.daireIcerik}>
              <Text style={[styles.sayac, { color: anlikRenk }]}>{formatla(kalan)}</Text>
            </View>
          </Animated.View>
        </Pressable>

        {genis && (
          <Animated.View
            style={[
              styles.genisIcerik,
              { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] },
            ]}
          >
            <Text style={[styles.fazAdi, { color: anlikRenk }]}>{anlikFaz.adi.toUpperCase()}</Text>
            <View style={styles.butonlar}>
              <Pressable
                onPress={() => setCalisiyor(!calisiyor)}
                style={[
                  styles.aksiyonButon,
                  {
                    backgroundColor: calisiyor ? colors.ikincilSolgun : anlikRenk,
                    borderRadius: theme.radius.buton,
                  },
                ]}
              >
                <Text style={styles.aksiyonYazi}>{calisiyor ? "Duraklat" : "Başlat"}</Text>
              </Pressable>
              <Pressable onPress={kap} style={[styles.aksiyonButonIptal, { borderRadius: theme.radius.buton }]}>
                <Text style={[styles.aksiyonYaziIptal, { color: colors.hata }]}>Sıfırla</Text>
              </Pressable>
            </View>
          </Animated.View>
        )}
      </Animated.View>

      {/* Zorunlu Mola Modalı - 25 dk çalışma bittığında */}
      {molaZorunlu && (
        <View style={styles.modalArkaPlan}>
          <Animated.View style={styles.modalKart}>
            <View style={styles.modalIkonKapsayici}>
              <Text style={styles.modalIkon}>☕</Text>
            </View>
            <Text style={styles.modalBaslik}>Mola Zamanı!</Text>
            <Text style={styles.modalMetin}>
              Harika çalıştın! Şimdi 5 dakika dinlen. Ekrandan uzaklaş, su iç, hafif esne.
            </Text>
            <View style={styles.modalSayac}>
              <Text style={[styles.modalSayacYazi, { color: colors.pomodoroMola }]}>{formatla(FAZLAR[1].sure)}</Text>
              <Text style={styles.modalSayacEtiket}>Mola süresi</Text>
            </View>
            <View style={styles.modalButonlar}>
              <Pressable
                onPress={molaKapat}
                style={[styles.modalButon, { backgroundColor: colors.pomodoroMolaYumusak, borderColor: colors.pomodoroMola }]}
              >
                <Text style={[styles.modalButonYazi, { color: colors.pomodoroMola }]}>Molaya Başla</Text>
              </Pressable>
              <Pressable
                onPress={calismayaDevam}
                style={[styles.modalButon, { backgroundColor: colors.pomodoroCalisma, borderColor: colors.pomodoroCalisma }]}
              >
                <Text style={[styles.modalButonYazi, { color: "#FFFFFF" }]}>Çalışmaya Devam Et</Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  kapsayici: {
    position: "absolute",
    borderRadius: 999,
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    shadowColor: "#1E1D1B",
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
    zIndex: 99,
  },
  buton: { flexDirection: "row", alignItems: "center", gap: 10 },
  daire: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 3,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  daireProgress: {
    position: "absolute",
    top: -3,
    left: -3,
    right: -3,
    bottom: -3,
    borderRadius: 27,
    borderWidth: 3,
    borderTopColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: "transparent",
    borderLeftColor: "transparent",
  },
  daireIcerik: { position: "absolute", zIndex: 1 },
  sayac: { fontFamily: theme.fonts.kalin, fontSize: 13, letterSpacing: 0.5 },
  genisIcerik: { flexDirection: "column", gap: 8, marginLeft: 4 },
  fazAdi: { fontFamily: theme.fonts.yari, fontSize: 12, letterSpacing: 0.8, textTransform: "uppercase" },
  butonlar: { flexDirection: "row", gap: 8, marginTop: 2 },
  aksiyonButon: {
    flex: 1,
    borderRadius: 999,
    paddingVertical: 8,
    alignItems: "center",
  },
  aksiyonButonIptal: {
    flex: 1,
    borderRadius: 999,
    paddingVertical: 8,
    alignItems: "center",
    borderWidth: 1.5,
  },
  aksiyonYazi: { fontFamily: theme.fonts.yari, fontSize: 12, color: "#FFFFFF" },
  aksiyonYaziIptal: { fontFamily: theme.fonts.yari, fontSize: 12 },

  // Modal stilleri
  modalArkaPlan: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(30, 29, 27, 0.5)",
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing.lg,
    zIndex: 200,
  },
  modalKart: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: colors.kart,
    borderRadius: theme.radius.kart,
    padding: theme.spacing.xl,
    alignItems: "center",
    gap: theme.spacing.md,
    shadowColor: "#1E1D1B",
    shadowOpacity: 0.15,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  modalIkonKapsayici: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.pomodoroMolaYumusak,
    alignItems: "center",
    justifyContent: "center",
  },
  modalIkon: { fontSize: 36 },
  modalBaslik: {
    fontFamily: theme.fonts.kalin,
    fontSize: 22,
    lineHeight: 28,
    color: colors.ikincil,
    textAlign: "center",
  },
  modalMetin: {
    fontFamily: theme.fonts.normal,
    fontSize: 16,
    lineHeight: 24,
    color: colors.ikincilYumusak,
    textAlign: "center",
  },
  modalSayac: {
    backgroundColor: colors.pomodoroMolaYumusak,
    borderRadius: theme.radius.buton,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    alignItems: "center",
    gap: 2,
  },
  modalSayacYazi: {
    fontFamily: theme.fonts.kalin,
    fontSize: 32,
    lineHeight: 38,
  },
  modalSayacEtiket: {
    fontFamily: theme.fonts.yari,
    fontSize: 12,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    color: colors.ikincilSolgun,
  },
  modalButonlar: {
    flexDirection: "row",
    gap: theme.spacing.sm,
    width: "100%",
    marginTop: theme.spacing.sm,
  },
  modalButon: {
    flex: 1,
    borderRadius: theme.radius.buton,
    paddingVertical: 12,
    alignItems: "center",
    borderWidth: 1.5,
  },
  modalButonYazi: { fontFamily: theme.fonts.kalin, fontSize: 15 },
});