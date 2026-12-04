import { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet, ScrollView, ActivityIndicator } from "react-native";
import { theme } from "@/theme";
import { api } from "@/services/api";
import { useToast } from "@/shared/toast/ToastContext";

export default function OzetPaneli({ odaId, onKapat }) {
  const toast = useToast();
  const [veri, setVeri] = useState(null);

  useEffect(() => {
    api.calismaOzet(odaId).then(setVeri).catch((e) => toast(e.message, "hata"));
  }, [odaId, toast]);

  const maksKonu = veri?.panel
    ? Math.max(1, ...veri.panel.flatMap((p) => p.dersler.map((d) => d.konu)))
    : 1;

  return (
    <View style={styles.perde}>
      <View style={styles.kutu}>
        <View style={styles.ust}>
          <Text style={theme.type.altBaslik}>Çalışma özeti</Text>
          <Pressable onPress={() => onKapat(!!veri?.hazir)} hitSlop={10}>
            <Text style={styles.kapat}>Kapat</Text>
          </Pressable>
        </View>

        {!veri ? (
          <ActivityIndicator color={theme.colors.vurgu} />
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={theme.type.etiket}>Senin çalışman</Text>
            {veri.benim.length === 0 ? (
              <Text style={styles.soluk}>Bu oturumda henüz konu tamamlamadın.</Text>
            ) : (
              veri.benim.map((g) => (
                <View key={g.ders} style={styles.grup}>
                  <Text style={styles.dersAd}>{g.ders}</Text>
                  {g.konular.map((k) => (
                    <Text key={k} style={styles.konu}>• {k}</Text>
                  ))}
                </View>
              ))
            )}

            {veri.hazir ? (
              <>
                <Text style={[theme.type.etiket, styles.ortakBaslik]}>Ortak panel</Text>
                {veri.panel.map((p) => (
                  <View key={p.kullanici_id} style={styles.kisi}>
                    <Text style={styles.kisiAd}>
                      {p.ad} · {p.toplamKonu} konu · {p.toplamNot} özet
                    </Text>
                    {p.dersler.map((d) => (
                      <View key={d.ders} style={styles.cubukSatir}>
                        <Text style={styles.cubukEtiket} numberOfLines={1}>{d.ders}</Text>
                        <View style={styles.cubukZemin}>
                          <View style={[styles.cubukDolu, { width: `${(d.konu / maksKonu) * 100}%` }]} />
                        </View>
                        <Text style={styles.cubukSayi}>{d.konu}/{d.not}</Text>
                      </View>
                    ))}
                  </View>
                ))}
              </>
            ) : (
              <Text style={[styles.soluk, styles.ortakBaslik]}>
                Herkes çalışmasını tamamlayınca ortak panel açılacak.
              </Text>
            )}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  perde: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(45, 42, 90, 0.35)",
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing.md,
    zIndex: 10,
  },
  kutu: {
    width: "100%",
    maxWidth: 560,
    maxHeight: "85%",
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    padding: theme.spacing.lg,
  },
  ust: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing.md,
  },
  kapat: { fontFamily: theme.fonts.yari, fontSize: 15, color: theme.colors.metinSolgun },
  soluk: { fontFamily: theme.fonts.normal, fontSize: 14, color: theme.colors.metinSolgun },
  grup: { marginTop: theme.spacing.sm },
  dersAd: { fontFamily: theme.fonts.yari, fontSize: 15, color: theme.colors.ikincil },
  konu: { fontFamily: theme.fonts.normal, fontSize: 14, color: theme.colors.ikincil, marginTop: 2 },
  ortakBaslik: { marginTop: theme.spacing.lg },
  kisi: { marginTop: theme.spacing.md },
  kisiAd: { fontFamily: theme.fonts.kalin, fontSize: 15, color: theme.colors.ikincil, marginBottom: 6 },
  cubukSatir: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  cubukEtiket: { width: 110, fontFamily: theme.fonts.normal, fontSize: 13, color: theme.colors.ikincil },
  cubukZemin: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.ikincilYumusak,
    overflow: "hidden",
  },
  cubukDolu: { height: "100%", backgroundColor: theme.colors.vurgu, borderRadius: 4 },
  cubukSayi: {
    width: 56,
    textAlign: "right",
    fontFamily: theme.fonts.yari,
    fontSize: 13,
    color: theme.colors.ikincil,
  },
});