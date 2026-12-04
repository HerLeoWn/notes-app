import { useCallback, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { theme } from "@/theme";
import { api } from "@/services/api";
import { useToast } from "@/shared/toast/ToastContext";
import { onayAl } from "@/shared/onayAl";
import Sayfa from "@/shared/components/Sayfa";
import CiftSutun from "@/shared/components/CiftSutun";
import SinavCizgisi from "@/features/dersler/components/SinavCizgisi";
import DersEkleFormu from "@/features/dersler/components/DersEkleFormu";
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

  // Başarılıysa true döner, formlar buna göre temizlenir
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

  const sinavaDersEkle = (sinavId) => (grup, metin) =>
    islem(() => api.topluDersEkle(sinavId, grup, metin), "Dersler eklendi");

  const serbestDersler = veri.dersler.filter((d) => !d.sinav_id);

  return (
    <Sayfa>
      <Text style={theme.type.baslik}>Derslerim</Text>

      <CiftSutun
        oranSol={3}
        oranSag={2}
        sol={
          <View>
            <View style={styles.bolum}>
              <SinavCizgisi sinavlar={veri.sinavlar} />
            </View>

            <View style={styles.bolum}>
              <Text style={theme.type.altBaslik}>Yeni sınav ekle</Text>
              <View style={styles.kart}>
                <TextInput
                  value={sinavAd}
                  onChangeText={setSinavAd}
                  placeholder="Örn. Anadolu Üniversitesi Sınavı"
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
                <Pressable onPress={sinavEkle} style={[styles.buton, { marginTop: theme.spacing.sm }]}>
                  <Text style={styles.butonYazi}>Sınavı ekle</Text>
                </Pressable>
              </View>
            </View>

            {veri.sinavlar.map((s) => {
              const kalan = sinaviKalanGun(s.tarih);
              const a = aciliyet(kalan);
              const dersler = veri.dersler.filter((d) => d.sinav_id === s.id);
              const gruplar = [...new Set(dersler.map((d) => d.grup))];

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

                  <DersEkleFormu mevcutGruplar={gruplar} onEkle={sinavaDersEkle(s.id)} />

                  {gruplar.map((g) => (
                    <View key={g} style={{ marginTop: theme.spacing.md }}>
                      <Text style={theme.type.etiket}>{g}</Text>
                      {dersler
                        .filter((d) => d.grup === g)
                        .map((d) => (
                          <DersKarti
                            key={d.id}
                            ders={d}
                            onAc={() => router.push(`/dersler/${d.id}`)}
                            onSil={() => dersSil(d)}
                          />
                        ))}
                    </View>
                  ))}
                </View>
              );
            })}
          </View>
        }
        sag={
          <View>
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
              <View style={[styles.kart, styles.satir]}>
                <TextInput
                  value={serbestAd}
                  onChangeText={setSerbestAd}
                  onSubmitEditing={serbestEkle}
                  placeholder="Yeni ders adı"
                  placeholderTextColor={theme.colors.metinSolgun}
                  style={[styles.girdi, { flex: 1, marginTop: 0 }]}
                />
                <Pressable onPress={serbestEkle} style={styles.butonKucuk}>
                  <Text style={styles.butonYazi}>Ekle</Text>
                </Pressable>
              </View>
            </View>
          </View>
        }
      />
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
  kart: {
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    padding: theme.spacing.md,
    marginTop: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  butonKucuk: {
    backgroundColor: theme.colors.vurgu,
    borderRadius: theme.radius.buton,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  butonYazi: { fontFamily: theme.fonts.kalin, fontSize: 15, color: "#FFFFFF" },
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
  sil: { fontFamily: theme.fonts.yari, fontSize: 14, color: theme.colors.vurguCoral, paddingHorizontal: 4 },
});