import { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { theme } from "@/theme";
import { durumHesapla } from "@/features/calisma/pomodoro";

const sureYazi = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export default function CalismaKarti({
  durum,
  benimBitirdi,
  onBaslat,
  onKatil,
  onBitir,
  onKisiselBaslat,
}) {
  const [simdi, setSimdi] = useState(Date.now());
  const sayacVar = !!(durum.oda || durum.kisisel);

  useEffect(() => {
    if (!sayacVar) return;
    const t = setInterval(() => setSimdi(Date.now()), 1000);
    return () => clearInterval(t);
  }, [sayacVar]);

  // Kişisel çalışma: yalnızca sana görünür
  if (durum.kisisel) {
    const f = durumHesapla(durum.kisisel.baslangic, simdi);
    return (
      <View style={styles.kart}>
        <View style={styles.ust}>
          <Text style={[theme.type.altBaslik, f.mola && styles.molaRenk]}>
            {f.mola ? "Mola" : "Kişisel çalışma"}
          </Text>
          <Text style={styles.sayac}>{sureYazi(f.kalan)}</Text>
        </View>
        <Text style={styles.soluk}>Bu çalışma sadece sana görünür.</Text>
        <Pressable onPress={onBitir} style={styles.ikincil}>
          <Text style={styles.ikincilYazi}>Bitir</Text>
        </Pressable>
      </View>
    );
  }

  // Ortak oda açık
  if (durum.oda) {
    const f = durumHesapla(durum.oda.baslangic, simdi);
    return (
      <View style={styles.kart}>
        <View style={styles.ust}>
          <Text style={[theme.type.altBaslik, f.mola && styles.molaRenk]}>
            {f.mola ? "Mola" : "Ortak çalışma"}
          </Text>
          <Text style={styles.sayac}>{sureYazi(f.kalan)}</Text>
        </View>

        {durum.katilimcilar.map((k) => (
          <View key={k.kullanici_id} style={styles.satir}>
            <Text style={styles.ad}>{k.ad}</Text>
            <Text style={[styles.durumYazi, k.bitirdi && styles.tamam]}>
              {k.bitirdi ? "tamamladı" : "çalışıyor"}
            </Text>
          </View>
        ))}

        {!durum.benimKatildim && (
          <>
            <Pressable onPress={onKatil} style={styles.buton}>
              <Text style={styles.butonYazi}>Katıl</Text>
            </Pressable>
            <Pressable onPress={onKisiselBaslat} style={styles.ikincil}>
              <Text style={styles.ikincilYazi}>Kişisel çalışma başlat</Text>
            </Pressable>
          </>
        )}

        {durum.benimKatildim && !benimBitirdi && (
          <Pressable onPress={onBitir} style={styles.ikincil}>
            <Text style={styles.ikincilYazi}>Çalışmayı bitir</Text>
          </Pressable>
        )}

        {benimBitirdi && <Text style={styles.soluk}>Senin çalışman tamam. Diğerini bekliyoruz.</Text>}
      </View>
    );
  }

  // Açık oda yok
  return (
    <View style={styles.kart}>
      <Text style={theme.type.altBaslik}>Çalışma</Text>
      <Text style={styles.soluk}>
        25 dakika ders, 5 dakika mola. Ortak çalışmayı yalnızca arkadaşların görür.
      </Text>
      <Pressable onPress={onBaslat} style={styles.buton}>
        <Text style={styles.butonYazi}>Birlikte başlat</Text>
      </Pressable>
      <Pressable onPress={onKisiselBaslat} style={styles.ikincil}>
        <Text style={styles.ikincilYazi}>Kişisel çalışma başlat</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  kart: {
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    gap: theme.spacing.sm,
  },
  ust: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  molaRenk: { color: theme.colors.vurgu },
  sayac: { fontFamily: theme.fonts.kalin, fontSize: 28, color: theme.colors.ikincil },
  soluk: { fontFamily: theme.fonts.normal, fontSize: 14, color: theme.colors.metinSolgun },
  satir: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  ad: { fontFamily: theme.fonts.yari, fontSize: 15, color: theme.colors.ikincil },
  durumYazi: { fontFamily: theme.fonts.normal, fontSize: 13, color: theme.colors.metinSolgun },
  tamam: { color: theme.colors.ikincil, fontFamily: theme.fonts.yari },
  buton: {
    backgroundColor: theme.colors.vurgu,
    borderRadius: theme.radius.buton,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: theme.spacing.sm,
  },
  butonYazi: { fontFamily: theme.fonts.kalin, fontSize: 15, color: "#FFFFFF" },
  ikincil: {
    backgroundColor: theme.colors.ikincilYumusak,
    borderRadius: theme.radius.buton,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: theme.spacing.sm,
  },
  ikincilYazi: { fontFamily: theme.fonts.yari, fontSize: 15, color: theme.colors.ikincil },
});