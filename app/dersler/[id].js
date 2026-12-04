import { useCallback, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { router, useLocalSearchParams, useFocusEffect } from "expo-router";
import { theme } from "@/theme";
import { api } from "@/services/api";
import { useToast } from "@/shared/toast/ToastContext";
import { onayAl } from "@/shared/onayAl";
import Sayfa from "@/shared/components/Sayfa";
import KonuAgaci from "@/features/dersler/components/KonuAgaci";
import { konuAgaci } from "@/features/dersler/utils";

export default function DersDetay() {
  const { id } = useLocalSearchParams();
  const toast = useToast();
  const [ders, setDers] = useState(null);
  const [konular, setKonular] = useState([]);
  const [yeniKonu, setYeniKonu] = useState("");

  const yenile = useCallback(async () => {
    try {
      const [d, k] = await Promise.all([api.dersler(), api.konular(id)]);
      setDers(d.dersler.find((x) => String(x.id) === String(id)) ?? null);
      setKonular(k);
    } catch (e) {
      toast(e.message, "hata");
    }
  }, [id, toast]);

  useFocusEffect(
    useCallback(() => {
      yenile();
    }, [yenile])
  );

  const islem = async (fn, basari) => {
    try {
      await fn();
      if (basari) toast(basari);
      yenile();
    } catch (e) {
      toast(e.message, "hata");
    }
  };

  const eylemler = {
    onHata: (mesaj) => toast(mesaj, "hata"),
    onAltEkle: (ustId, ad) => islem(() => api.konuEkle(id, ustId, ad)),
    onDurum: (konuId, tamamlandi) => islem(() => api.konuGuncelle(konuId, { tamamlandi })),
    onSil: async (konu) => {
      if (!(await onayAl(`"${konu.ad}" silinsin mi? Alt konuları da silinir.`))) return;
      islem(() => api.konuSil(konu.id), "Konu silindi");
    },
    onCalis: (konu) => islem(() => api.gorevEkle(konu.ad, konu.id), "Bugünün görevlerine eklendi"),
  };

  const kokEkle = () => {
    if (!yeniKonu.trim()) return;
    eylemler.onAltEkle(null, yeniKonu.trim());
    setYeniKonu("");
  };

  const geri = () => (router.canGoBack() ? router.back() : router.replace("/dersler"));

  return (
    <Sayfa>
      <View style={styles.ust}>
        <Pressable onPress={geri}>
          <Text style={styles.geri}>← Derslerim</Text>
        </Pressable>
      </View>

      <Text style={theme.type.baslik}>{ders?.ad ?? "Ders bulunamadı"}</Text>
      {ders && (
        <Text style={[theme.type.govde, styles.soluk]}>
          {ders.tamam} / {ders.toplam} konu tamamlandı
        </Text>
      )}

      <View style={styles.satir}>
        <TextInput
          value={yeniKonu}
          onChangeText={setYeniKonu}
          onSubmitEditing={kokEkle}
          placeholder="Yeni konu ekle"
          placeholderTextColor={theme.colors.metinSolgun}
          style={styles.girdi}
        />
        <Pressable onPress={kokEkle} style={styles.buton}>
          <Text style={styles.butonYazi}>Ekle</Text>
        </Pressable>
      </View>

      <View style={styles.bolum}>
        {konular.length === 0 ? (
          <Text style={[theme.type.govde, styles.soluk]}>
            Henüz konu yok. Yukarıdan ilk konunu ekle, sonra her konunun altına alt konular açabilirsin.
          </Text>
        ) : (
          <KonuAgaci agac={konuAgaci(konular)} eylemler={eylemler} />
        )}
      </View>
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  ust: { flexDirection: "row", marginBottom: theme.spacing.md },
  geri: { fontFamily: theme.fonts.yari, fontSize: 16, color: theme.colors.metinSolgun },
  soluk: { color: theme.colors.metinSolgun, marginTop: 4 },
  satir: { flexDirection: "row", gap: theme.spacing.sm, marginTop: theme.spacing.md, alignItems: "center" },
  girdi: {
    flex: 1,
    fontFamily: theme.fonts.normal,
    fontSize: 16,
    color: theme.colors.ikincil,
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.buton,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  buton: {
    backgroundColor: theme.colors.vurgu,
    borderRadius: theme.radius.buton,
    paddingVertical: 13,
    paddingHorizontal: 18,
  },
  butonYazi: { fontFamily: theme.fonts.kalin, fontSize: 15, color: "#FFFFFF" },
  bolum: { marginTop: theme.spacing.lg, paddingBottom: theme.spacing.xl },
});