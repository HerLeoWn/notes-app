import { useCallback, useEffect, useRef, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { theme } from "@/theme";
import { api } from "@/services/api";
import { useToast } from "@/shared/toast/ToastContext";
import { onayAl } from "@/shared/onayAl";
import { useKaydet } from "@/shared/kaydet/useKaydet";
import KaydetDurumu from "@/shared/kaydet/KaydetDurumu";
import Tuval from "@/features/tuval/components/Tuval";

export default function TuvalSayfasi() {
  const { id } = useLocalSearchParams();
  const toast = useToast();

  const [not, setNot] = useState(null);
  const [hataVar, setHataVar] = useState(false);
  const [baslik, setBaslik] = useState("");
  const [baslikDuzenle, setBaslikDuzenle] = useState(false);
  const sonTuval = useRef(null);

  const { durum, planla, elle, islem } = useKaydet(async (veri) => {
    try {
      await api.tuvalKaydet(id, veri);
    } catch (e) {
      toast(e.message, "hata");
      throw e;
    }
  });

  useEffect(() => {
    api
      .notGetir(id)
      .then((n) => {
        setNot(n);
        setBaslik(n.baslik);
      })
      .catch((e) => {
        toast(e.message, "hata");
        setHataVar(true);
      });
  }, [id, toast]);

  const tuvalDegisti = useCallback(
    (veri) => {
      sonTuval.current = veri;
      planla(veri);
    },
    [planla]
  );

  const elleKaydet = () => elle(sonTuval.current ?? not?.tuval);

  // Başlık da aynı durum yazısını kullanır
  const baslikKaydet = async () => {
    const temiz = baslik.trim();
    setBaslikDuzenle(false);
    if (!temiz) {
      setBaslik(not.baslik);
      toast("Başlık boş olamaz", "hata");
      return;
    }
    if (temiz === not.baslik) return;
    const ok = await islem(() => api.notGuncelle(id, { baslik: temiz, icerik: not.icerik ?? "" }));
    if (ok) setNot((n) => ({ ...n, baslik: temiz }));
    else setBaslik(not.baslik);
  };

  const sil = async () => {
    if (!(await onayAl("Bu not ve tuvali kalıcı olarak silinsin mi?"))) return;
    try {
      await api.notSil(id);
      toast("Not silindi");
      router.canGoBack() ? router.back() : router.replace("/notlar");
    } catch (e) {
      toast(e.message, "hata");
    }
  };

  const geri = () => (router.canGoBack() ? router.back() : router.replace("/notlar"));

  if (!not) {
    return (
      <View style={styles.bekle}>
        {hataVar ? (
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
        <Pressable onPress={sil} hitSlop={10}>
          <Text style={styles.sil}>Sil</Text>
        </Pressable>
      </View>

      <View style={styles.baslikSatir}>
        <View style={styles.baslikAlan}>
          {baslikDuzenle ? (
            <TextInput
              value={baslik}
              onChangeText={setBaslik}
              onBlur={baslikKaydet}
              onSubmitEditing={baslikKaydet}
              autoFocus
              style={styles.baslikGirdi}
            />
          ) : (
            <Pressable onPress={() => setBaslikDuzenle(true)}>
              <Text style={styles.baslik} numberOfLines={2}>
                {not.baslik}
              </Text>
            </Pressable>
          )}
          <Text style={styles.alt}>
            {not.sahibi ?? "Bilinmeyen"} · {new Date(not.guncelleme).toLocaleDateString("tr-TR")}
          </Text>
        </View>

        <KaydetDurumu durum={durum} onKaydet={elleKaydet} />
      </View>

      <Tuval key={id} ilk={not.tuval} onDegisti={tuvalDegisti} />
    </View>
  );
}

const styles = StyleSheet.create({
  kok: {
    flex: 1,
    backgroundColor: theme.colors.zemin,
    padding: theme.spacing.md,
    paddingTop: theme.spacing.lg,
  },
  bekle: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: theme.colors.zemin },
  hata: { fontFamily: theme.fonts.yari, fontSize: 16, color: theme.colors.vurguCoral },
  ust: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing.md,
  },
  geri: { fontFamily: theme.fonts.yari, fontSize: 16, color: theme.colors.metinSolgun },
  sil: { fontFamily: theme.fonts.yari, fontSize: 16, color: theme.colors.vurguCoral },
  baslikSatir: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  baslikAlan: { flex: 1 },
  baslik: { fontFamily: theme.fonts.kalin, fontSize: 24, lineHeight: 32, color: theme.colors.ikincil },
  baslikGirdi: {
    fontFamily: theme.fonts.kalin,
    fontSize: 24,
    color: theme.colors.ikincil,
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.vurgu,
  },
  alt: { fontFamily: theme.fonts.normal, fontSize: 13, color: theme.colors.metinSolgun, marginTop: 4 },
});