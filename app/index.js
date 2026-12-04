import { useCallback, useEffect, useMemo, useState } from "react";
import { Text, StyleSheet, View, Pressable } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { theme } from "@/theme";
import { api } from "@/services/api";
import { useKullanici } from "@/shared/kullanici/KullaniciContext";
import { useToast } from "@/shared/toast/ToastContext";
import { onayAl } from "@/shared/onayAl";
import Sayfa from "@/shared/components/Sayfa";
import MotivasyonSatiri from "@/features/ana-ekran/components/MotivasyonSatiri";
import GorevListesi from "@/features/ana-ekran/components/GorevListesi";
import IlerlemeCubugu from "@/features/ana-ekran/components/IlerlemeCubugu";
import SinavGeriSayim from "@/features/ana-ekran/components/SinavGeriSayim";
import TekrarListesi from "@/features/ana-ekran/components/TekrarListesi";
import SinavBildirimi, {
  bildirimKey,
  bildirimKapali,
  bildirimMetni,
} from "@/features/ana-ekran/components/SinavBildirimi";
import { sinavBildirimi, aciliyet } from "@/features/dersler/utils";
import { selamlama } from "@/features/ana-ekran/selamlama";

const oturumdaGosterilen = new Set();

export default function AnaEkran() {
  const { kullanici, cikisYap } = useKullanici();
  const toast = useToast();

  const [motivasyon, setMotivasyon] = useState(null);
  const [motivasyonHatasi, setMotivasyonHatasi] = useState(false);
  const [gorevler, setGorevler] = useState([]);
  const [tekrarlar, setTekrarlar] = useState([]);
  const [sinavlar, setSinavlar] = useState([]);
  const [uyari, setUyari] = useState("");

  const bildirim = useMemo(() => sinavBildirimi(sinavlar), [sinavlar]);

  useEffect(() => {
    api.motivasyonBugun().then(setMotivasyon).catch(() => setMotivasyonHatasi(true));
  }, []);

  const yenile = useCallback(async () => {
    try {
      const [g, t, d] = await Promise.all([api.gorevler(), api.tekrarlar(), api.dersler()]);
      setGorevler(g);
      setTekrarlar(t);
      setSinavlar(d.sinavlar);
      setUyari("");
    } catch (e) {
      setUyari(e.message);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      yenile();
    }, [yenile])
  );

  // Sınav yaklaşınca bir kez toast
  useEffect(() => {
    if (!bildirim) return;
    const anahtar = bildirimKey(bildirim);
    if (oturumdaGosterilen.has(anahtar)) return;
    bildirimKapali(bildirim).then((kapali) => {
      if (kapali) return;
      oturumdaGosterilen.add(anahtar);
      toast(bildirimMetni(bildirim), aciliyet(bildirim.kalan) === "acil" ? "uyari" : "basari");
    });
  }, [bildirim, toast]);

  const ilerleme = useMemo(
    () => ({ toplam: gorevler.length, tamam: gorevler.filter((g) => g.tamamlandi).length }),
    [gorevler]
  );

  const gorevEkle = async (baslik) => {
    try {
      await api.gorevEkle(baslik);
      toast("Görev eklendi");
    } catch (e) {
      toast(e.message, "hata");
    }
    yenile();
  };

  const gorevDurum = async (id, tamamlandi) => {
    try {
      await api.gorevDurumu(id, tamamlandi);
      if (tamamlandi) toast("Güzel, bir adım daha!");
    } catch (e) {
      toast(e.message, "hata");
    }
    yenile();
  };

  const gorevSil = async (id) => {
    if (!(await onayAl("Bu görev silinsin mi?"))) return;
    try {
      await api.gorevSil(id);
      toast("Görev silindi");
    } catch (e) {
      toast(e.message, "hata");
    }
    yenile();
  };

  const tekrarTamam = async (id) => {
    try {
      await api.tekrarTamam(id, true);
      toast("Tekrar tamamlandı");
    } catch (e) {
      toast(e.message, "hata");
    }
    yenile();
  };

  if (!kullanici) return null;

  return (
    <Sayfa>
      <View style={styles.ust}>
        <Text style={theme.type.etiket}>
          {selamlama()} {kullanici.ad}
        </Text>
        <Pressable onPress={cikisYap} hitSlop={12}>
          <Text style={styles.cikis}>Çıkış</Text>
        </Pressable>
      </View>

      <Text style={[theme.type.baslik, styles.ustBosluk]}>Bugün ne üzerinde çalışalım?</Text>

      <MotivasyonSatiri metin={motivasyon?.metin} hata={motivasyonHatasi} />

      {!!uyari && <Text style={styles.uyari}>{uyari}</Text>}

      <SinavBildirimi bildirim={bildirim} />
      <SinavGeriSayim sinavlar={sinavlar} />

      <View style={styles.bolum}>
        <Text style={theme.type.altBaslik}>Bugünkü görevler</Text>
        {ilerleme.toplam > 0 && <IlerlemeCubugu tamam={ilerleme.tamam} toplam={ilerleme.toplam} />}
        <GorevListesi
          gorevler={gorevler}
          onEkle={gorevEkle}
          onDurum={gorevDurum}
          onSil={gorevSil}
        />
      </View>

      <View style={styles.bolum}>
        <Text style={theme.type.altBaslik}>Bugünkü tekrarlar</Text>
        <TekrarListesi
          tekrarlar={tekrarlar}
          onTamam={tekrarTamam}
          onBosTikla={() => router.push("/dersler")}
        />
      </View>
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  ust: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cikis: { fontFamily: theme.fonts.yari, fontSize: 14, color: theme.colors.metinSolgun },
  ustBosluk: { marginTop: 6 },
  bolum: { marginTop: theme.spacing.xl },
  uyari: {
    fontFamily: theme.fonts.normal,
    fontSize: 14,
    color: "#D9423A",
    marginTop: theme.spacing.sm,
  },
});