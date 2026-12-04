import { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, StyleSheet, Animated, Platform, useColorScheme } from "react-native";
import { theme, temayiSec } from "@/theme";
import { CALISMA_MS, MOLA_MS, DONGU_MS, durumHesapla } from "@/features/calisma/pomodoro";

const yerel = Platform.OS !== "web";

const sureYazi = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

const FAZ_ETIKET = { calisma: "Odaklan", mola: "Dinlen" };
const FAZ_IKONU = { calisma: "🎯", mola: "☕" };

export default function TuvalPomodoro({ baslangic, onKapat, kapali, onAc, konum = "sag-alt" }) {
  const renkSemasi = useColorScheme();
  const colors = temayiSec(renkSemasi === "dark");
  const [simdi, setSimdi] = useState(Date.now());
  const [acik, setAcik] = useState(!kapali);
  const [genisletilmis, setGenisletilmis] = useState(false);
  const opakRef = useRef(new Animated.Value(0)).current;
  const yuvarlakRef = useRef(new Animated.Value(0)).current;

  // Periyodik güncelleme (her saniye)
  useEffect(() => {
    const t = setInterval(() => setSimdi(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Animasyonlar
  useEffect(() => {
    if (acik) {
      Animated.timing(opakRef, { toValue: 1, duration: 250, useNativeDriver: yerel }).start();
      Animated.timing(yuvarlakRef, { toValue: 1, duration: 300, useNativeDriver: yerel }).start();
    } else {
      Animated.timing(opakRef, { toValue: 0, duration: 200, useNativeDriver: yerel }).start();
      Animated.timing(yuvarlakRef, { toValue: 0, duration: 200, useNativeDriver: yerel }).start();
    }
  }, [acik]);

  if (!baslangic) {
    // Pomodoro henüz başlatılmamış - sadece başlat butonu göster
    return (
      <Animated.View
        style={[
          styles.kapsayici,
          { opacity: opakRef },
          konumYerlesim[konum],
        ]}
      >
        <Pressable onPress={onAc} style={styles.baslatButon}>
          <Animated.View
            style={[
              styles.yuvarlakIc,
              {
                transform: [{ scale: yuvarlakRef.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }],
              },
            ]}
          >
            <Text style={styles.baslatIk}>🍅</Text>
          </Animated.View>
          <Text style={styles.baslatYazi}>Pomodoro Başlat</Text>
        </Pressable>
      </Animated.View>
    );
  }

  const f = durumHesapla(baslangic, simdi);
  const isMola = f.mola;
  const fazRenk = isMola ? colors.pomodoroMola : colors.pomodoroCalisma;
  const fazRenkYumusak = isMola ? colors.pomodoroMolaYumusak : colors.pomodoroCalismaYumusak;
  const ilerleme = isMola ? (MOLA_MS - f.kalan) / MOLA_MS : (CALISMA_MS - f.kalan) / CALISMA_MS;

  const icerik = genisletilmis ? (
    <View style={styles.genisIcerik}>
      <View style={styles.ustSatir}>
        <View style={[styles.fazRozeti, { backgroundColor: fazRenkYumusak }]}>
          <Text style={[styles.fazRozetiYazi, { color: fazRenk }]}>{FAZ_IKONU[f.faz]} {FAZ_ETIKET[f.faz]}</Text>
        </View>
        <Pressable onPress={() => setGenisletilmis(false)} hitSlop={8} style={styles.kucultBtn}>
          <Text style={styles.kucultYazi}>−</Text>
        </Pressable>
      </View>
      <Text style={[styles.sayac, { color: colors.ikincil }]}>{sureYazi(f.kalan)}</Text>
      <View style={styles.ilerlemeCizgi}>
        <Animated.View
          style={[
            styles.ilerlemeDolu,
            { backgroundColor: fazRenk, width: `${Math.min(ilerleme, 1) * 100}%` },
          ]}
        />
      </View>
      <View style={styles.altSatir}>
        <Text style={[styles.donguBilgi, { color: colors.ikincilSolgun }]}>
          Tur {f.dongu + 1} · {isMola ? "Mola bitince çalışma başlar" : "Çalışma bitince mola başlar"}
        </Text>
        <Pressable onPress={onKapat} style={[styles.kapatBtn, { backgroundColor: colors.vurguCoralYumusak }]}>
          <Text style={[styles.kapatBtnYazi, { color: colors.vurguCoral }]}>Durdur</Text>
        </Pressable>
      </View>
    </View>
  ) : (
    <View style={styles.darIcerik}>
      <Animated.View
        style={[
          styles.yuvarlakIcerik,
          {
            transform: [{ scale: yuvarlakRef.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }],
          },
        ]}
      >
        <View style={styles.yuvarlakOrta}>
          <Text style={[styles.sayacKucuk, { color: colors.ikincil }]}>{sureYazi(f.kalan)}</Text>
        </View>
        <Animated.View
          style={[
            styles.yuvarlakHalkasi,
            { borderColor: fazRenk },
          ]}
        />
      </Animated.View>
      <Pressable onPress={() => setGenisletilmis(true)} hitSlop={10} style={styles.genisletBtn}>
        <Text style={styles.genisletYazi}>+</Text>
      </Pressable>
    </View>
  );

  return (
    <Animated.View
      style={[
        styles.kapsayici,
        { opacity: opakRef },
        konumYerlesim[konum],
      ]}
    >
      <Pressable onPress={onKapat} style={styles.arkaplanKapat} />
      <View style={[styles.kart, { backgroundColor: colors.kart, borderColor: fazRenk }]}>{icerik}</View>
    </Animated.View>
  );
}

const konumYerlesim = {
  "sag-alt": { position: "absolute", right: 16, bottom: 100 },
  "sol-alt": { position: "absolute", left: 16, bottom: 100 },
  "sag-ust": { position: "absolute", right: 16, top: 16 },
  "sol-ust": { position: "absolute", left: 16, top: 16 },
};

const styles = StyleSheet.create({
  kapsayici: { zIndex: 60 },
  arkaplanKapat: { ...StyleSheet.absoluteFillObject },

  // Başlat durumu
  baslatButon: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#0D9488",
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 16,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  yuvarlakIc: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.2)" },
  baslatIk: { fontSize: 16 },
  baslatYazi: { fontFamily: theme.fonts.kalin, fontSize: 14, color: "#FFFFFF" },

  // Kart
  kart: {
    borderRadius: 20,
    borderWidth: 2,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },

  // Dar (yüvarlak) mod
  darIcerik: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 8 },
  yuvarlakIcerik: { position: "relative", width: 56, height: 56 },
  yuvarlakOrta: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
  sayacKucuk: { fontFamily: theme.fonts.kalin, fontSize: 14 },
  yuvarlakHalkasi: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 28,
    borderWidth: 3,
    borderStyle: "solid",
  },
  genisletBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: "#F1F0EB", alignItems: "center", justifyContent: "center" },
  genisletYazi: { fontFamily: theme.fonts.kalin, fontSize: 18, color: "#8A919E" },

  // Genişletilmiş mod
  genisIcerik: { padding: 14, minWidth: 200 },
  ustSatir: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  fazRozeti: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  fazRozetiYazi: { fontFamily: theme.fonts.yari, fontSize: 11 },
  kucultBtn: { width: 24, height: 24, borderRadius: 12, backgroundColor: "#F1F0EB", alignItems: "center", justifyContent: "center" },
  kucultYazi: { fontFamily: theme.fonts.kalin, fontSize: 16, color: "#8A919E", lineHeight: 16 },
  sayac: { fontFamily: theme.fonts.kalin, fontSize: 36, textAlign: "center", marginVertical: 4 },
  ilerlemeCizgi: { height: 4, borderRadius: 2, backgroundColor: "#E1E0DD", overflow: "hidden", marginVertical: 8 },
  ilerlemeDolu: { height: "100%", borderRadius: 2 },
  altSatir: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4 },
  donguBilgi: { fontFamily: theme.fonts.normal, fontSize: 11 },
  kapatBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999 },
  kapatBtnYazi: { fontFamily: theme.fonts.yari, fontSize: 11 },
});