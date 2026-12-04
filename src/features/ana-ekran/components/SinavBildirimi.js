import { useEffect, useRef, useState } from "react";
import { Animated, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { theme } from "@/theme";
import { yerelTarih } from "@/features/dersler/utils";

const ANAHTAR = "notes.sinavBildirimi";
const yerelSurucu = Platform.OS !== "web";

export const bildirimKey = (b) => `${b.sinav.id}:${yerelTarih()}`;

export const bildirimMetni = (b) =>
  b.kalan === 0 ? `${b.sinav.ad} bugün!` : `${b.sinav.ad}'ye ${b.kalan} gün kaldı`;

export async function bildirimKapali(b) {
  return (await AsyncStorage.getItem(ANAHTAR)) === bildirimKey(b);
}

export async function bildirimKapat(b) {
  await AsyncStorage.setItem(ANAHTAR, bildirimKey(b));
}

export default function SinavBildirimi({ bildirim }) {
  const [kapali, setKapali] = useState(true);
  const olcek = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!bildirim) return;
    bildirimKapali(bildirim).then(setKapali);
  }, [bildirim]);

  // Acil bildirim hafifçe nabız gibi atar
  useEffect(() => {
    if (!bildirim || bildirim.aciliyet !== "acil" || kapali) return;
    const dongu = Animated.loop(
      Animated.sequence([
        Animated.timing(olcek, { toValue: 1.03, duration: 700, useNativeDriver: yerelSurucu }),
        Animated.timing(olcek, { toValue: 1, duration: 700, useNativeDriver: yerelSurucu }),
      ])
    );
    dongu.start();
    return () => dongu.stop();
  }, [bildirim, kapali, olcek]);

  if (!bildirim || kapali) return null;

  const acil = bildirim.aciliyet === "acil";

  const kapat = async () => {
    await bildirimKapat(bildirim);
    setKapali(true);
  };

  return (
    <Animated.View
      style={[styles.kart, acil ? styles.acil : styles.yakin, { transform: [{ scale: olcek }] }]}
    >
      <View style={styles.metinAlan}>
        <Text style={[styles.baslik, acil && styles.beyaz]}>
          {acil ? "Sınav çok yakın" : "Sınav yaklaşıyor"}
        </Text>
        <Text style={[styles.metin, acil && styles.beyaz]}>{bildirimMetni(bildirim)}</Text>
      </View>
      <Pressable onPress={kapat} hitSlop={10}>
        <Text style={[styles.kapat, acil && styles.beyaz]}>Kapat</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  kart: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: theme.radius.kart,
    padding: theme.spacing.md,
    marginTop: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  acil: {
    backgroundColor: theme.colors.vurgu,
    shadowColor: theme.colors.vurgu,
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  yakin: { backgroundColor: theme.colors.ikincilYumusak },
  metinAlan: { flex: 1 },
  baslik: { fontFamily: theme.fonts.kalin, fontSize: 14, color: theme.colors.ikincil },
  metin: { fontFamily: theme.fonts.yari, fontSize: 17, color: theme.colors.ikincil, marginTop: 2 },
  kapat: { fontFamily: theme.fonts.yari, fontSize: 14, color: theme.colors.metinSolgun },
  beyaz: { color: "#FFFFFF" },
});