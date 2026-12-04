import { View, Text, Pressable, StyleSheet } from "react-native";
import { theme } from "@/theme";
import BosDurum from "@/shared/components/BosDurum";

export default function HareketAkisi({ hareketler, onSil, onTumunuTemizle }) {
  return (
    <View>
      {hareketler.length > 0 && (
        <Pressable onPress={onTumunuTemizle} style={styles.temizleAlan} hitSlop={8}>
          <Text style={styles.temizle}>Tümünü temizle</Text>
        </Pressable>
      )}

      {hareketler.length === 0 ? (
        <BosDurum metin="Henüz hareket yok. İlk adımı sen at." />
      ) : (
        <View style={styles.liste}>
          {hareketler.map((h) => (
            <View key={h.id} style={styles.satir}>
              <View style={styles.nokta} />
              <Text style={styles.metin}>
                <Text style={styles.isim}>{h.kullanici}</Text> {h.metin}
              </Text>
              <Text style={styles.saat}>
                {new Date(h.zaman).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}
              </Text>
              <Pressable onPress={() => onSil(h.id)} hitSlop={10}>
                <Text style={styles.sil}>×</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  temizleAlan: { alignSelf: "flex-end", marginTop: theme.spacing.xs },
  temizle: { fontFamily: theme.fonts.yari, fontSize: 13, color: theme.colors.metinSolgun },
  liste: { marginTop: theme.spacing.sm, gap: theme.spacing.sm },
  satir: { flexDirection: "row", alignItems: "center", gap: theme.spacing.sm },
  nokta: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.vurgu },
  metin: { flex: 1, fontFamily: theme.fonts.normal, fontSize: 15, color: theme.colors.ikincil },
  isim: { fontFamily: theme.fonts.kalin, color: theme.colors.vurgu },
  saat: { fontFamily: theme.fonts.normal, fontSize: 12, color: theme.colors.metinSolgun },
  sil: { fontSize: 20, color: theme.colors.metinSolgun, paddingHorizontal: 4 },
});