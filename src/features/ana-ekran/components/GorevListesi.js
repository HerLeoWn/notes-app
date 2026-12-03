import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { theme } from "@/theme";

export default function GorevListesi({ gorevler, onEkle, onDurum, onSil }) {
  const [metin, setMetin] = useState("");

  const gonder = () => {
    if (!metin.trim()) return;
    onEkle(metin.trim());
    setMetin("");
  };

  return (
    <View>
      <View style={styles.girisSatiri}>
        <TextInput
          value={metin}
          onChangeText={setMetin}
          onSubmitEditing={gonder}
          placeholder="Bugün ne yapacaksın?"
          placeholderTextColor={theme.colors.metinSolgun}
          style={styles.girdi}
        />
        <Pressable onPress={gonder} style={styles.ekleButon}>
          <Text style={styles.ekleYazi}>Ekle</Text>
        </Pressable>
      </View>

      {gorevler.length === 0 ? (
        <Text style={styles.bos}>Bugün için henüz görev yok.</Text>
      ) : (
        gorevler.map((g) => (
          <View key={g.id} style={styles.satir}>
            <Pressable onPress={() => onDurum(g.id, !g.tamamlandi)} style={styles.anaAlan}>
              <View style={[styles.onay, g.tamamlandi && styles.onayDolu]}>
                {g.tamamlandi && <Text style={styles.tik}>✓</Text>}
              </View>
              <Text style={[styles.yazi, g.tamamlandi && styles.tamam]}>{g.baslik}</Text>
            </Pressable>
            {g.sahibi && <Text style={styles.sahip}>{g.sahibi}</Text>}
            {g.gecmis && <Text style={styles.gecmis}>önceki gün</Text>}
            <Pressable onPress={() => onSil(g.id)} hitSlop={8}>
              <Text style={styles.sil}>×</Text>
            </Pressable>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  gecmis: { fontFamily: theme.fonts.normal, fontSize: 12, color: theme.colors.metinSolgun },
  girisSatiri: { flexDirection: "row", gap: theme.spacing.sm, marginTop: theme.spacing.sm },
  girdi: {
    flex: 1,
    fontFamily: theme.fonts.normal,
    fontSize: 17,
    color: theme.colors.ikincil,
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.buton,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  ekleButon: {
    backgroundColor: theme.colors.vurgu,
    borderRadius: theme.radius.buton,
    paddingHorizontal: 22,
    justifyContent: "center",
  },
  ekleYazi: { fontFamily: theme.fonts.kalin, fontSize: 16, color: "#FFFFFF" },
  bos: { fontFamily: theme.fonts.normal, fontSize: 16, color: theme.colors.metinSolgun, marginTop: theme.spacing.md },
  satir: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.buton,
    padding: theme.spacing.md,
    marginTop: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    gap: theme.spacing.sm,
  },
  anaAlan: { flex: 1, flexDirection: "row", alignItems: "center", gap: theme.spacing.sm },
  onay: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: theme.colors.vurgu,
    alignItems: "center",
    justifyContent: "center",
  },
  onayDolu: { backgroundColor: theme.colors.vurgu },
  tik: { color: "#FFFFFF", fontFamily: theme.fonts.kalin, fontSize: 14 },
  yazi: { flex: 1, fontFamily: theme.fonts.yari, fontSize: 17, color: theme.colors.ikincil },
  tamam: { textDecorationLine: "line-through", color: theme.colors.metinSolgun },
  sahip: {
    fontFamily: theme.fonts.yari,
    fontSize: 12,
    color: theme.colors.ikincil,
    backgroundColor: theme.colors.ikincilYumusak,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: "hidden",
  },
  sil: { fontSize: 22, color: theme.colors.metinSolgun, paddingHorizontal: 4 },
});