import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { theme } from "@/theme";
import { api } from "@/services/api";
import { useToast } from "@/shared/toast/ToastContext";
import Sayfa from "@/shared/components/Sayfa";

export default function YeniNot() {
  const { konuId } = useLocalSearchParams();
  const toast = useToast();

  const [baslik, setBaslik] = useState("");
  const [icerik, setIcerik] = useState("");
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [hata, setHata] = useState("");

  const geri = () => (router.canGoBack() ? router.back() : router.replace("/notlar"));

  const kaydet = async () => {
    if (!baslik.trim()) {
      setHata("Başlık boş olamaz");
      return;
    }
    setKaydediliyor(true);
    setHata("");
    try {
      const sonuc = await api.notEkle({
        baslik: baslik.trim(),
        icerik,
        konuId: konuId ? Number(konuId) : null,
      });
      toast("Not eklendi");
      router.replace(`/tuval/${sonuc.id}`);
    } catch (e) {
      setHata(`Kaydedilemedi: ${e.message}`);
    } finally {
      setKaydediliyor(false);
    }
  };

  return (
    <Sayfa kaydirilabilir={false}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.form}
      >
        <View style={styles.ust}>
          <Pressable onPress={geri}>
            <Text style={styles.geri}>İptal</Text>
          </Pressable>
          <Text style={theme.type.altBaslik}>Yeni not</Text>
          <Pressable onPress={kaydet} disabled={kaydediliyor}>
            <Text style={[styles.kaydet, kaydediliyor && { opacity: 0.5 }]}>Kaydet</Text>
          </Pressable>
        </View>

        <TextInput
          placeholder="Başlık"
          placeholderTextColor={theme.colors.metinSolgun}
          value={baslik}
          onChangeText={setBaslik}
          style={styles.baslikGirdi}
        />

        <TextInput
          placeholder="Notunu yaz…"
          placeholderTextColor={theme.colors.metinSolgun}
          value={icerik}
          onChangeText={setIcerik}
          multiline
          textAlignVertical="top"
          style={styles.icerikGirdi}
        />

        {!!hata && <Text style={styles.hata}>{hata}</Text>}
      </KeyboardAvoidingView>
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  form: { flex: 1 },
  ust: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing.lg,
  },
  geri: { fontFamily: theme.fonts.normal, fontSize: 16, color: theme.colors.metinSolgun },
  kaydet: { fontFamily: theme.fonts.kalin, fontSize: 16, color: theme.colors.vurgu },
  baslikGirdi: {
    fontFamily: theme.fonts.yari,
    fontSize: 22,
    color: theme.colors.ikincil,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.sinir,
  },
  icerikGirdi: {
    flex: 1,
    fontFamily: theme.fonts.normal,
    fontSize: 16,
    lineHeight: 26,
    color: theme.colors.ikincil,
    paddingTop: theme.spacing.md,
  },
  hata: { fontFamily: theme.fonts.normal, fontSize: 13, color: "#D9423A", marginTop: theme.spacing.sm },
});