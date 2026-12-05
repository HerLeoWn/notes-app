import { View, Text, Pressable, StyleSheet } from "react-native";
import { theme } from "@/theme";
import BosDurum from "@/shared/components/BosDurum";

// Gün anahtarı ve etiketi: en son iki gün "Bugün"/"Dün", gerisi "06 Ağu" biçiminde
const gunAnahtari = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const gunEtiketi = (anahtar) => {
  const bugun = new Date();
  const dun = new Date();
  dun.setDate(dun.getDate() - 1);
  if (anahtar === gunAnahtari(bugun)) return "Bugün";
  if (anahtar === gunAnahtari(dun)) return "Dün";
  const [y, a, g] = anahtar.split("-");
  return new Date(Number(y), Number(a), Number(g)).toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "short",
  });
};

export default function HareketAkisi({ hareketler, onSil, onTumunuTemizle }) {
  // Hareketler zamanlarına göre sıralı gelir; gün başlıkları sırayı korur
  const gruplar = hareketler.reduce((acc, h) => {
    const anahtar = gunAnahtari(new Date(h.zaman));
    if (!acc[anahtar]) acc[anahtar] = [];
    acc[anahtar].push(h);
    return acc;
  }, {});
  const grupListesi = Object.entries(gruplar);

  return (
    <View>
      {hareketler.length > 0 && (
        <Pressable
          onPress={onTumunuTemizle}
          style={styles.temizleAlan}
          hitSlop={8}
          accessibilityRole="button"
        >
          <Text style={styles.temizle}>Tümünü temizle</Text>
        </Pressable>
      )}

      {hareketler.length === 0 ? (
        <BosDurum metin="Henüz hareket yok. İlk adımı sen at." />
      ) : (
        <View style={styles.liste}>
          {grupListesi.map(([anahtar, liste]) => (
            <View key={anahtar} style={styles.grup}>
              <Text style={styles.gunBaslik}>{gunEtiketi(anahtar)}</Text>
              {liste.map((h) => (
                <View key={h.id} style={styles.satir}>
                  <View style={styles.nokta} />
                  <Text style={styles.metin}>
                    <Text style={styles.isim}>{h.kullanici}</Text> {h.metin}
                  </Text>
                  <Text style={styles.saat}>
                    {new Date(h.zaman).toLocaleTimeString("tr-TR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </Text>
                  <Pressable
                    onPress={() => onSil(h.id)}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Hareketi sil"
                  >
                    <Text style={styles.sil}>×</Text>
                  </Pressable>
                </View>
              ))}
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
  liste: { marginTop: theme.spacing.sm, gap: theme.spacing.md },
  grup: { gap: theme.spacing.sm },
  gunBaslik: {
    fontFamily: theme.fonts.kalin,
    fontSize: 13,
    color: theme.colors.ikincilYumusak,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  satir: { flexDirection: "row", alignItems: "center", gap: theme.spacing.sm },
  nokta: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.vurgu },
  metin: { flex: 1, fontFamily: theme.fonts.normal, fontSize: 15, color: theme.colors.ikincil },
  isim: { fontFamily: theme.fonts.kalin, color: theme.colors.vurgu },
  saat: { fontFamily: theme.fonts.normal, fontSize: 12, color: theme.colors.metinSolgun },
  sil: { fontSize: 20, color: theme.colors.metinSolgun, paddingHorizontal: 4 },
});
