import { useState } from "react";
import { View, Text, TextInput, Pressable, ActivityIndicator, StyleSheet } from "react-native";
import { theme } from "@/theme";
import Sayfa from "@/shared/components/Sayfa";
import { useKullanici } from "@/shared/kullanici/KullaniciContext";
import { api } from "@/services/api";
import { onayAl } from "@/shared/onayAl";

// Şifre gücü: 4 kriter, her biri bir seviye kazandırır (4 = çok güçlü)
const KRITERLER = [
  { ad: "8+ karakter", kontrol: (s) => s.length >= 8 },
  { ad: "Büyük harf", kontrol: (s) => /[A-ZÇĞİÖŞÜ]/.test(s) },
  { ad: "Küçük harf", kontrol: (s) => /[a-zçğıöşü]/.test(s) },
  { ad: "Rakam", kontrol: (s) => /\d/.test(s) },
];
const sifrePuani = (s) => KRITERLER.filter((k) => k.kontrol(s)).length;
const SEVIYE_YAZILARI = ["Çok zayıf", "Zayıf", "Orta", "Güçlü", "Çok güçlü"];
const SEVIYE_RENKLERI = [
  theme.colors.vurguCoral,
  theme.colors.vurguCoral,
  theme.colors.vurguAmber,
  theme.colors.basari,
  theme.colors.basari,
];

export default function Giris() {
  const { girisYap, kayitOl } = useKullanici();
  // "giris" | "kayit" | "sifirla"
  const [mod, setMod] = useState("giris");
  const [ad, setAd] = useState("");
  const [sifre, setSifre] = useState("");
  const [sifreTekrar, setSifreTekrar] = useState("");
  const [gecici, setGecici] = useState("");
  const [kopyalandi, setKopyalandi] = useState(false);
  const [hata, setHata] = useState("");
  const [yukleniyor, setYukleniyor] = useState(false);
  const [sifreGorunur, setSifreGorunur] = useState(false);
  const [tekrarGorunur, setTekrarGorunur] = useState(false);

  const kayitModu = mod === "kayit";
  const sifirlaModu = mod === "sifirla";

  const modDegistir = (yeni) => {
    setMod(yeni);
    setHata("");
    setGecici("");
    setKopyalandi(false);
  };

  const gonder = async () => {
    const temizAd = ad.trim();
    if (!temizAd) return setHata("Adını yaz");
    const puani = sifrePuani(sifre);
    if (kayitModu && puani < 2) {
      return setHata("Şifre en az 8 karakter olmalı ve kriter listesinin en az ikisini karşılamalı.");
    }
    if (kayitModu && sifre !== sifreTekrar) return setHata("Şifreler eşleşmiyor");
    // Orta/güçlü şifre kabul edilir ama bir kez uyar: "devam" edince olur, "düzenle" deyince formda kalır
    if (kayitModu && puani < 4) {
      const devam = await onayAl(
        "Şifreni daha da güçlendirmeni öneririm: büyük + küçük harf, rakam ve en az 8 karakter.",
        "Evet, devam",
        "Şifreyi düzenle"
      );
      if (!devam) return;
    }

    setYukleniyor(true);
    setHata("");
    try {
      if (kayitModu) await kayitOl(temizAd, sifre);
      else await girisYap(temizAd, sifre);
    } catch (e) {
      setHata(e.message);
    } finally {
      setYukleniyor(false);
    }
  };

  const geciciAl = async () => {
    const temizAd = ad.trim();
    if (!temizAd) return setHata("Adını yaz");
    setYukleniyor(true);
    setHata("");
    try {
      const s = await api.sifreSifirla(temizAd);
      setGecici(s.gecici);
    } catch (e) {
      setHata(e.message);
    } finally {
      setYukleniyor(false);
    }
  };

  const geciciKopyala = async () => {
    try {
      await navigator.clipboard.writeText(gecici);
      setKopyalandi(true);
    } catch {
      setHata("Kopyalanamadı");
    }
  };

  // Güç çubuğu: 4 parça, her dolu parça sağlanan bir kriter
  const puani = sifrePuani(sifre);
  const seviyeRenk = SEVIYE_RENKLERI[puani];

  const adGirdisi = (
    <TextInput
      value={ad}
      onChangeText={setAd}
      placeholder="Adın"
      placeholderTextColor={theme.colors.metinSolgun}
      autoCapitalize="words"
      autoCorrect={false}
      style={styles.girdi}
    />
  );

  const sifirlaAlan = (
    <View style={styles.manevrada}>
      <Text style={[theme.type.govdeKucuk, styles.altYazi]}>
        {gecici
          ? "İşte geçici şifren. Kopyala ve giriş yap; şifren artık bu."
          : "Adını yaz, sana tek seferlik bir geçici şifre üreteyim."}
      </Text>

      {gecici ? (
        <View style={styles.geciciKart}>
          <Text style={styles.geciciEtiket}>Geçici şifren</Text>
          <View style={styles.geciciSatir}>
            <Text style={styles.geciciYazi}>{gecici}</Text>
            <Pressable
              onPress={geciciKopyala}
              style={styles.geciciKopyala}
              accessibilityRole="button"
              accessibilityLabel="Geçici şifreyi kopyala"
            >
              <Text style={styles.geciciKopyalaYazi}>{kopyalandi ? "Kopyalandı ✓" : "Kopyala"}</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <>{adGirdisi}</>
      )}

      {!gecici && (
        <Pressable
          onPress={geciciAl}
          disabled={yukleniyor}
          style={({ pressed }) => [
            styles.buton,
            yukleniyor && styles.butonSoluk,
            pressed && { transform: [{ scale: 0.98 }] },
          ]}
        >
          {yukleniyor ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.butonYazi}>Geçici şifre al</Text>
          )}
        </Pressable>
      )}

      <Pressable
        onPress={() => modDegistir("giris")}
        accessibilityRole="button"
        hitSlop={8}
        style={styles.baglantiAlan}
      >
        <Text style={styles.baglanti}>← Girişe dön</Text>
      </Pressable>
    </View>
  );

  return (
    <Sayfa kaydirilabilir={false}>
      <View style={styles.merkez}>
        <Text style={theme.type.logo}>NotEs</Text>

        {!sifirlaModu && (
          <View style={styles.sekmeler}>
            <Pressable
              onPress={() => modDegistir("giris")}
              style={[styles.sekme, !kayitModu && styles.sekmeAktif]}
              accessibilityRole="button"
              accessibilityLabel="Giriş yap sekmesi"
            >
              <Text style={[styles.sekmeYazi, !kayitModu && styles.sekmeYaziAktif]}>Giriş yap</Text>
            </Pressable>
            <Pressable
              onPress={() => modDegistir("kayit")}
              style={[styles.sekme, kayitModu && styles.sekmeAktif]}
              accessibilityRole="button"
              accessibilityLabel="Kayıt ol sekmesi"
            >
              <Text style={[styles.sekmeYazi, kayitModu && styles.sekmeYaziAktif]}>Kayıt ol</Text>
            </Pressable>
          </View>
        )}

        {sifirlaModu ? (
          sifirlaAlan
        ) : (
          <>
            <Text style={[theme.type.govdeKucuk, styles.altYazi]}>
              {kayitModu
                ? "Adını ve bir şifre belirle. Bu isim bir kez alınır."
                : "Adın ve şifrenle giriş yap."}
            </Text>

            {adGirdisi}

            <View style={styles.sifreSatir}>
              <TextInput
                value={sifre}
                onChangeText={setSifre}
                placeholder="Şifre"
                placeholderTextColor={theme.colors.metinSolgun}
                secureTextEntry={!sifreGorunur}
                style={[styles.girdi, styles.girdiDolu]}
              />
              <Pressable
                onPress={() => setSifreGorunur((g) => !g)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={sifreGorunur ? "Şifreyi gizle" : "Şifreyi göster"}
              >
                <Text style={styles.sifreDegeri}>{sifreGorunur ? "Gizle" : "Göster"}</Text>
              </Pressable>
            </View>

            {/* Güç çubuğu: yalnızca kayıtta ve şifre yazılmaya başlanınca */}
            {kayitModu && sifre.length > 0 && (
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
                    const dolu = k.kontrol(sifre);
                    return (
                      <Text key={k.ad} style={[styles.kriter, dolu && styles.kriterDolu]}>
                        {dolu ? "✓ " : "· "}{k.ad}
                      </Text>
                    );
                  })}
                </View>
              </View>
            )}

            {kayitModu && (
              <View style={styles.sifreSatir}>
                <TextInput
                  value={sifreTekrar}
                  onChangeText={setSifreTekrar}
                  onSubmitEditing={gonder}
                  placeholder="Şifre tekrar"
                  placeholderTextColor={theme.colors.metinSolgun}
                  secureTextEntry={!tekrarGorunur}
                  style={[styles.girdi, styles.girdiDolu]}
                />
                <Pressable
                  onPress={() => setTekrarGorunur((g) => !g)}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={tekrarGorunur ? "Şifreyi gizle" : "Şifreyi göster"}
                >
                  <Text style={styles.sifreDegeri}>{tekrarGorunur ? "Gizle" : "Göster"}</Text>
                </Pressable>
              </View>
            )}

            {kayitModu && sifreTekrar.length > 0 && sifre !== sifreTekrar && (
              <Text style={styles.eslesmez}>Şifreler henüz eşleşmiyor</Text>
            )}

            <Pressable
              onPress={() => modDegistir("sifirla")}
              hitSlop={8}
              accessibilityRole="button"
              style={styles.baglantiAlan}
            >
              <Text style={styles.baglanti}>Şifremi unuttum</Text>
            </Pressable>

            <Pressable
              onPress={gonder}
              disabled={yukleniyor}
              style={({ pressed }) => [
                styles.buton,
                yukleniyor && styles.butonSoluk,
                pressed && { transform: [{ scale: 0.98 }] },
              ]}
            >
              {yukleniyor ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.butonYazi}>{kayitModu ? "Hesap oluştur" : "Giriş yap"}</Text>
              )}
            </Pressable>
          </>
        )}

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
  merkez: {
    flex: 1,
    justifyContent: "center",
    gap: theme.spacing.sm,
    maxWidth: 480,
    width: "100%",
    alignSelf: "center",
  },
  manevrada: { gap: theme.spacing.sm },
  sekmeler: {
    flexDirection: "row",
    backgroundColor: theme.colors.ikincilYumusak,
    borderRadius: theme.radius.buton,
    padding: theme.spacing.xs,
    marginTop: theme.spacing.md,
  },
  sekme: {
    flex: 1,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.radius.buton,
    alignItems: "center",
  },
  sekmeAktif: { backgroundColor: theme.colors.vurgu },
  sekmeYazi: { fontFamily: theme.fonts.yari, fontSize: 16, color: theme.colors.ikincil },
  sekmeYaziAktif: { color: "#FFFFFF" },
  altYazi: { color: theme.colors.metinSolgun, marginTop: theme.spacing.sm, marginBottom: theme.spacing.sm },
  girdi: {
    fontFamily: theme.fonts.normal,
    fontSize: 16,
    color: theme.colors.ikincil,
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.buton,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  girdiDolu: { flex: 1 },
  sifreSatir: { flexDirection: "row", gap: theme.spacing.sm, alignItems: "center" },
  sifreDegeri: {
    fontFamily: theme.fonts.yari,
    fontSize: 14,
    color: theme.colors.metinSolgun,
    paddingHorizontal: theme.spacing.xs,
  },
  // Güç çubuğu
  guc: { gap: theme.spacing.xs },
  gucSatir: { flexDirection: "row", alignItems: "center", gap: theme.spacing.sm },
  gucCubuk: { flex: 1, flexDirection: "row", gap: theme.spacing.xs },
  gucPars: { flex: 1, height: 5, borderRadius: 3, backgroundColor: theme.colors.zeminAlt },
  gucYazi: { fontFamily: theme.fonts.kalin, fontSize: 12 },
  kriterSatir: { flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.xs },
  kriter: { fontFamily: theme.fonts.normal, fontSize: 12, color: theme.colors.metinSolgun },
  kriterDolu: { color: theme.colors.basari, fontFamily: theme.fonts.yari },
  eslesmez: { fontFamily: theme.fonts.normal, fontSize: 13, color: theme.colors.vurguAmber },
  // Şifre sıfırlama
  geciciKart: {
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.buton,
    borderWidth: 1,
    borderColor: theme.colors.vurgu,
    padding: theme.spacing.md,
    gap: theme.spacing.xs,
  },
  geciciEtiket: { fontFamily: theme.fonts.normal, fontSize: 12, color: theme.colors.metinSolgun },
  geciciSatir: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: theme.spacing.sm },
  geciciYazi: {
    fontFamily: theme.fonts.kalin,
    fontSize: 20,
    color: theme.colors.ikincil,
    letterSpacing: 1,
  },
  geciciKopyala: {
    backgroundColor: theme.colors.zeminAlt,
    borderRadius: theme.radius.yuvarlak,
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  geciciKopyalaYazi: { fontFamily: theme.fonts.kalin, fontSize: 13, color: theme.colors.ikincilYumusak },
  baglantiAlan: { alignSelf: "flex-end" },
  baglanti: {
    fontFamily: theme.fonts.yari,
    fontSize: 14,
    color: theme.colors.ikincilYumusak,
    textDecorationLine: "underline",
  },
  butonSoluk: { opacity: 0.7 },
  buton: {
    marginTop: theme.spacing.md,
    backgroundColor: theme.colors.vurgu,
    borderRadius: theme.radius.buton,
    paddingVertical: 18,
    alignItems: "center",
  },
  butonYazi: { fontFamily: theme.fonts.kalin, fontSize: 18, color: "#FFFFFF" },
  hata: {
    fontFamily: theme.fonts.normal,
    fontSize: 14,
    color: theme.colors.vurguCoral,
    marginTop: theme.spacing.sm,
  },
});
