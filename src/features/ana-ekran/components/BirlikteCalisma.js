import { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { theme } from "@/theme";

const SURELER = [25, 45, 60];

// Her saniye güncellenen geri sayım
function KalanSure({ bitis }) {
  const [simdi, setSimdi] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setSimdi(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const kalan = Math.max(0, Math.floor((new Date(bitis) - simdi) / 1000));
  const dk = String(Math.floor(kalan / 60)).padStart(2, "0");
  const sn = String(kalan % 60).padStart(2, "0");
  return <Text style={styles.sayac}>{dk}:{sn}</Text>;
}

export default function BirlikteCalisma({ oturumlar, benimId, onBaslat, onBitir, onKatil }) {
  const [dakika, setDakika] = useState(25);
  const benim = oturumlar.find((o) => o.kullanici_id === benimId);
  const digerleri = oturumlar.filter((o) => o.kullanici_id !== benimId);

  return (
    <View style={styles.kart}>
      <Text style={theme.type.altBaslik}>Birlikte çalış</Text>

      {benim ? (
        <View style={styles.satir}>
          <View style={styles.bilgi}>
            <Text style={styles.metin}>Çalışıyorsun</Text>
            <KalanSure bitis={benim.bitis} />
          </View>
          <Pressable onPress={onBitir} style={styles.ikincil}>
            <Text style={styles.ikincilYazi}>Bitir</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.sureler}>
            {SURELER.map((s) => (
              <Pressable
                key={s}
                onPress={() => setDakika(s)}
                style={[styles.chip, dakika === s && styles.chipAktif]}
              >
                <Text style={[styles.chipYazi, dakika === s && styles.chipYaziAktif]}>{s} dk</Text>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={() => onBaslat(dakika)} style={styles.buton}>
            <Text style={styles.butonYazi}>Başlat</Text>
          </Pressable>
        </>
      )}

      {digerleri.map((o) => (
        <View key={o.id} style={[styles.satir, styles.diger]}>
          <View style={styles.bilgi}>
            <Text style={styles.metin}>{o.kullanici} çalışıyor</Text>
            <KalanSure bitis={o.bitis} />
          </View>
          <Pressable onPress={() => onKatil(o.id)} style={styles.buton}>
            <Text style={styles.butonYazi}>Katıl</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  kart: {
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    padding: theme.spacing.lg,
    marginTop: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    gap: theme.spacing.sm,
  },
  sureler: { flexDirection: "row", gap: theme.spacing.sm, marginTop: theme.spacing.sm },
  chip: {
    backgroundColor: theme.colors.ikincilYumusak,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  chipAktif: { backgroundColor: theme.colors.ikincil },
  chipYazi: { fontFamily: theme.fonts.yari, fontSize: 14, color: theme.colors.ikincil },
  chipYaziAktif: { color: "#FFFFFF" },
  buton: {
    backgroundColor: theme.colors.vurgu,
    borderRadius: theme.radius.buton,
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: "center",
    marginTop: theme.spacing.sm,
  },
  butonYazi: { fontFamily: theme.fonts.kalin, fontSize: 15, color: "#FFFFFF" },
  ikincil: {
    backgroundColor: theme.colors.ikincilYumusak,
    borderRadius: theme.radius.buton,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  ikincilYazi: { fontFamily: theme.fonts.yari, fontSize: 14, color: theme.colors.ikincil },
  satir: { flexDirection: "row", alignItems: "center", gap: theme.spacing.sm },
  diger: {
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.sinir,
  },
  bilgi: { flex: 1 },
  metin: { fontFamily: theme.fonts.yari, fontSize: 15, color: theme.colors.ikincil },
  sayac: { fontFamily: theme.fonts.kalin, fontSize: 26, color: theme.colors.vurgu, marginTop: 2 },
});