import { useCallback, useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { theme } from "@/theme";
import { api } from "@/services/api";
import { useToast } from "@/shared/toast/ToastContext";
import { onayAl } from "@/shared/onayAl";
import Sayfa from "@/shared/components/Sayfa";

export default function Notlarim() {
  const toast = useToast();
  const [notlar, setNotlar] = useState([]);

  const yenile = useCallback(() => {
    api.notlar().then(setNotlar).catch((e) => toast(e.message, "hata"));
  }, [toast]);

  useFocusEffect(
    useCallback(() => {
      yenile();
    }, [yenile])
  );

  const yeniNot = async () => {
    try {
      const n = await api.notEkle({});
      router.push(`/tuval/${n.id}`);
    } catch (e) {
      toast(e.message, "hata");
    }
  };

  const sil = async (n) => {
    if (!(await onayAl(`"${n.baslik}" notu ve tuvali kalıcı olarak silinsin mi?`))) return;
    try {
      await api.notSil(n.id);
      toast("Not silindi");
      yenile();
    } catch (e) {
      toast(e.message, "hata");
    }
  };

  const geri = () => (router.canGoBack() ? router.back() : router.replace("/"));

  return (
    <Sayfa>
      <View style={styles.ust}>
        <Pressable onPress={geri}>
          <Text style={styles.geri}>← Geri</Text>
        </Pressable>
        <Pressable onPress={yeniNot} style={styles.buton}>
          <Text style={styles.butonYazi}>+ Yeni not</Text>
        </Pressable>
      </View>

      <Text style={theme.type.baslik}>Notlarım</Text>

      {notlar.length === 0 ? (
        <View style={styles.bosKutu}>
            <Text style={styles.bos}>Henüz not yok. Bir not açıp tuvalde düşünmeye başla.</Text>
            <Pressable onPress={yeniNot} style={styles.bosButon}>
            <Text style={styles.bosButonYazi}>İlk notunu oluştur</Text>
            </Pressable>
        </View>
        ) : (
        <View style={styles.liste}>
          {notlar.map((n) => (
            <View key={n.id} style={styles.kart}>
              <Pressable
                onPress={() => router.push(`/tuval/${n.id}`)}
                style={({ pressed }) => [styles.kartAna, pressed && { opacity: 0.85 }]}
              >
                <Text style={theme.type.altBaslik} numberOfLines={2}>
                  {n.baslik}
                </Text>
                <Text style={styles.alt}>
                  {n.sahibi ?? "Bilinmeyen"} · {new Date(n.guncelleme).toLocaleDateString("tr-TR")}
                </Text>
              </Pressable>

              <Pressable onPress={() => sil(n)} hitSlop={10} style={styles.silAlan}>
                <Text style={styles.sil}>Sil</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  ust: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing.md,
  },
  geri: { fontFamily: theme.fonts.yari, fontSize: 16, color: theme.colors.metinSolgun },
  buton: {
    backgroundColor: theme.colors.vurgu,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  butonYazi: { fontFamily: theme.fonts.kalin, fontSize: 15, color: "#FFFFFF" },
    bos: { fontFamily: theme.fonts.normal, fontSize: 15, color: theme.colors.metinSolgun },
    bosKutu: {
    marginTop: theme.spacing.md,
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    gap: theme.spacing.sm,
    alignItems: "flex-start",
    },
    bosButon: {
    backgroundColor: theme.colors.vurgu,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 18,
    },
    bosButonYazi: { fontFamily: theme.fonts.kalin, fontSize: 14, color: "#FFFFFF" },
    liste: { marginTop: theme.spacing.md, gap: theme.spacing.sm },
    kart: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    paddingLeft: theme.spacing.md,
    overflow: "hidden",
  },
  kartAna: { flex: 1, paddingVertical: theme.spacing.md, paddingRight: theme.spacing.md },
  alt: {
    fontFamily: theme.fonts.normal,
    fontSize: 13,
    color: theme.colors.metinSolgun,
    marginTop: 6,
  },
  silAlan: {
    paddingHorizontal: theme.spacing.md,
    alignSelf: "stretch",
    justifyContent: "center",
    borderLeftWidth: 1,
    borderLeftColor: theme.colors.sinir,
  },
  sil: { fontFamily: theme.fonts.yari, fontSize: 14, color: theme.colors.vurguCoral },
});