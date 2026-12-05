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

  const sırala = (n) => [...n].sort((a, b) => new Date(b.guncelleme) - new Date(a.guncelleme));

  const filtrelenmis = useMemo(() =>
    sırala(notlar).filter(n => n.baslik.toLowerCase().includes(arama.toLowerCase())),
    [notlar, arama]
  );

  return (
    <Sayfa>
      <View style={styles.header}>
        <View style={styles.headerUst}>
          <Text style={theme.type.baslik}>Notlarım</Text>
          <View style={styles.filtreler}>
            <Text style={styles.filtreMetin}>En yeni</Text>
          </View>
        </View>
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
          altMetin="Notların burada birikir, tuval üzerinde zihin haritaları oluşturabilirsin."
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
            <View style={styles.kart}>
              <Pressable
                onPress={() => router.push(`/tuval/${item.id}`)}
                style={styles.kartAna}
              >
                <Text style={theme.type.altBaslik} numberOfLines={2}>
                  {item.baslik}
                </Text>
                <Text style={styles.alt}>{new Date(item.guncelleme).toLocaleDateString("tr-TR")}</Text>
              </Pressable>
              <Pressable onPress={() => sil(item)} style={styles.menuBtn}>
                <Text style={styles.menuNokta}>···</Text>
              </Pressable>
            </View>
          )}
          contentContainerStyle={styles.liste}
        />
      )}

      {/* FAB - Yeni Not */}
      <Pressable onPress={yeniNot} style={styles.fab}>
        <Svg width={28} height={28} viewBox="0 0 24 24">
          <Line x1="12" y1="5" x2="12" y2="19" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          <Line x1="5" y1="12" x2="19" y2="12" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        </Svg>
      </Pressable>
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: theme.spacing.xl, gap: theme.spacing.md },
  headerUst: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  filtreler: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
    backgroundColor: theme.colors.zeminAlt,
    borderRadius: theme.radius.kucuk
  },
  filtreMetin: { fontSize: 12, fontFamily: theme.fonts.yari, color: theme.colors.ikincilYumusak },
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
    ...theme.shadows.kucuk,
    flexDirection: "row",
    alignItems: "flex-start",
  },
  kartAna: { flex: 1, padding: theme.spacing.md, gap: theme.spacing.xs },
  alt: { fontFamily: theme.fonts.normal, fontSize: 12, color: theme.colors.metinSolgun },
  menuBtn: { padding: theme.spacing.sm },
  menuNokta: { fontSize: 20, color: theme.colors.ikincilYumusak, fontWeight: "bold" },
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
