import { useCallback, useEffect, useState } from "react";
import { Text, StyleSheet, View, useWindowDimensions } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { theme } from "@/theme";
import { api } from "@/services/api";
import { useKullanici } from "@/shared/kullanici/KullaniciContext";
import Sayfa from "@/shared/components/Sayfa";
import MotivasyonKarti from "@/features/ana-ekran/components/MotivasyonKarti";
import NotEkleButonu from "@/features/ana-ekran/components/NotEkleButonu";
import GorevListesi from "@/features/ana-ekran/components/GorevListesi";
import HareketAkisi from "@/features/ana-ekran/components/HareketAkisi";
import { selamlama } from "@/features/ana-ekran/selamlama";

export default function AnaEkran() {
  const { width } = useWindowDimensions();
  const genis = width >= 900;
  const { kullanici } = useKullanici();

  const [motivasyon, setMotivasyon] = useState(null);
  const [motivasyonHatasi, setMotivasyonHatasi] = useState(false);
  const [notlar, setNotlar] = useState([]);
  const [gorevler, setGorevler] = useState([]);
  const [hareketler, setHareketler] = useState([]);
  const [uyari, setUyari] = useState("");

  useEffect(() => {
    api.motivasyonBugun().then(setMotivasyon).catch(() => setMotivasyonHatasi(true));
  }, []);

  const yenile = useCallback(async () => {
    try {
      const [n, g, h] = await Promise.all([api.notlar(), api.gorevler(), api.hareketler()]);
      setNotlar(n);
      setGorevler(g);
      setHareketler(h);
      setUyari("");
    } catch (e) {
      setUyari(`Veriler yüklenemedi: ${e.message}`);
    }
  }, []);

  // Ana ekrana her dönüşte veriler yenilenir
  useFocusEffect(
    useCallback(() => {
      yenile();
    }, [yenile])
  );

  const gorevEkle = async (baslik) => {
    await api.gorevEkle(baslik).catch((e) => setUyari(e.message));
    yenile();
  };

  const gorevDurum = async (id, tamamlandi) => {
    await api.gorevDurumu(id, tamamlandi).catch((e) => setUyari(e.message));
    yenile();
  };

  const gorevSil = async (id) => {
    await api.gorevSil(id).catch((e) => setUyari(e.message));
    yenile();
  };

  if (!kullanici) return null;

  const solKolon = (
    <View style={genis ? styles.solKolon : null}>
      <Text style={theme.type.etiket}>
        {selamlama()} {kullanici.ad}
      </Text>
      <Text style={[theme.type.baslik, styles.ustBosluk]}>Bugün ne üzerinde çalışalım?</Text>

      <MotivasyonKarti metin={motivasyon?.metin} hata={motivasyonHatasi} />

      <NotEkleButonu onPress={() => router.push("/not/yeni")} />

      <View style={styles.bolum}>
        <Text style={theme.type.altBaslik}>Bugünkü görevler</Text>
        <GorevListesi
          gorevler={gorevler}
          onEkle={gorevEkle}
          onDurum={gorevDurum}
          onSil={gorevSil}
        />
      </View>
    </View>
  );

  const sagKolon = (
    <View style={genis ? styles.sagKolon : null}>
      <View style={styles.bolum}>
        <Text style={theme.type.altBaslik}>Notlarım</Text>
        {notlar.length === 0 ? (
          <Text style={styles.bos}>Henüz not yok. İlk notunu ekle.</Text>
        ) : (
          <View style={styles.izgara}>
            {notlar.map((n) => (
              <View key={n.id} style={[styles.notKart, genis && styles.notKartGenis]}>
                <Text style={theme.type.altBaslik} numberOfLines={2}>
                  {n.baslik}
                </Text>
                <Text style={styles.notAlt}>
                  {n.sahibi ?? "Bilinmeyen"} · {new Date(n.olusturma).toLocaleDateString("tr-TR")}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={styles.bolum}>
        <Text style={theme.type.altBaslik}>Son hareketler</Text>
        <HareketAkisi hareketler={hareketler} />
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
  ustBosluk: { marginTop: 6 },
  bolum: { marginTop: theme.spacing.xl },
  bos: { fontFamily: theme.fonts.normal, fontSize: 16, color: theme.colors.metinSolgun, marginTop: theme.spacing.sm },
  uyari: { fontFamily: theme.fonts.normal, fontSize: 14, color: "#D9423A", marginBottom: theme.spacing.sm },
  izgara: { flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.sm, marginTop: theme.spacing.sm },
  notKart: {
    width: "100%",
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  notKartGenis: { width: "48%" },
  notAlt: { fontFamily: theme.fonts.normal, fontSize: 13, color: theme.colors.metinSolgun, marginTop: 6 },
});