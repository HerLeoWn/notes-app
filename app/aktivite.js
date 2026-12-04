import { useCallback, useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { theme } from "@/theme";
import { api } from "@/services/api";
import { useToast } from "@/shared/toast/ToastContext";
import { onayAl } from "@/shared/onayAl";
import Sayfa from "@/shared/components/Sayfa";
import CalismaKarti from "@/features/calisma/components/CalismaKarti";
import { useCalismaCtx } from "@/features/calisma/CalismaContext";
import HareketAkisi from "@/features/ana-ekran/components/HareketAkisi";

const gunYazi = (iso) => new Date(iso).toLocaleDateString("tr-TR", { day: "2-digit", month: "short" });
const saatYazi = (iso) =>
  new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });

export default function Aktivite() {
  const toast = useToast();
  const calisma = useCalismaCtx();
  const [gecmis, setGecmis] = useState([]);
  const [kisisel, setKisisel] = useState([]);
  const [hareketler, setHareketler] = useState([]);

  const yenile = useCallback(() => {
    Promise.all([api.calismaGecmis(), api.calismaKisisel(), api.hareketler()])
      .then(([g, k, h]) => {
        setGecmis(g);
        setKisisel(k);
        setHareketler(h);
      })
      .catch((e) => toast(e.message, "hata"));
  }, [toast]);

  useFocusEffect(
    useCallback(() => {
      yenile();
    }, [yenile])
  );

  // Ortak panel kapanınca geçmiş yeniden çekilsin
  useEffect(() => {
    if (!calisma?.panelOdaId) yenile();
  }, [calisma?.panelOdaId, yenile]);

  const hareketSil = async (id) => {
    try {
      await api.hareketSil(id);
    } catch (e) {
      toast(e.message, "hata");
    }
    yenile();
  };

  const hareketleriTemizle = async () => {
    if (!(await onayAl("Tüm son hareketler silinsin mi?"))) return;
    try {
      await api.hareketleriTemizle();
      toast("Hareketler temizlendi");
    } catch (e) {
      toast(e.message, "hata");
    }
    yenile();
  };

  // Kişisel çalışmayı güne göre gruplar
  const gunlere = kisisel.reduce((acc, o) => {
    const g = gunYazi(o.zaman);
    if (!acc[g]) acc[g] = [];
    acc[g].push(o);
    return acc;
  }, {});

  return (
    <Sayfa>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
        style={styles.geriButon}
      >
        <Text style={styles.geri}>← Geri</Text>
      </Pressable>

      <Text style={theme.type.baslik}>Aktivite</Text>

      <View style={styles.bolum}>
        <Text style={theme.type.etiket}>Birlikte çalış</Text>
        {calisma && (
          <CalismaKarti
            durum={calisma.durum}
            benimBitirdi={calisma.benimBitirdi}
            onBaslat={calisma.baslat}
            onKatil={calisma.katil}
            onBitir={calisma.bitir}
          />
        )}
      </View>

      <View style={styles.bolum}>
        <Text style={theme.type.etiket}>Ortak geçmiş</Text>
        {gecmis.length === 0 ? (
          <Text style={styles.bos}>Henüz tamamlanmış bir birlikte çalışma yok.</Text>
        ) : (
          gecmis.map((o) => (
            <View key={o.id} style={styles.kart}>
              <Text style={styles.kartBaslik}>
                {gunYazi(o.baslangic)} · {saatYazi(o.baslangic)} – {saatYazi(o.bitis)}
              </Text>
              {o.kisiler.map((k) => (
                <Text key={k.kullanici_id} style={styles.satir}>
                  {k.ad}: {k.konu} konu · {k.notsayisi} özet
                </Text>
              ))}
            </View>
          ))
        )}
      </View>

      <View style={styles.bolum}>
        <Text style={theme.type.etiket}>Benim çalışmam</Text>
        {kisisel.length === 0 ? (
          <Text style={styles.bos}>Henüz kişisel bir kayıt yok.</Text>
        ) : (
          Object.entries(gunlere).map(([gun, liste]) => (
            <View key={gun} style={styles.kart}>
              <Text style={styles.kartBaslik}>{gun}</Text>
              {liste.map((o) => (
                <Text key={o.id} style={styles.satir}>
                  {o.tip === "konu"
                    ? `${o.ders} · ${o.konu} tamamlandı`
                    : `${o.not_baslik ?? "Not"} notu eklendi`}
                </Text>
              ))}
            </View>
          ))
        )}
      </View>

      <View style={styles.bolum}>
        <Text style={theme.type.altBaslik}>Son hareketler</Text>
        <HareketAkisi
          hareketler={hareketler}
          onSil={hareketSil}
          onTumunuTemizle={hareketleriTemizle}
        />
      </View>
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  geriButon: { alignSelf: "flex-start", marginBottom: theme.spacing.md },
  geri: { fontFamily: theme.fonts.yari, fontSize: 16, color: theme.colors.metinSolgun },
  bolum: { marginTop: theme.spacing.xl, gap: theme.spacing.sm },
  bos: { fontFamily: theme.fonts.normal, fontSize: 15, color: theme.colors.metinSolgun },
  kart: {
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.buton,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    gap: 4,
  },
  kartBaslik: { fontFamily: theme.fonts.kalin, fontSize: 14, color: theme.colors.ikincil },
  satir: { fontFamily: theme.fonts.normal, fontSize: 14, color: theme.colors.metinSolgun },
});