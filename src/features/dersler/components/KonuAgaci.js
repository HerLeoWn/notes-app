import { useState } from "react";
import { View, Text, Pressable, TextInput, StyleSheet } from "react-native";
import { router } from "expo-router";
import { theme } from "@/theme";
import { api } from "@/services/api";

function KonuSatiri({ konu, derinlik, eylemler }) {
  const [altAcik, setAltAcik] = useState(false);
  const [metin, setMetin] = useState("");

  const altKaydet = () => {
    if (!metin.trim()) return;
    eylemler.onAltEkle(konu.id, metin.trim());
    setMetin("");
    setAltAcik(false);
  };

  const notAc = async () => {
    try {
      // Önce bu konuya bağlı mevcut notu ara: varsa onu aç, yoksa oluştur.
      // Böylece ikinci tıkta bomboş tuval yerine kaydedilen not görünür.
      const notlar = await api.notlar();
      const mevcut = notlar.find(
        (n) => n.konu_id != null && String(n.konu_id) === String(konu.id)
      );
      if (mevcut) {
        router.push({ pathname: `/tuval/${mevcut.id}`, params: { baslik: mevcut.baslik } });
      } else {
        const n = await api.notEkle({ konuId: konu.id, baslik: konu.ad });
        router.push({ pathname: `/tuval/${n.id}`, params: { baslik: konu.ad } });
      }
    } catch (e) {
      eylemler.onHata?.(e.message);
    }
  };

  return (
    <View>
      <View style={[styles.satir, { marginLeft: derinlik * 18 }]}>
        <Pressable
          onPress={() => eylemler.onDurum(konu.id, !konu.tamamlandi)}
          style={[styles.onay, konu.tamamlandi && styles.onayDolu]}
        >
          {konu.tamamlandi && <Text style={styles.tik}>✓</Text>}
        </Pressable>

        <Text style={[styles.ad, konu.tamamlandi && styles.tamam]} numberOfLines={2}>
          {konu.ad}
        </Text>

        <View style={styles.eylemler}>
          <Pressable onPress={() => eylemler.onCalis(konu)} hitSlop={12} style={styles.eylemButon}>
            <Text style={styles.eylemYazi}>Bugün</Text>
          </Pressable>
          <Pressable onPress={notAc} hitSlop={12} style={styles.eylemButon}>
            <Text style={styles.eylemYazi}>Not</Text>
          </Pressable>
          <Pressable onPress={() => setAltAcik((v) => !v)} hitSlop={12} style={[styles.eylemButon, styles.altEkle]}>
            <Text style={[styles.eylemYazi, styles.altEkleYazi]}>+ Alt</Text>
          </Pressable>
        </View>
        <Pressable onPress={() => eylemler.onSil(konu)} hitSlop={12} style={styles.silBtn}>
          <Text style={styles.sil}>Sil</Text>
        </Pressable>
      </View>

      {altAcik && (
        <View style={[styles.altGiris, { marginLeft: (derinlik + 1) * 18 }]}>
          <TextInput
            value={metin}
            onChangeText={setMetin}
            onSubmitEditing={altKaydet}
            placeholder="Alt konu adı"
            placeholderTextColor={theme.colors.metinSolgun}
            style={styles.girdi}
          />
          <Pressable onPress={altKaydet} style={styles.ekleBtn}>
            <Text style={styles.ekleYazi}>Ekle</Text>
          </Pressable>
        </View>
      )}

      {konu.alt.map((a) => (
        <KonuSatiri key={a.id} konu={a} derinlik={derinlik + 1} eylemler={eylemler} />
      ))}
    </View>
  );
}

export default function KonuAgaci({ agac, eylemler }) {
  return agac.map((k) => <KonuSatiri key={k.id} konu={k} derinlik={0} eylemler={eylemler} />);
}

const styles = StyleSheet.create({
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
  ad: { flex: 1, fontFamily: theme.fonts.yari, fontSize: 16, color: theme.colors.ikincil },
  tamam: { textDecorationLine: "line-through", color: theme.colors.metinSolgun },
  eylemler: { flexDirection: "row", gap: 6 },
  eylemButon: { paddingHorizontal: 8, paddingVertical: 4, backgroundColor: theme.colors.ikincilYumusak, borderRadius: theme.radius.buton },
  eylemYazi: { fontFamily: theme.fonts.yari, fontSize: 12, color: theme.colors.ikincil },
  altEkle: { backgroundColor: theme.colors.vurgu + "20" },
  altEkleYazi: { color: theme.colors.vurgu },
  silBtn: { marginLeft: 8, paddingHorizontal: 8 },
  sil: { fontFamily: theme.fonts.yari, fontSize: 12, color: theme.colors.vurguCoral },
  altGiris: { flexDirection: "row", gap: theme.spacing.sm, marginTop: theme.spacing.sm },
  girdi: {
    flex: 1,
    fontFamily: theme.fonts.normal,
    fontSize: 15,
    color: theme.colors.ikincil,
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.buton,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  ekleBtn: {
    backgroundColor: theme.colors.vurgu,
    borderRadius: theme.radius.buton,
    paddingHorizontal: 16,
    justifyContent: "center",
  },
  ekleYazi: { fontFamily: theme.fonts.kalin, fontSize: 14, color: "#FFFFFF" },
});