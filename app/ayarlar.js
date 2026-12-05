import { useState } from "react";
import { View, Text, TextInput, Pressable, ActivityIndicator, StyleSheet } from "react-native";
import Svg, { Line, Path, Rect } from "react-native-svg";
import { theme } from "@/theme";
import Sayfa from "@/shared/components/Sayfa";
import { useKullanici } from "@/shared/kullanici/KullaniciContext";
import { onayAl } from "@/shared/onayAl";
import { useToast } from "@/shared/toast/ToastContext";
import { KRITERLER, sifrePuani, SEVIYE_YAZILARI, SEVIYE_RENKLERI } from "@/shared/sifreGucu";

function AyarIkon({ ad, renk, boyut = 18 }) {
  const s = {
    stroke: renk,
    strokeWidth: 1.8,
    fill: "none",
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };
  switch (ad) {
    case "profil":
      return (
        <Svg width={boyut} height={boyut} viewBox="0 0 24 24">
          <Line x1="12" y1="4" x2="12" y2="4.01" {...s} />
          <Path d="M6 11.5c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" {...s} />
          <Rect x="4" y="9" width="16" height="11" rx="3" {...s} />
        </Svg>
      );
    case "sifre":
      return (
        <Svg width={boyut} height={boyut} viewBox="0 0 24 24">
          <Rect x="5" y="10.5" width="14" height="9.5" rx="2.5" {...s} />
          <Path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" {...s} />
          <Line x1="12" y1="14" x2="12" y2="17" {...s} />
        </Svg>
      );
    default:
      return null;
  }
}

// Bölüm kartı: ikon + başlık + açıklama; içerik children. Modül seviyesinde — render içine alınırsa her tuş vuruşunda alt ağacın yeniden kurulmasına, girdiler odak kaybına yol açar
function Bolum({ ikon, baslik, aciklama, vurgu = false, children }) {
  return (
    <View style={[styles.kart, vurgu && styles.kartVurgu]}>
      <View style={styles.kartBaslik}>
        <View style={styles.ikonDaire}>
          <AyarIkon ad={ikon} renk={vurgu ? theme.colors.vurgu : theme.colors.ikincilYumusak} />
        </View>
        <View style={styles.kartBaslikMetin}>
          <Text style={styles.kartBaslikYazi}>{baslik}</Text>
          {aciklama ? <Text style={styles.kartAciklama}>{aciklama}</Text> : null}
        </View>
      </View>
      {children}
    </View>
  );
}

export default function Ayarlar() {
  const { kullanici, sifreDegistir } = useKullanici();
  const bildir = useToast();
  const [eskisifre, setEskisifre] = useState("");
  const [yenisifre, setYenisifre] = useState("");
  const [yeniden, setYeniden] = useState("");
  const [gorunur, setGorunur] = useState(false);
  const [hata, setHata] = useState("");
  const [tasiliyor, setTasiliyor] = useState(false);

  const geciciMi = kullanici?.gecici === true;
  const puani = sifrePuani(yenisifre);
  const seviyeRenk = SEVIYE_RENKLERI[puani];

  const yeniSifreyiUygula = async () => {
    if (!eskisifre) return setHata("Mevcut şifreni yaz");
    if (!yenisifre) return setHata("Yeni şifreni belirle");
    if (puani < 2) {
      return setHata("Yeni şifre en az 8 karakter olmalı ve kriter listesinin en az ikisini karşılamalı.");
    }
    if (yenisifre !== yeniden) return setHata("Yeni şifreler eşleşmiyor");

    // Orta/güçlü şifre kabul edilir ama bir kez uyar
    if (puani < 4) {
      const devam = await onayAl(
        "Şifreni daha da güçlendirmeni öneririm: büyük + küçük harf, rakam ve en az 8 karakter.",
        "Evet, devam",
        "Şifreyi düzenle"
      );
      if (!devam) return;
    }

    setTasiliyor(true);
    setHata("");
    try {
      await sifreDegistir(eskisifre, yenisifre);
      setEskisifre("");
      setYenisifre("");
      setYeniden("");
      bildir("Şifren güncellendi. Diğer cihazlardaki oturumlar kapandı.", "basari");
    } catch (e) {
      setHata(e.message);
    } finally {
      setTasiliyor(false);
    }
  };

  if (!kullanici) return null;

  return (
    <Sayfa>
      <View style={styles.icerik}>
        <Text style={theme.type.baslik}>Ayarlar</Text>
        <Text style={[theme.type.govdeKucuk, styles.altYazi]}>Hesabının görünümü ve güvenliği burada.</Text>

        <Bolum ikon="profil" baslik={`Merhaba, ${kullanici.ad}`} aciklama={`Hesap etiketin: ${kullanici.ad}#${kullanici.etiket ?? ""}`}>
          {geciciMi ? (
            <View style={styles.geciciEtiketi}>
              <Text style={styles.geciciEtiketiYazi}>Şu an geçici şifreyle oturuyorsun</Text>
            </View>
          ) : null}
        </Bolum>

        <Bolum
          ikon="sifre"
          baslik="Şifreni değiştir"
          aciklama="Mevcut şifreni doğrulayıp yeni şifreni belirle; diğer cihazlardaki oturumlar kapanır."
          vurgu={geciciMi}
        >
          <View style={styles.form}>
            <View style={styles.sifreSatir}>
              <TextInput
                value={eskisifre}
                onChangeText={setEskisifre}
                placeholder="Mevcut şifre"
                placeholderTextColor={theme.colors.metinSolgun}
                secureTextEntry={!gorunur}
                style={[styles.girdi, styles.girdiDolu]}
              />
              <Pressable
                onPress={() => setGorunur((g) => !g)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={gorunur ? "Şifreyi gizle" : "Şifreyi göster"}
              >
                <Text style={styles.sifreDegeri}>{gorunur ? "Gizle" : "Göster"}</Text>
              </Pressable>
            </View>

            <View style={styles.sifreSatir}>
              <TextInput
                value={yenisifre}
                onChangeText={setYenisifre}
                placeholder="Yeni şifre"
                placeholderTextColor={theme.colors.metinSolgun}
                secureTextEntry={!gorunur}
                style={[styles.girdi, styles.girdiDolu]}
              />
              <TextInput
                value={yeniden}
                onChangeText={setYeniden}
                placeholder="Yeni şifre tekrar"
                placeholderTextColor={theme.colors.metinSolgun}
                secureTextEntry={!gorunur}
                style={[styles.girdi, styles.girdiDolu]}
              />
            </View>

            {yenisifre.length > 0 && (
              <View style={styles.guc}>
                <View style={styles.gucSatir}>
                  <View style={styles.gucCubuk}>
                    {[0, 1, 2, 3].map((i) => (
                      <View
                        key={i}
                        style={[styles.gucPars, i < puani && { backgroundColor: seviyeRenk }]}
                      />
                    ))}
                  </View>
                  <Text style={[styles.gucYazi, { color: seviyeRenk }]}>{SEVIYE_YAZILARI[puani]}</Text>
                </View>
                <View style={styles.kriterSatir}>
                  {KRITERLER.map((k) => {
                    const dolu = k.kontrol(yenisifre);
                    return (
                      <Text key={k.ad} style={[styles.kriter, dolu && styles.kriterDolu]}>
                        {dolu ? "✓ " : "· "}{k.ad}
                      </Text>
                    );
                  })}
                </View>
              </View>
            )}

            {yenisifre.length > 0 && yenisifre !== yeniden && yeniden.length > 0 && (
              <Text style={styles.eslesmez}>Şifreler henüz eşleşmiyor</Text>
            )}

            <Pressable
              onPress={yeniSifreyiUygula}
              disabled={tasiliyor}
              style={({ pressed }) => [
                styles.buton,
                tasiliyor && styles.butonSoluk,
                pressed && { transform: [{ scale: 0.98 }] },
              ]}
              accessibilityRole="button"
            >
              {tasiliyor ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.butonYazi}>{geciciMi ? "Yeni şifreni belirle" : "Şifreyi güncelle"}</Text>
              )}
            </Pressable>
          </View>
        </Bolum>

        {/* Sonraki ayarlar bölümleri buraya eklenir */}
        <Text style={styles.yakinda}>Yakında: bildirimler, tema ve daha fazlası.</Text>

        {!!hata && (
          <Text
            style={styles.hata}
            accessibilityRole="text"
            accessibilityLiveRegion="polite"
            accessibilityLabel={`Hata: ${hata}`}
          >
            {hata}
          </Text>
        )}
      </View>
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  icerik: { gap: theme.spacing.md, maxWidth: 560, width: "100%", alignSelf: "center" },
  altYazi: { color: theme.colors.metinSolgun, marginTop: -theme.spacing.sm },
  kart: {
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
    ...theme.shadows.kucuk,
  },
  kartVurgu: { borderColor: theme.colors.vurgu },
  kartBaslik: { flexDirection: "row", gap: theme.spacing.md, alignItems: "center" },
  ikonDaire: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.yuvarlak,
    backgroundColor: theme.colors.zeminAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  kartBaslikMetin: { gap: 2 },
  kartBaslikYazi: { fontFamily: theme.fonts.kalin, fontSize: 17, color: theme.colors.ikincil },
  kartAciklama: { fontFamily: theme.fonts.normal, fontSize: 13.5, color: theme.colors.ikincilYumusak },
  geciciEtiketi: {
    alignSelf: "flex-start",
    backgroundColor: theme.colors.vurguYumusak,
    borderRadius: theme.radius.kucuk,
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
  },
  geciciEtiketiYazi: { fontFamily: theme.fonts.yari, fontSize: 13, color: theme.colors.vurguCoral },
  form: { gap: theme.spacing.sm },
  girdi: {
    fontFamily: theme.fonts.normal,
    fontSize: 16,
    color: theme.colors.ikincil,
    backgroundColor: theme.colors.girdiArka,
    borderRadius: theme.radius.girdi,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  girdiDolu: { flex: 1, minWidth: 0 },
  sifreSatir: { flexDirection: "row", gap: theme.spacing.sm, alignItems: "center" },
  sifreDegeri: {
    fontFamily: theme.fonts.yari,
    fontSize: 14,
    color: theme.colors.metinSolgun,
    paddingHorizontal: theme.spacing.xs,
  },
  guc: { gap: theme.spacing.xs },
  gucSatir: { flexDirection: "row", alignItems: "center", gap: theme.spacing.sm },
  gucCubuk: { flex: 1, flexDirection: "row", gap: theme.spacing.xs },
  gucPars: { flex: 1, height: 5, borderRadius: 3, backgroundColor: theme.colors.zeminAlt },
  gucYazi: { fontFamily: theme.fonts.kalin, fontSize: 12 },
  kriterSatir: { flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.xs },
  kriter: { fontFamily: theme.fonts.normal, fontSize: 12, color: theme.colors.metinSolgun },
  kriterDolu: { color: theme.colors.basari, fontFamily: theme.fonts.yari },
  eslesmez: { fontFamily: theme.fonts.normal, fontSize: 13, color: theme.colors.vurguAmber },
  buton: {
    backgroundColor: theme.colors.vurgu,
    borderRadius: theme.radius.buton,
    paddingVertical: 14,
    alignItems: "center",
  },
  butonSoluk: { opacity: 0.7 },
  butonYazi: { fontFamily: theme.fonts.kalin, fontSize: 16, color: "#FFFFFF" },
  hata: { fontFamily: theme.fonts.normal, fontSize: 14, color: theme.colors.vurguCoral },
  yakinda: {
    fontFamily: theme.fonts.normal,
    fontSize: 13,
    color: theme.colors.metinSolgun,
    textAlign: "center",
    marginTop: theme.spacing.sm,
  },
});
