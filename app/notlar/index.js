import { useCallback, useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { theme } from "@/theme";
import { api } from "@/services/api";
import { useToast } from "@/shared/toast/ToastContext";
import Sayfa from "@/shared/components/Sayfa";

export default function Notlarim() {
  const toast = useToast();
  const [notlar, setNotlar] = useState([]);

  useFocusEffect(
    useCallback(() => {
      api.notlar().then(setNotlar).catch((e) => toast(e.message, "hata"));
    }, [toast])
  );

  const geri = () => (router.canGoBack() ? router.back() : router.replace("/"));

  return (
    <Sayfa>
      <View style={styles.ust}>
        <Pressable onPress={geri}>
          <Text style={styles.geri}>← Geri</Text>
        </Pressable>
        <Pressable onPress={() => router.push("/not/yeni")} style={styles.buton}>
          <Text style={styles.butonYazi}>+ Yeni not</Text>
        </Pressable>
      </View>

      <Text style={theme.type.baslik}>Notlarım</Text>

      {notlar.length === 0 ? (
        <Text style={styles.bos}>Henüz not yok. Yukarıdaki düğmeyle ilk notunu ekle.</Text>
      ) : (
        <View style={styles.liste}>
          {notlar.map((n) => (
            <Pressable
              key={n.id}
              onPress={() => router.push(`/not/${n.id}`)}
              style={({ pressed }) => [styles.kart, pressed && { opacity: 0.85 }]}
            >
              <Text style={theme.type.altBaslik} numberOfLines={2}>
                {n.baslik}
              </Text>
              <Text style={styles.alt}>
                {n.sahibi ?? "Bilinmeyen"} · {new Date(n.guncelleme).toLocaleDateString("tr-TR")}
              </Text>
            </Pressable>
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
    borderRadius: theme.radius.buton,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  butonYazi: { fontFamily: theme.fonts.kalin, fontSize: 15, color: "#FFFFFF" },
  bos: { fontFamily: theme.fonts.normal, fontSize: 16, color: theme.colors.metinSolgun, marginTop: theme.spacing.md },
  liste: { marginTop: theme.spacing.md, gap: theme.spacing.sm },
  kart: {
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  alt: { fontFamily: theme.fonts.normal, fontSize: 13, color: theme.colors.metinSolgun, marginTop: 6 },
});