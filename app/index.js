import { useCallback, useEffect, useMemo, useState } from "react";
import { Text, StyleSheet, View, Pressable, useWindowDimensions } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { theme } from "@/theme";
import { api } from "@/services/api";
import { useKullanici } from "@/shared/kullanici/KullaniciContext";
import { useToast } from "@/shared/toast/ToastContext";
import { onayAl } from "@/shared/onayAl";
import Sayfa from "@/shared/components/Sayfa";
import MotivasyonKarti from "@/features/ana-ekran/components/MotivasyonKarti";
import NotEkleButonu from "@/features/ana-ekran/components/NotEkleButonu";
import GorevListesi from "@/features/ana-ekran/components/GorevListesi";
import HareketAkisi from "@/features/ana-ekran/components/HareketAkisi";
import IlerlemeCubugu from "@/features/ana-ekran/components/IlerlemeCubugu";
import SinavGeriSayim from "@/features/ana-ekran/components/SinavGeriSayim";
import SinavBildirimi, {
  bildirimKey,
  bildirimKapali,
  bildirimMetni,
} from "@/features/ana-ekran/components/SinavBildirimi";
import { sinavBildirimi, aciliyet } from "@/features/dersler/utils";
import { selamlama } from "@/features/ana-ekran/selamlama";
import TekrarListesi from "@/features/ana-ekran/components/TekrarListesi";
import BirlikteCalisma from "@/features/ana-ekran/components/BirlikteCalisma";

const oturumdaGosterilen = new Set();

export default function AnaEkran() {
  const { width } = useWindowDimensions();
  const genis = width >= 900;
  const { kullanici, cikisYap } = useKullanici();
  const toast = useToast();

  const [motivasyon, setMotivasyon] = useState(null);
  const [motivasyonHatasi, setMotivasyonHatasi] = useState(false);
  const [notlar, setNotlar] = useState([]);
  const [gorevler, setGorevler] = useState([]);
  const [hareketler, setHareketler] = useState([]);
  const [sinavlar, setSinavlar] = useState([]);
  const [uyari, setUyari] = useState("");
  const [tekrarlar, setTekrarlar] = useState([]);
  const [calismalar, setCalismalar] = useState([]);

  const bildirim = useMemo(() => sinavBildirimi(sinavlar), [sinavlar]);

  useEffect(() => {
    api.motivasyonBugun().then(setMotivasyon).catch(() => setMotivasyonHatasi(true));
  }, []);

  const yenile = useCallback(async () => {
    try {
      const [n, g, h, d, t] = await Promise.all([
          api.notlar(),
          api.gorevler(),
          api.hareketler(),
          api.dersler(),
          api.tekrarlar(),
        ]);
        setNotlar(n);
        setGorevler(g);
        setHareketler(h);
        setSinavlar(d.sinavlar);
        setTekrarlar(t);
        setUyari("");
    } catch (e) {
      setUyari(e.message);
    }
  }, []);

  const calismaYenile = useCallback(() => {
  api.calismalar().then(setCalismalar).catch(() => {});
  }, []);

  useEffect(() => {
    calismaYenile();
    const t = setInterval(calismaYenile, 20000);
    return () => clearInterval(t);
  }, [calismaYenile]);

  useFocusEffect(
    useCallback(() => {
      yenile();
    }, [yenile])
  );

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

  const notSil = async (n) => {
    if (!(await onayAl(`"${n.baslik}" notu silinsin mi?`))) return;
    try {
      await api.notSil(n.id);
      toast("Not silindi");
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
  const calismaBaslat = async (dakika) => {
  try {
    await api.calismaBaslat(dakika);
    toast("Birlikte çalışma başladı");
  } catch (e) {
    toast(e.message, "hata");
  }
  calismaYenile();
};

  const calismaBitir = async () => {
    try {
      await api.calismaBitir();
      toast("Oturum bitti");
    } catch (e) {
      toast(e.message, "hata");
    }
    calismaYenile();
  };

  const calismaKatil = async (id) => {
    try {
      await api.calismaKatil(id);
      toast("Birlikte çalışmaya katıldın");
    } catch (e) {
      toast(e.message, "hata");
    }
    yenile();
  };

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

  if (!kullanici) return null;

  const solKolon = (
    <View style={genis ? styles.solKolon : null}>
      <View style={styles.ust}>
        <Text style={theme.type.etiket}>
          {selamlama()} {kullanici.ad}
        </Text>
        <Pressable onPress={cikisYap} hitSlop={12}>
          <Text style={styles.cikis}>Çıkış</Text>
        </Pressable>
      </View>

      <Text style={[theme.type.baslik, styles.ustBosluk]}>Bugün ne üzerinde çalışalım?</Text>

      <SinavBildirimi bildirim={bildirim} />

      {ilerleme.toplam > 0 && <IlerlemeCubugu tamam={ilerleme.tamam} toplam={ilerleme.toplam} />}

      <SinavGeriSayim sinavlar={sinavlar} />
      <BirlikteCalisma
        oturumlar={calismalar}
        benimId={kullanici.id}
        onBaslat={calismaBaslat}
        onBitir={calismaBitir}
        onKatil={calismaKatil}
      />
      <View style={styles.bolum}>
        <Text style={theme.type.altBaslik}>Bugünkü tekrarlar</Text>
        <TekrarListesi tekrarlar={tekrarlar} onTamam={tekrarTamam} />
      </View>

      <View style={styles.bolum}>
        <Text style={theme.type.altBaslik}>Bugünkü görevler</Text>
        <GorevListesi
          gorevler={gorevler}
          onEkle={gorevEkle}
          onDurum={gorevDurum}
          onSil={gorevSil}
        />
      </View>

      <NotEkleButonu onPress={() => router.push("/notlar")} />

      <MotivasyonKarti metin={motivasyon?.metin} hata={motivasyonHatasi} />
    </View>
  );

  const sagKolon = (
    <View style={genis ? styles.sagKolon : null}>
      <View style={styles.bolum}>
        <Text style={theme.type.altBaslik}>Son notlar</Text>
        {notlar.length === 0 ? (
          <Text style={styles.bos}>Henüz not yok. Notlarım sayfasından başla.</Text>
        ) : (
          <View style={styles.izgara}>
            {notlar.slice(0, 4).map((n) => (
              <View
                key={n.id}
                style={[styles.notKart, genis && styles.notKartGenis, styles.notSatir]}
              >
                <Pressable
                  onPress={() => router.push(`/tuval/${n.id}`)}
                  style={({ pressed }) => [styles.notAna, pressed && { opacity: 0.85 }]}
                >
                  <Text style={theme.type.altBaslik} numberOfLines={2}>
                    {n.baslik}
                  </Text>
                  <Text style={styles.notAlt}>
                    {n.sahibi ?? "Bilinmeyen"} · {new Date(n.olusturma).toLocaleDateString("tr-TR")}
                  </Text>
                </Pressable>
                <Pressable onPress={() => notSil(n)} hitSlop={10} style={styles.notSilAlan}>
                  <Text style={styles.notSil}>Sil</Text>
                </Pressable>
              </View>
            ))}
          </View>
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
    </View>
  );

  return (
    <Sayfa>
      {!!uyari && <Text style={styles.uyari}>{uyari}</Text>}
      {genis ? (
        <View style={styles.iki}>
          {solKolon}
          {sagKolon}
        </View>
      ) : (
        <>
          {solKolon}
          {sagKolon}
        </>
      )}
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  iki: { flexDirection: "row", gap: theme.spacing.xl, alignItems: "flex-start" },
  solKolon: { flex: 1 },
  sagKolon: { flex: 1.2 },
  ust: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cikis: { fontFamily: theme.fonts.yari, fontSize: 14, color: theme.colors.metinSolgun },
  ustBosluk: { marginTop: 6 },
  bolum: { marginTop: theme.spacing.xl },
  bos: { fontFamily: theme.fonts.normal, fontSize: 16, color: theme.colors.metinSolgun, marginTop: theme.spacing.sm },
  uyari: { fontFamily: theme.fonts.normal, fontSize: 14, color: "#D9423A", marginBottom: theme.spacing.sm },
  izgara: { flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.sm, marginTop: theme.spacing.sm },
  notKart: {
    width: "100%",
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    overflow: "hidden",
  },
  notKartGenis: { width: "48%" },
  notSatir: { flexDirection: "row", alignItems: "center" },
  notAna: { flex: 1, padding: theme.spacing.md },
  notAlt: { fontFamily: theme.fonts.normal, fontSize: 13, color: theme.colors.metinSolgun, marginTop: 6 },
  notSilAlan: {
    paddingHorizontal: theme.spacing.md,
    alignSelf: "stretch",
    justifyContent: "center",
    borderLeftWidth: 1,
    borderLeftColor: theme.colors.sinir,
  },
  notSil: { fontFamily: theme.fonts.yari, fontSize: 14, color: "#D9423A" },
});