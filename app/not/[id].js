import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { theme } from "@/theme";
import { api } from "@/services/api";
import { useToast } from "@/shared/toast/ToastContext";
import { onayAl } from "@/shared/onayAl";
import Sayfa from "@/shared/components/Sayfa";

export default function NotDetay() {
  const { id } = useLocalSearchParams();
  const toast = useToast();

  const [baslik, setBaslik] = useState("");
  const [icerik, setIcerik] = useState("");
  const [sahibi, setSahibi] = useState("");
  const [yukleniyor, setYukleniyor] = useState(true);
  const [kaydediliyor, setKaydediliyor] = useState(false);

  useEffect(() => {
    api
      .notGetir(id)
      .then((n) => {
        setBaslik(n.baslik);
        setIcerik(n.icerik);
        setSahibi(n.sahibi ?? "");
      })
      .catch((e) => toast(e.message, "hata"))
      .finally(() => setYukleniyor(false));
  }, [id, toast]);

  const geri = () => (router.canGoBack() ? router.back() : router.replace("/"));

  const kaydet = async () => {
    if (!baslik.trim()) {
      toast("Başlık boş olamaz", "hata");
      return;
    }
    setKaydediliyor(true);
    try {
      await api.notGuncelle(id, { baslik: baslik.trim(), icerik });
      toast("Not kaydedildi");
    } catch (e) {
      toast(e.message, "hata");
    } finally {
      setKaydediliyor(false);
    }
  };

  const sil = async () => {
    if (!(await onayAl("Bu not kalıcı olarak silinsin mi?"))) return;
    try {
      await api.notSil(id);
      toast("Not silindi");
      geri();
    } catch (e) {
      toast(e.message, "hata");
    }
  };

  if (yukleniyor) {
    return (
      <Sayfa kaydirilabilir={false}>
        <ActivityIndicator color={theme.colors.vurgu} />
      </Sayfa>
    );
  }

  return (
    <Sayfa kaydirilabilir={false}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.form}>
        <View style={styles.ust}>
          <Pressable onPress={geri} hitSlop={10}>
            <Text style={styles.geri}>← Geri</Text>
          </Pressable>
          <View style={styles.sag}>
            <Pressable onPress={() => router.push(`/tuval/${id}`)} hitSlop={10}>
              <Text style={styles.geri}>Tuval</Text>
            </Pressable>
            <Pressable onPress={sil} hitSlop={10}>
              <Text style={styles.sil}>Sil</Text>
            </Pressable>
            <Pressable onPress={kaydet} disabled={kaydediliyor} hitSlop={10}>
              <Text style={[styles.kaydet, kaydediliyor && { opacity: 0.5 }]}>Kaydet</Text>
            </Pressable>
          </View>
        </View>

        {!!sahibi && <Text style={styles.sahibi}>{sahibi} tarafından eklendi</Text>}

        <TextInput
          value={baslik}
          onChangeText={setBaslik}
          placeholder="Başlık"
          placeholderTextColor={theme.colors.metinSolgun}
          style={styles.baslikGirdi}
        />

        <TextInput
          value={icerik}
          onChangeText={setIcerik}
          placeholder="Notunu yaz…"
          placeholderTextColor={theme.colors.metinSolgun}
          multiline
          textAlignVertical="top"
          style={styles.icerikGirdi}
        />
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
    marginBottom: theme.spacing.md,
  },
  sag: { flexDirection: "row", gap: theme.spacing.lg, alignItems: "center" },
  geri: { fontFamily: theme.fonts.yari, fontSize: 16, color: theme.colors.metinSolgun },
  sil: { fontFamily: theme.fonts.yari, fontSize: 16, color: "#D9423A" },
  kaydet: { fontFamily: theme.fonts.kalin, fontSize: 16, color: theme.colors.vurgu },
  sahibi: { fontFamily: theme.fonts.normal, fontSize: 13, color: theme.colors.metinSolgun, marginBottom: theme.spacing.sm },
  baslikGirdi: {
    fontFamily: theme.fonts.yari,
    fontSize: 24,
    color: theme.colors.ikincil,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.sinir,
  },
  icerikGirdi: {
    flex: 1,
    fontFamily: theme.fonts.normal,
    fontSize: 17,
    lineHeight: 27,
    color: theme.colors.ikincil,
    paddingTop: theme.spacing.md,
  },
});