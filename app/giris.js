import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { theme } from "@/theme";
import Sayfa from "@/shared/components/Sayfa";
import { useKullanici } from "@/shared/kullanici/KullaniciContext";

export default function Giris() {
  const { girisYap } = useKullanici();
  const [ad, setAd] = useState("");
  const [hata, setHata] = useState("");
  const [yukleniyor, setYukleniyor] = useState(false);

  const gonder = async () => {
    const temiz = ad.trim();
    if (!temiz) return setHata("Adını yazmalısın");
    setYukleniyor(true);
    setHata("");
    try {
      await girisYap(temiz);
    } catch (e) {
      setHata(`Giriş yapılamadı: ${e.message}`);
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <Sayfa kaydirilabilir={false}>
      <View style={styles.merkez}>
        <Text style={theme.type.logo}>NotEs</Text>
        <Text style={[theme.type.baslik, styles.bosluk]}>Hoş geldin</Text>
        <Text style={[theme.type.govde, styles.altYazi]}>
          Adını yaz. Daha önce girdiysen hesabın açılır, değilse yeni bir hesap oluşur.
        </Text>

        <TextInput
          value={ad}
          onChangeText={setAd}
          onSubmitEditing={gonder}
          placeholder="Adın"
          placeholderTextColor={theme.colors.metinSolgun}
          autoCapitalize="words"
          style={styles.girdi}
        />

        <Pressable
          onPress={gonder}
          disabled={yukleniyor}
          style={({ pressed }) => [styles.buton, pressed && { transform: [{ scale: 0.98 }] }]}
        >
          <Text style={styles.butonYazi}>{yukleniyor ? "Bekle…" : "Devam et"}</Text>
        </Pressable>

        {!!hata && <Text style={styles.hata}>{hata}</Text>}
      </View>
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  merkez: { flex: 1, justifyContent: "center", gap: theme.spacing.sm, maxWidth: 480, width: "100%", alignSelf: "center" },
  bosluk: { marginTop: theme.spacing.md },
  altYazi: { color: theme.colors.metinSolgun, marginBottom: theme.spacing.lg },
  girdi: {
    fontFamily: theme.fonts.yari,
    fontSize: 20,
    color: theme.colors.ikincil,
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.buton,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  buton: {
    marginTop: theme.spacing.md,
    backgroundColor: theme.colors.vurgu,
    borderRadius: theme.radius.buton,
    paddingVertical: 18,
    alignItems: "center",
  },
  butonYazi: { fontFamily: theme.fonts.kalin, fontSize: 18, color: "#FFFFFF" },
  hata: { fontFamily: theme.fonts.normal, fontSize: 14, color: "#D9423A", marginTop: theme.spacing.sm },
});