import { useCallback, useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { theme } from "@/theme";
import { api } from "@/services/api";
import { useToast } from "@/shared/toast/ToastContext";
import Tuval from "@/features/tuval/components/Tuval";

const durumYazi = {
  hazir: "",
  kaydediliyor: "Kaydediliyor…",
  kaydedildi: "Kaydedildi",
  hata: "Kaydedilemedi",
};

export default function TuvalSayfasi() {
  const { id } = useLocalSearchParams();
  const toast = useToast();
  const [not, setNot] = useState(null);
  const [durum, setDurum] = useState("yukleniyor");

  useEffect(() => {
    api
      .notGetir(id)
      .then((n) => {
        setNot(n);
        setDurum("hazir");
      })
      .catch((e) => {
        toast(e.message, "hata");
        setDurum("hata");
      });
  }, [id, toast]);

  const kaydet = useCallback(
    async (veri) => {
      setDurum("kaydediliyor");
      try {
        await api.tuvalKaydet(id, veri);
        setDurum("kaydedildi");
      } catch (e) {
        setDurum("hata");
        toast(e.message, "hata");
      }
    },
    [id, toast]
  );

  const geri = () => (router.canGoBack() ? router.back() : router.replace("/notlar"));

  if (!not) {
    return (
      <View style={styles.bekle}>
        {durum === "hata" ? (
          <Text style={styles.hata}>Not yüklenemedi.</Text>
        ) : (
          <ActivityIndicator color={theme.colors.vurgu} />
        )}
      </View>
    );
  }

  return (
    <View style={styles.kok}>
      <View style={styles.ust}>
        <Pressable onPress={geri} hitSlop={10}>
          <Text style={styles.geri}>← Geri</Text>
        </Pressable>
        <View style={styles.baslikAlan}>
          <Text style={theme.type.altBaslik} numberOfLines={1}>
            {not.baslik}
          </Text>
          <Text style={[styles.durum, durum === "hata" && styles.hataYazi]}>{durumYazi[durum]}</Text>
        </View>
      </View>

      <Tuval key={id} ilk={not.tuval} onKaydet={kaydet} />
    </View>
  );
}

const styles = StyleSheet.create({
  kok: { flex: 1, backgroundColor: theme.colors.zemin, padding: theme.spacing.md, paddingTop: theme.spacing.lg },
  bekle: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: theme.colors.zemin },
  hata: { fontFamily: theme.fonts.yari, fontSize: 16, color: "#D9423A" },
  ust: { flexDirection: "row", alignItems: "center", marginBottom: theme.spacing.sm, gap: theme.spacing.md },
  geri: { fontFamily: theme.fonts.yari, fontSize: 16, color: theme.colors.metinSolgun },
  baslikAlan: { flex: 1 },
  durum: { fontFamily: theme.fonts.normal, fontSize: 12, color: theme.colors.metinSolgun, marginTop: 2 },
  hataYazi: { color: "#D9423A" },
});