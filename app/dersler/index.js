import { useCallback, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { theme } from "@/theme";
import { api } from "@/services/api";
import { useToast } from "@/shared/toast/ToastContext";
import { onayAl } from "@/shared/onayAl";
import Sayfa from "@/shared/components/Sayfa";
import SinavCizgisi from "@/features/dersler/components/SinavCizgisi";
import { sinaviKalanGun, aciliyet } from "@/features/dersler/utils";

export default function Dersler() {
  const toast = useToast();
  const [veri, setVeri] = useState({ sinavlar: [], dersler: [] });
  const [sinavAd, setSinavAd] = useState("");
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

  // Başarılıysa true döner, form temizlemesi buna göre yapılır
  const islem = async (fn, basari) => {
    try {
      await fn();
      if (basari) toast(basari);
      yenile();
      return true;
    } catch (e) {
      toast(e.message, "hata");
      return false;
    }
  };

  const sinavEkle = async () => {
    if (!sinavAd.trim()) return toast("Sınav adı yaz", "hata");
    const ok = await islem(
      () => api.sinavEkle(sinavAd.trim(), sinavTarih.trim() || null),
      "Sınav eklendi"
    );
    if (ok) {
      setSinavAd("");
      setSinavTarih("");
    }
  };

  const sinavSil = async (s) => {
    if (!(await onayAl(`"${s.ad}" sınavı ve içindeki dersler silinsin mi?`))) return;
    islem(() => api.sinavSil(s.id), "Sınav silindi");
  };

  const dersSil = async (d) => {
    if (!(await onayAl(`"${d.ad}" dersi ve içindeki tüm konular silinsin mi?`))) return;
    islem(() => api.dersSil(d.id), "Ders silindi");
  };

  const serbestEkle = async () => {
    if (!serbestAd.trim()) return;
    const ok = await islem(() => api.dersEkle(serbestAd.trim(), "Serbest", null), "Ders eklendi");
    if (ok) setSerbestAd("");
  };

  const geri = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const serbestDersler = veri.dersler.filter((d) => !d.sinav_id);

  return (
    <Sayfa>
      <Pressable onPress={geri} style={styles.geriButon}>
        <Text style={styles.geri}>← Geri</Text>
      </Pressable>

      <Text style={theme.type.baslik}>Derslerim</Text>

      <View style={styles.bolum}>
        <SinavCizgisi sinavlar={veri.sinavlar} />
      </View>

      <View style={styles.bolum}>
        <Text style={theme.type.altBaslik}>Yeni sınav ekle</Text>
        <TextInput
          value={sinavAd}
          onChangeText={setSinavAd}
          placeholder="Örn. YKS 2027"
          placeholderTextColor={theme.colors.metinSolgun}
          style={styles.girdi}
        />
        <TextInput
          value={sinavTarih}
          onChangeText={setSinavTarih}
          placeholder="Tarih: 2027-06-20 (bilmiyorsan boş bırak)"
          placeholderTextColor={theme.colors.metinSolgun}
          style={[styles.girdi, { marginTop: theme.spacing.sm }]}
        />
        <Pressable onPress={sinavEkle} style={styles.buton}>
          <Text style={styles.butonYazi}>Sınavı ekle</Text>
        </Pressable>
      </View>

      {veri.sinavlar.map((s) => {
        const kalan = sinaviKalanGun(s.tarih);
        const a = aciliyet(kalan);
        const dersler = veri.dersler.filter((d) => d.sinav_id === s.id);

        const kalanYazi =
          kalan === null
            ? "Tarih girilmedi"
            : kalan < 0
            ? "Sınav tarihi geçti"
            : kalan === 0
            ? "Bugün"
            : `${kalan} gün kaldı`;

        return (
          <View key={s.id} style={styles.bolum}>
            <View style={styles.sinavBaslik}>
              <View style={{ flex: 1 }}>
                <Text style={theme.type.altBaslik}>{s.ad}</Text>
                <Text style={[styles.soluk, a === "acil" && styles.acilYazi]}>{kalanYazi}</Text>
              </View>
              <Pressable onPress={() => sinavSil(s)} hitSlop={10}>
                <Text style={styles.sil}>Sil</Text>
              </Pressable>
            </View>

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
                    <DersKarti
                      key={d.id}
                      ders={d}
                      onAc={() => router.push(`/dersler/${d.id}`)}
                      onSil={() => dersSil(d)}
                    />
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
          <DersKarti
            key={d.id}
            ders={d}
            onAc={() => router.push(`/dersler/${d.id}`)}
            onSil={() => dersSil(d)}
          />
        ))}
        <View style={styles.satir}>
          <TextInput
            value={serbestAd}
            onChangeText={setSerbestAd}
            onSubmitEditing={serbestEkle}
            placeholder="Yeni ders adı"
            placeholderTextColor={theme.colors.metinSolgun}
            style={[styles.girdi, { flex: 1, marginTop: 0 }]}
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
  geriButon: { alignSelf: "flex-start", marginBottom: theme.spacing.md },
  geri: { fontFamily: theme.fonts.yari, fontSize: 16, color: theme.colors.metinSolgun },
  bolum: { marginTop: theme.spacing.xl },
  soluk: { fontFamily: theme.fonts.normal, fontSize: 15, color: theme.colors.metinSolgun, marginTop: 2 },
  acilYazi: { color: theme.colors.vurgu, fontFamily: theme.fonts.yari },
  sinavBaslik: { flexDirection: "row", alignItems: "center", gap: theme.spacing.sm },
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
  sil: { fontFamily: theme.fonts.yari, fontSize: 14, color: "#D9423A", paddingHorizontal: 4 },
});