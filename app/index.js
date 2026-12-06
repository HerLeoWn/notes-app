import { useCallback, useEffect, useMemo, useState } from "react";
import { Text, StyleSheet, View, Pressable } from "react-native";
import Svg, { Line, Path, Rect } from "react-native-svg";
import { router, useFocusEffect } from "expo-router";
import { theme } from "@/theme";
import { api } from "@/services/api";
import { useKullanici } from "@/shared/kullanici/KullaniciContext";
import { useToast } from "@/shared/toast/ToastContext";
import { onayAl } from "@/shared/onayAl";
import Sayfa from "@/shared/components/Sayfa";
import CiftSutun from "@/shared/components/CiftSutun";
import MotivasyonSatiri from "@/features/ana-ekran/components/MotivasyonSatiri";
import GorevListesi from "@/features/ana-ekran/components/GorevListesi";
import IlerlemeCubugu from "@/features/ana-ekran/components/IlerlemeCubugu";
import SinavGeriSayim from "@/features/ana-ekran/components/SinavGeriSayim";
import TekrarListesi from "@/features/ana-ekran/components/TekrarListesi";
import Iskelet from "@/features/ana-ekran/components/Iskelet";
import CalismaKarti from "@/features/calisma/components/CalismaKarti";
import { useCalismaCtx } from "@/features/calisma/CalismaContext";
import SinavBildirimi, {
  bildirimKey,
  bildirimKapali,
  bildirimMetni,
} from "@/features/ana-ekran/components/SinavBildirimi";
import { sinavBildirimi, aciliyet } from "@/features/dersler/utils";
import { selamlama } from "@/features/ana-ekran/selamlama";

const oturumdaGosterilen = new Set();

// Hızlı işlem satırlarındaki ince çizgili (stroke) vektör ikonlar
function KisaIkon({ ad, renk }) {
  const s = {
    stroke: renk,
    strokeWidth: 1.8,
    fill: "none",
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };
  if (ad === "yeniNot") {
    return (
      <Svg width={18} height={18} viewBox="0 0 24 24">
        <Rect x="4.5" y="3" width="15" height="18" rx="2.5" {...s} />
        <Line x1="12" y1="8.5" x2="12" y2="15.5" {...s} />
        <Line x1="8.5" y1="12" x2="15.5" y2="12" {...s} />
      </Svg>
    );
  }
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Rect x="4.5" y="3" width="15" height="18" rx="2.5" {...s} />
      <Line x1="8.5" y1="8.5" x2="15.5" y2="8.5" {...s} />
      <Line x1="8.5" y1="12.5" x2="15.5" y2="12.5" {...s} />
      <Line x1="8.5" y1="16.5" x2="13" y2="16.5" {...s} />
    </Svg>
  );
}

function KasaIkon({ renk }) {
  const s = { stroke: renk, strokeWidth: 1.8, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24">
      <Path d="M9.5 5.5L15 12l-5.5 6.5" {...s} />
    </Svg>
  );
}

export default function AnaEkran() {
  const { kullanici } = useKullanici();
  const toast = useToast();
  const calisma = useCalismaCtx();

  const [motivasyon, setMotivasyon] = useState(null);
  const [motivasyonHatasi, setMotivasyonHatasi] = useState(false);
  const [gorevler, setGorevler] = useState([]);
  const [tekrarlar, setTekrarlar] = useState([]);
  const [sinavlar, setSinavlar] = useState([]);
  const [uyari, setUyari] = useState("");
  const [yukleniyor, setYukleniyor] = useState(false);

  const bildirim = useMemo(() => sinavBildirimi(sinavlar), [sinavlar]);

  // tr-TR tarih kartı
  const tarih = useMemo(
    () => {
      const d = new Date();
      return {
        gun: d.toLocaleDateString("tr-TR", { weekday: "long" }),
        tam: d.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }),
      };
    },
    []
  );

  useEffect(() => {
    api.motivasyonBugun().then(setMotivasyon).catch(() => setMotivasyonHatasi(true));
  }, []);

  const yenile = useCallback(async () => {
    setYukleniyor(true);
    try {
      const [g, t, d] = await Promise.all([api.gorevler(), api.tekrarlar(), api.dersler()]);
      setGorevler(g);
      setTekrarlar(t);
      setSinavlar(d.sinavlar);
      setUyari("");
    } catch (e) {
      setUyari(e.message);
    } finally {
      setYukleniyor(false);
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

  const yeniNot = async () => {
    try {
      const n = await api.notEkle({});
      router.push("/tuval/" + n.id);
    } catch (e) {
      toast(e.message, "hata");
    }
  };

  // Sadece ilk yüklemede iskelet göster — sayfadan dönüp gelince titreme olmasın
  const iskeletKor =
    yukleniyor && gorevler.length === 0 && tekrarlar.length === 0;

  if (!kullanici) return null;

  const hizliAksiyon = (etiket, ic, onPress) => (
    <Pressable
      key={etiket}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={etiket}
      style={({ pressed, hovered }) => [
        styles.kisaSatir,
        hovered && { backgroundColor: theme.colors.kartYukselti },
        pressed && { transform: [{ scale: 0.98 }] },
      ]}
    >
      <View style={styles.kisaIkon}>{ic}</View>
      <Text style={styles.kisaYazi}>{etiket}</Text>
      <KasaIkon renk={theme.colors.ikincilSolgun} />
    </Pressable>
  );

  return (
    <Sayfa>
      <Text style={theme.type.etiket}>
        {selamlama()} {kullanici.ad}
      </Text>

      <Text style={[theme.type.baslik, styles.ustBosluk]}>Bugün ne üzerinde çalışalım?</Text>

      {!!uyari && <Text style={styles.uyari}>{uyari}</Text>}

      <SinavBildirimi bildirim={bildirim} />

      <CiftSutun
        oranSol={3}
        oranSag={2}
        sol={
          <View>
            <View style={styles.bolum}>
              <Text style={theme.type.altBaslik}>Bugünkü görevler</Text>
              {ilerleme.toplam > 0 && <IlerlemeCubugu tamam={ilerleme.tamam} toplam={ilerleme.toplam} />}
              {iskeletKor ? (
                <Iskelet />
              ) : (
                <GorevListesi
                  gorevler={gorevler}
                  onEkle={gorevEkle}
                  onDurum={gorevDurum}
                  onSil={gorevSil}
                />
              )}
            </View>

            <View style={styles.bolum}>
              <Text style={theme.type.altBaslik}>Bugünkü tekrarlar</Text>
              {iskeletKor ? (
                <Iskelet satirSayisi={2} />
              ) : (
                <TekrarListesi
                  tekrarlar={tekrarlar}
                  onTamam={tekrarTamam}
                  onBosTikla={() => router.push("/dersler")}
                />
              )}
            </View>
          </View>
        }
        sag={
          <View>
            {/* Tarih kartı — tr-TR, tasarlanmış rozet */}
            <View style={styles.tarihKart}>
              <Text style={theme.type.etiket}>{tarih.gun}</Text>
              <Text style={styles.tarihYazi}>{tarih.tam}</Text>
            </View>

            <MotivasyonSatiri metin={motivasyon?.metin} hata={motivasyonHatasi} />

            {/* Hızlı işler */}
            <View style={styles.bolum}>
              <Text style={theme.type.altBaslik}>Hızlı işler</Text>
              <View style={styles.kisaKart}>
                {hizliAksiyon("Yeni not", <KisaIkon ad="yeniNot" renk={theme.colors.vurgu} />, yeniNot)}
                {hizliAksiyon(
                  "Notlar'a git",
                  <KisaIkon ad="notlar" renk={theme.colors.ikincilYumusak} />,
                  () => router.push("/notlar")
                )}
              </View>

              <CalismaKarti
                durum={calisma.durum}
                benimBitirdi={calisma.benimBitirdi}
                onBaslat={calisma.baslat}
                onKatil={calisma.katil}
                onBitir={calisma.bitir}
                onKisiselBaslat={calisma.kisiselBaslat}
              />
            </View>

            {/* Sınav hedefi */}
            <View style={styles.bolum}>
              <Text style={theme.type.altBaslik}>Sınav hedefi</Text>
              <SinavGeriSayim sinavlar={sinavlar} />
            </View>
          </View>
        }
      />
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  ustBosluk: { marginTop: theme.spacing.xs },
  bolum: { marginTop: theme.spacing.xl, gap: theme.spacing.md },
  uyari: {
    fontFamily: theme.fonts.normal,
    fontSize: 14,
    color: theme.colors.vurguCoral,
    marginTop: theme.spacing.sm,
  },
  // Tarih rozeti — kart içinde, gün adı etiket, tarih kalın
  tarihKart: {
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    padding: theme.spacing.md,
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.md,
    ...theme.shadows.kucuk,
  },
  tarihYazi: {
    fontFamily: theme.fonts.kalin,
    fontSize: 16,
    color: theme.colors.ikincil,
  },
  // Hızlı işlem satırları
  kisaKart: { gap: theme.spacing.md },
  kisaSatir: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.buton,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
  },
  kisaIkon: {
    width: 34,
    height: 34,
    borderRadius: theme.radius.kucuk,
    backgroundColor: theme.colors.zeminAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  kisaYazi: {
    flex: 1,
    fontFamily: theme.fonts.yari,
    fontSize: 14,
    color: theme.colors.ikincil,
  },
});
