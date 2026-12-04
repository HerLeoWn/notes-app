import { useState } from "react";
import { View, Text, TextInput, Pressable, ActivityIndicator, StyleSheet } from "react-native";
import { theme } from "@/theme";
import Sayfa from "@/shared/components/Sayfa";
import { useKullanici } from "@/shared/kullanici/KullaniciContext";

export default function Giris() {
  const { girisYap, kayitOl } = useKullanici();
  const [mod, setMod] = useState("giris"); // "giris" ya da "kayit"
  const [ad, setAd] = useState("");
  const [sifre, setSifre] = useState("");
  const [sifreTekrar, setSifreTekrar] = useState("");
  const [hata, setHata] = useState("");
  const [yukleniyor, setYukleniyor] = useState(false);
  const [sifreGorunur, setSifreGorunur] = useState(false);

  const kayitModu = mod === "kayit";

  const modDegistir = (yeni) => {
    setMod(yeni);
    setHata("");
  };

  const gonder = async () => {
    const temizAd = ad.trim();
    if (!temizAd) return setHata("Adını yaz");
    if (sifre.length < 6) return setHata("Şifre en az 6 karakter olmalı");
    if (kayitModu && sifre !== sifreTekrar) return setHata("Şifreler eşleşmiyor");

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

  return (
    <Sayfa kaydirilabilir={false}>
      <View style={styles.merkez}>
        <Text style={theme.type.logo}>NotEs</Text>

        <View style={styles.sekmeler}>
          <Pressable
            onPress={() => modDegistir("giris")}
            style={[styles.sekme, !kayitModu && styles.sekmeAktif]}
          >
            <Text style={[styles.sekmeYazi, !kayitModu && styles.sekmeYaziAktif]}>Giriş yap</Text>
          </Pressable>
          <Pressable
            onPress={() => modDegistir("kayit")}
            style={[styles.sekme, kayitModu && styles.sekmeAktif]}
          >
            <Text style={[styles.sekmeYazi, kayitModu && styles.sekmeYaziAktif]}>Kayıt ol</Text>
          </Pressable>
        </View>

        <Text style={[theme.type.govdeKucuk, styles.altYazi]}>
          {kayitModu
            ? "Adını ve bir şifre belirle. Bu isim bir kez alınır."
            : "Adın ve şifrenle giriş yap."}
        </Text>

        <TextInput
          value={ad}
          onChangeText={setAd}
          placeholder="Adın"
          placeholderTextColor={theme.colors.metinSolgun}
          autoCapitalize="words"
          style={styles.girdi}
        />

        <View style={styles.sifreSatir}>
          <TextInput
            value={sifre}
            onChangeText={setSifre}
            placeholder="Şifre"
            placeholderTextColor={theme.colors.metinSolgun}
            secureTextEntry={!sifreGorunur}
            style={[styles.girdi, { flex: 1 }]}
          />
          <Pressable onPress={() => setSifreGorunur((g) => !g)} hitSlop={10} accessibilityRole="button">
            <Text style={styles.sifreDegeri}>{sifreGorunur ? "Gizle" : "Göster"}</Text>
          </Pressable>
        </View>

        {kayitModu && (
          <TextInput
            value={sifreTekrar}
            onChangeText={setSifreTekrar}
            onSubmitEditing={gonder}
            placeholder="Şifre tekrar"
            placeholderTextColor={theme.colors.metinSolgun}
            secureTextEntry
            style={styles.girdi}
          />
        )}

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

        {!!hata && (
          <Text style={styles.hata} accessibilityRole="text" accessibilityLiveRegion="polite">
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
  sekmeler: {
    flexDirection: "row",
    backgroundColor: theme.colors.ikincilYumusak,
    borderRadius: theme.radius.buton,
    padding: 4,
    marginTop: theme.spacing.md,
  },
  sekme: { flex: 1, paddingVertical: 12, borderRadius: 16, alignItems: "center" },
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
  sifreSatir: { flexDirection: "row", gap: theme.spacing.sm, alignItems: "center" },
  sifreDegeri: { fontFamily: theme.fonts.yari, fontSize: 14, color: theme.colors.metinSolgun, paddingHorizontal: 4 },
  butonSoluk: { opacity: 0.7 },
  buton: {
    marginTop: theme.spacing.md,
    backgroundColor: theme.colors.vurgu,
    borderRadius: theme.radius.buton,
    paddingVertical: 18,
    alignItems: "center",
  },
  butonYazi: { fontFamily: theme.fonts.kalin, fontSize: 18, color: "#FFFFFF" },
  hata: { fontFamily: theme.fonts.normal, fontSize: 14, color: theme.colors.vurguCoral, marginTop: theme.spacing.sm },
});