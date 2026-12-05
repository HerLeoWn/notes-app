import { useCallback, useState, useMemo } from "react";
import { View, Text, Pressable, StyleSheet, TextInput, FlatList } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { theme } from "@/theme";
import { api } from "@/services/api";
import { useToast } from "@/shared/toast/ToastContext";
import { onayAl } from "@/shared/onayAl";
import Sayfa from "@/shared/components/Sayfa";
import BosDurum from "@/shared/components/BosDurum";
import Svg, { Path, Line, Circle } from "react-native-svg";

export default function Notlarim() {
  const toast = useToast();
  const [notlar, setNotlar] = useState([]);
  const [arama, setArama] = useState("");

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

  const filtrelenmis = useMemo(() =>
    notlar.filter(n => n.baslik.toLowerCase().includes(arama.toLowerCase())),
    [notlar, arama]
  );

  return (
    <Sayfa>
      <View style={styles.header}>
        <Text style={theme.type.baslik}>Notlarım</Text>
        <TextInput
          style={styles.arama}
          placeholder="Notlarda ara..."
          value={arama}
          onChangeText={setArama}
          placeholderTextColor={theme.colors.metinSolgun}
        />
      </View>

      {notlar.length === 0 ? (
        <BosDurum
          metin="Henüz not yok. Bir not açıp tuvalde düşünmeye başla."
          aksiyonMetni="İlk notunu oluştur"
          onAksiyon={yeniNot}
        />
      ) : (
        <FlatList
          data={filtrelenmis}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push(`/tuval/${item.id}`)}
              style={({ pressed }) => [styles.kart, pressed && { opacity: 0.8 }]}
            >
              <Text style={theme.type.altBaslik} numberOfLines={2}>
                {item.baslik}
              </Text>
              <Text style={styles.alt}>{new Date(item.guncelleme).toLocaleDateString("tr-TR")}</Text>
              <Pressable onPress={() => sil(item)} style={styles.silBtn}>
                <Text style={styles.silYazi}>Sil</Text>
              </Pressable>
            </Pressable>
          )}
          contentContainerStyle={styles.liste}
        />
      )}

      {/* FAB - Yeni Not */}
      <Pressable onPress={yeniNot} style={styles.fab}>
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Line x1="12" y1="5" x2="12" y2="19" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
          <Line x1="5" y1="12" x2="19" y2="12" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
        </Svg>
      </Pressable>
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: theme.spacing.xl, gap: theme.spacing.sm },
  arama: {
    backgroundColor: theme.colors.kart,
    padding: theme.spacing.md,
    borderRadius: theme.radius.buton,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    fontFamily: theme.fonts.normal,
  },
  liste: { gap: theme.spacing.md, paddingBottom: 100 },
  row: { gap: theme.spacing.md },
  kart: {
    flex: 1,
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    padding: theme.spacing.md,
    ...theme.shadows.kucuk,
    gap: theme.spacing.sm,
  },
  alt: { fontFamily: theme.fonts.normal, fontSize: 12, color: theme.colors.metinSolgun },
  silBtn: { marginTop: "auto", alignSelf: "flex-start", padding: 4 },
  silYazi: { color: theme.colors.vurguCoral, fontSize: 13, fontFamily: theme.fonts.yari },
  fab: {
    position: "absolute",
    right: 24,
    bottom: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: theme.colors.vurgu,
    alignItems: "center",
    justifyContent: "center",
    ...theme.shadows.buyuk,
  },
});
