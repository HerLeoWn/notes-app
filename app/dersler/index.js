import { useCallback, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { theme } from "@/theme";
import { api } from "@/services/api";
import { useToast } from "@/shared/toast/ToastContext";
import { onayAl } from "@/shared/onayAl";
import Sayfa from "@/shared/components/Sayfa";
import { sinaviKalanGun } from "@/features/dersler/utils";

export default function Dersler() {
  const toast = useToast();
  const [veri, setVeri] = useState({ sinavlar: [], dersler: [] });
  const [sinavAd, setSinavAd] = useState("YKS 2027");
  const [sinavTarih, setSinavTarih] = useState("");
  const [serbestAd, setSerbestAd] = useState("");

  const yenile = useCallback(() => {
    api.dersler().then(setVeri).catch((e) => toast(e.message, "hata"));
  }, [toast]);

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

  const sinavEkle = () =>
    islem(() => api.sinavEkle(sinavAd.trim(), sinavTarih.trim() || null), "Sınav eklendi");

  const dersSil = async (d) => {
    if (!(await onayAl(`"${d.ad}" dersi ve içindeki tüm konular silinsin mi?`))) return;
    islem(() => api.dersSil(d.id), "Ders silindi");
  };

  const serbestEkle = () => {
    if (!serbestAd.trim()) return;
    islem(() => api.dersEkle(serbestAd.trim(), "Serbest", null), "Ders eklendi");
    setSerbestAd("");
  };

  const serbestDersler = veri.dersler.filter((d) => !d.sinav_id);

  return (
    <Sayfa>
      <View style={styles.ust}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}>
          <Text style={styles.geri}>← Geri</Text>
        </Pressable>
      </View>

      <Text style={theme.type.baslik}>Derslerim</Text>

      {veri.sinavlar.length === 0 && (
        <View style={styles.bolum}>
          <Text style={theme.type.altBaslik}>Hedef sınav</Text>
          <Text style={[theme.type.govde, styles.soluk]}>
            Sınavı ve tarihini gir. Tarihi ÖSYM takvimine göre yaz, bilmiyorsan boş bırakabilirsin.
          </Text>
          <TextInput
            value={sinavAd}
            onChangeText={setSinavAd}
            placeholder="Sınav adı"
            placeholderTextColor={theme.colors.metinSolgun}
            style={styles.girdi}
          />
          <TextInput
            value={sinavTarih}
            onChangeText={setSinavTarih}
            placeholder="Tarih: YYYY-AA-GG"
            placeholderTextColor={theme.colors.metinSolgun}
            style={[styles.girdi, { marginTop: theme.spacing.sm }]}
          />
          <Pressable onPress={sinavEkle} style={styles.buton}>
            <Text style={styles.butonYazi}>Sınavı ekle</Text>
          </Pressable>
        </View>
      )}

      {veri.sinavlar.map((s) => {
        const kalan = sinaviKalanGun(s.tarih);
        const dersler = veri.dersler.filter((d) => d.sinav_id === s.id);

        return (
          <View key={s.id} style={styles.bolum}>
            <Text style={theme.type.altBaslik}>{s.ad}</Text>
            <Text style={[theme.type.govde, styles.soluk]}>
              {kalan === null
                ? "Tarih girilmedi"
                : kalan >= 0
                ? `${kalan} gün kaldı`
                : "Sınav tarihi geçti"}
            </Text>

            <View style={styles.satirButonlar}>
              {["TYT", "AYT"].map((grup) => (
                <Pressable
                  key={grup}
                  onPress={() => islem(() => api.hazirDersEkle(s.id, grup), `${grup} dersleri eklendi`)}
                  style={styles.ikincilButon}
                >
                  <Text style={styles.ikincilYazi}>{grup} derslerini ekle</Text>
                </Pressable>
              ))}
            </View>

            {["TYT", "AYT"].map((grup) => {
              const liste = dersler.filter((d) => d.grup === grup);
              if (liste.length === 0) return null;
              return (
                <View key={grup} style={{ marginTop: theme.spacing.md }}>
                  <Text style={theme.type.etiket}>{grup}</Text>
                  {liste.map((d) => (
                    <DersKarti key={d.id} ders={d} onAc={() => router.push(`/dersler/${d.id}`)} onSil={() => dersSil(d)} />
                  ))}
                </View>
              );
            })}
          </View>
        );
      })}

      <View style={styles.bolum}>
        <Text style={theme.type.altBaslik}>Serbest dersler</Text>
        {serbestDersler.map((d) => (
          <DersKarti key={d.id} ders={d} onAc={() => router.push(`/dersler/${d.id}`)} onSil={() => dersSil(d)} />
        ))}
        <View style={styles.satir}>
          <TextInput
            value={serbestAd}
            onChangeText={setSerbestAd}
            onSubmitEditing={serbestEkle}
            placeholder="Yeni ders adı"
            placeholderTextColor={theme.colors.metinSolgun}
            style={[styles.girdi, { flex: 1 }]}
          />
          <Pressable onPress={serbestEkle} style={styles.buton}>
            <Text style={styles.butonYazi}>Ekle</Text>
          </Pressable>
        </View>
      </View>
    </Sayfa>
  );
}

function DersKarti({ ders, onAc, onSil }) {
  return (
    <View style={styles.dersKart}>
      <Pressable onPress={onAc} style={{ flex: 1 }}>
        <Text style={styles.dersAd}>{ders.ad}</Text>
        <Text style={styles.dersAlt}>
          {ders.tamam} / {ders.toplam} konu tamamlandı
        </Text>
      </Pressable>
      <Pressable onPress={onSil} hitSlop={10}>
        <Text style={styles.sil}>×</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  ust: { flexDirection: "row", marginBottom: theme.spacing.md },
  geri: { fontFamily: theme.fonts.yari, fontSize: 16, color: theme.colors.metinSolgun },
  bolum: { marginTop: theme.spacing.xl },
  soluk: { color: theme.colors.metinSolgun, marginTop: 4, marginBottom: theme.spacing.sm },
  girdi: {
    fontFamily: theme.fonts.normal,
    fontSize: 16,
    color: theme.colors.ikincil,
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.buton,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    marginTop: theme.spacing.sm,
  },
  satir: { flexDirection: "row", gap: theme.spacing.sm, marginTop: theme.spacing.sm, alignItems: "center" },
  buton: {
    backgroundColor: theme.colors.vurgu,
    borderRadius: theme.radius.buton,
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: "center",
    marginTop: theme.spacing.sm,
  },
  butonYazi: { fontFamily: theme.fonts.kalin, fontSize: 15, color: "#FFFFFF" },
  satirButonlar: { flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.sm, marginTop: theme.spacing.sm },
  ikincilButon: {
    backgroundColor: theme.colors.ikincilYumusak,
    borderRadius: theme.radius.buton,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  ikincilYazi: { fontFamily: theme.fonts.yari, fontSize: 14, color: theme.colors.ikincil },
  dersKart: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.buton,
    padding: theme.spacing.md,
    marginTop: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    gap: theme.spacing.sm,
  },
  dersAd: { fontFamily: theme.fonts.yari, fontSize: 16, color: theme.colors.ikincil },
  dersAlt: { fontFamily: theme.fonts.normal, fontSize: 13, color: theme.colors.metinSolgun, marginTop: 2 },
  sil: { fontSize: 22, color: theme.colors.metinSolgun, paddingHorizontal: 4 },
});