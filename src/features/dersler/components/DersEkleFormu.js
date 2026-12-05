import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { theme } from "@/theme";

// Grup adı serbest yazılır, önceki gruplar tek dokunuşla seçilebilir.
// Ders listesi her satıra bir ders olacak şekilde yazılır.
// Form, sınav kartının içine gömüldüğü için kenarlıksız, hafif çökmüş
// bir bölge olarak çizilir; zemin tonu girdiler kendiliğinden kontrast sağlar.
export default function DersEkleFormu({ mevcutGruplar, onEkle }) {
  const [grup, setGrup] = useState("");
  const [metin, setMetin] = useState("");

  const gonder = async () => {
    if (!metin.trim()) return;
    const ok = await onEkle(grup.trim() || "Genel", metin);
    if (ok) setMetin("");
  };

  return (
    <View style={styles.kart}>
      <Text style={theme.type.etiket}>Ders ekle</Text>

      <TextInput
        value={grup}
        onChangeText={setGrup}
        placeholder="Grup adı (örn. TYT, Vize, Genel)"
        placeholderTextColor={theme.colors.metinSolgun}
        style={styles.girdi}
      />

      {mevcutGruplar.length > 0 && (
        <View style={styles.chipler}>
          {mevcutGruplar.map((g) => (
            <Pressable
              key={g}
              onPress={() => setGrup(g)}
              style={[styles.chip, grup === g && styles.chipAktif]}
            >
              <Text style={[styles.chipYazi, grup === g && styles.chipYaziAktif]}>{g}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <TextInput
        value={metin}
        onChangeText={setMetin}
        placeholder={"Dersleri yaz, her satıra bir tane\nÖrn:\nTürkçe\nMatematik\nFizik"}
        placeholderTextColor={theme.colors.metinSolgun}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
        style={[styles.girdi, styles.cokSatir]}
      />

      <Pressable onPress={gonder} style={styles.buton}>
        <Text style={styles.butonYazi}>Dersleri ekle</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  kart: {
    backgroundColor: theme.colors.zeminAlt,
    borderRadius: theme.radius.kart,
    padding: theme.spacing.md,
  },
  girdi: {
    fontFamily: theme.fonts.normal,
    fontSize: 16,
    color: theme.colors.ikincil,
    backgroundColor: theme.colors.zemin,
    borderRadius: theme.radius.buton,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    marginTop: theme.spacing.sm,
  },
  cokSatir: { minHeight: 110 },
  chipler: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: theme.spacing.sm },
  chip: {
    backgroundColor: theme.colors.ikincilYumusak,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  chipAktif: { backgroundColor: theme.colors.ikincil },
  chipYazi: { fontFamily: theme.fonts.yari, fontSize: 13, color: theme.colors.ikincil },
  chipYaziAktif: { color: "#FFFFFF" },
  buton: {
    backgroundColor: theme.colors.vurgu,
    borderRadius: theme.radius.buton,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: theme.spacing.sm,
  },
  butonYazi: { fontFamily: theme.fonts.kalin, fontSize: 15, color: "#FFFFFF" },
});