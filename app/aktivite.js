import { useCallback, useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { theme } from "@/theme";
import { api } from "@/services/api";
import { useToast } from "@/shared/toast/ToastContext";
import { onayAl } from "@/shared/onayAl";
import Sayfa from "@/shared/components/Sayfa";
import CalismaKarti from "@/features/calisma/components/CalismaKarti";
import { useCalismaCtx } from "@/features/calisma/CalismaContext";
import HareketAkisi from "@/features/ana-ekran/components/HareketAkisi";

const gunYazi = (iso) =>
  new Date(iso).toLocaleDateString("tr-TR", { day: "2-digit", month: "short" });
const saatYazi = (iso) =>
  new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });

export default function Aktivite() {
  const toast = useToast();
  const calisma = useCalismaCtx();

  const [ben, setBen] = useState(null);
  const [arkadaslar, setArkadaslar] = useState([]);
  const [idGirdi, setIdGirdi] = useState("");
  const [gecmis, setGecmis] = useState([]);
  const [kisisel, setKisisel] = useState([]);
  const [hareketler, setHareketler] = useState([]);

  const yenile = useCallback(() => {
    Promise.all([api.arkadaslar(), api.calismaGecmis(), api.calismaKisisel(), api.hareketler()])
      .then(([a, g, k, h]) => {
        setBen(a.ben);
        setArkadaslar(a.arkadaslar);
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

  const arkadasEkle = async () => {
    if (!idGirdi.trim()) return;
    try {
      const sonuc = await api.arkadasEkle(idGirdi.trim());
      toast(`${sonuc.ad} arkadaş oldu`);
      setIdGirdi("");
    } catch (e) {
      toast(e.message, "hata");
    }
    yenile();
  };

  const arkadasSil = async (a) => {
    if (!(await onayAl(`${a.ad} arkadaş listenden çıkarılsın mı?`))) return;
    try {
      await api.arkadasSil(a.id);
      toast("Arkadaşlıktan çıkarıldı");
    } catch (e) {
      toast(e.message, "hata");
    }
    yenile();
  };

  const gecmisSil = async (o) => {
    if (!(await onayAl("Bu çalışma senin listenden kaldırılsın mı? Arkadaşının listesinde kalmaya devam eder."))) return;
    try {
      await api.calismaGecmisSil(o.id);
      toast("Kaldırıldı");
    } catch (e) {
      toast(e.message, "hata");
    }
    yenile();
  };

  const gecmisTemizle = async () => {
    if (!(await onayAl("Ortak geçmişin tamamı senin listenden kaldırılsın mı?"))) return;
    try {
      await api.calismaGecmisTemizle();
      toast("Ortak geçmiş temizlendi");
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

      {/* Arkadaşlar */}
      <View style={styles.bolum}>
        <Text style={theme.type.etiket}>Arkadaşlar</Text>
        {ben && (
          <View style={styles.kimlik}>
            <Text style={styles.kimlikEtiket}>Senin ID'n</Text>
            <Text style={styles.kimlikYazi}>
              {ben.ad}#{ben.etiket}
            </Text>
          </View>
        )}
        <View style={styles.satir}>
          <TextInput
            value={idGirdi}
            onChangeText={setIdGirdi}
            onSubmitEditing={arkadasEkle}
            placeholder="Ad#1234"
            placeholderTextColor={theme.colors.metinSolgun}
            autoCapitalize="none"
            style={[styles.girdi, { flex: 1 }]}
          />
          <Pressable onPress={arkadasEkle} style={styles.buton}>
            <Text style={styles.butonYazi}>Ekle</Text>
          </Pressable>
        </View>
        {arkadaslar.length === 0 ? (
          <Text style={styles.bos}>Henüz arkadaş yok. Arkadaşının ID'sini yaz.</Text>
        ) : (
          arkadaslar.map((a) => (
            <View key={a.id} style={styles.kart}>
              <Text style={styles.kartBaslik}>
                {a.ad}#{a.etiket}
              </Text>
              <Pressable onPress={() => arkadasSil(a)} hitSlop={8}>
                <Text style={styles.sil}>Çıkar</Text>
              </Pressable>
            </View>
          ))
        )}
      </View>

      {/* Birlikte çalış ve kişisel çalışma */}
      <View style={styles.bolum}>
        <Text style={theme.type.etiket}>Çalışma</Text>
        {calisma && (
          <CalismaKarti
            durum={calisma.durum}
            benimBitirdi={calisma.benimBitirdi}
            onBaslat={calisma.baslat}
            onKatil={calisma.katil}
            onBitir={calisma.bitir}
            onKisiselBaslat={calisma.kisiselBaslat}
          />
        )}
      </View>

      {/* Ortak geçmiş */}
      <View style={styles.bolum}>
        <View style={styles.baslikSatir}>
          <Text style={theme.type.etiket}>Ortak geçmiş</Text>
          {gecmis.length > 0 && (
            <Pressable onPress={gecmisTemizle} hitSlop={8}>
              <Text style={styles.sil}>Tümünü sil</Text>
            </Pressable>
          )}
        </View>

        {gecmis.length === 0 ? (
          <Text style={styles.bos}>Henüz tamamlanmış bir ortak çalışma yok.</Text>
        ) : (
          gecmis.map((o) => (
            <View key={o.id} style={styles.kart}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.kartBaslik}>
                  {gunYazi(o.baslangic)} · {saatYazi(o.baslangic)} – {saatYazi(o.bitis)}
                </Text>
                {o.kisiler.map((k) => (
                  <Text key={k.kullanici_id} style={styles.satirYazi}>
                    {k.ad}: {k.konu} konu · {k.notsayisi} özet
                  </Text>
                ))}
              </View>
              <Pressable onPress={() => gecmisSil(o)} hitSlop={8}>
                <Text style={styles.sil}>Sil</Text>
              </Pressable>
            </View>
          ))
        )}
      </View>

      {/* Benim çalışmam: yalnızca sana görünür */}
      <View style={styles.bolum}>
        <Text style={theme.type.etiket}>Benim çalışmam</Text>
        {kisisel.length === 0 ? (
          <Text style={styles.bos}>Henüz kişisel bir kayıt yok.</Text>
        ) : (
          Object.entries(gunlere).map(([gun, liste]) => (
            <View key={gun} style={styles.kart}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.kartBaslik}>{gun}</Text>
                {liste.map((o) => (
                  <Text key={o.id} style={styles.satirYazi}>
                    {o.tip === "konu"
                      ? `${o.ders} · ${o.konu} tamamlandı`
                      : `${o.not_baslik ?? "Not"} notu eklendi`}
                  </Text>
                ))}
              </View>
            </View>
          ))
        )}
      </View>

      {/* Son hareketler */}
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
  baslikSatir: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  bos: { fontFamily: theme.fonts.normal, fontSize: 15, color: theme.colors.metinSolgun },
  kimlik: {
    backgroundColor: theme.colors.ikincilYumusak,
    borderRadius: theme.radius.buton,
    padding: theme.spacing.md,
  },
  kimlikEtiket: { fontFamily: theme.fonts.normal, fontSize: 12, color: theme.colors.metinSolgun },
  kimlikYazi: { fontFamily: theme.fonts.kalin, fontSize: 18, color: theme.colors.ikincil, marginTop: 2 },
  satir: { flexDirection: "row", gap: theme.spacing.sm, alignItems: "center" },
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
  },
  buton: {
    backgroundColor: theme.colors.vurgu,
    borderRadius: theme.radius.buton,
    paddingVertical: 13,
    paddingHorizontal: 18,
  },
  butonYazi: { fontFamily: theme.fonts.kalin, fontSize: 15, color: "#FFFFFF" },
  kart: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.buton,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    gap: theme.spacing.sm,
  },
  kartBaslik: { fontFamily: theme.fonts.kalin, fontSize: 14, color: theme.colors.ikincil },
  satirYazi: { fontFamily: theme.fonts.normal, fontSize: 14, color: theme.colors.metinSolgun },
  sil: { fontFamily: theme.fonts.yari, fontSize: 14, color: "#D9423A" },
});