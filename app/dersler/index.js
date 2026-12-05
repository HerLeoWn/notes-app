import { useCallback, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { router, useFocusEffect } from "expo-router";
import Svg, { Line, Path } from "react-native-svg";
import { theme } from "@/theme";
import { api } from "@/services/api";
import { useToast } from "@/shared/toast/ToastContext";
import { onayAl } from "@/shared/onayAl";
import Sayfa from "@/shared/components/Sayfa";
import CiftSutun from "@/shared/components/CiftSutun";
import BosDurum from "@/shared/components/BosDurum";
import SinavGeriSayim from "@/features/ana-ekran/components/SinavGeriSayim";
import IlerlemeCubugu from "@/features/ana-ekran/components/IlerlemeCubugu";
import DersEkleFormu from "@/features/dersler/components/DersEkleFormu";
import { sinaviKalanGun, aciliyet } from "@/features/dersler/utils";

// Akordeon başlığındaki ok: kapalıyken sağa, açılınca 90° döner (aşağı).
function Ok({ acik }) {
  const s = {
    stroke: theme.colors.ikincilYumusak,
    strokeWidth: 2,
    fill: "none",
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };
  return (
    <View style={[styles.okKutu, { transform: [{ rotate: acik ? "90deg" : "0deg" }] }]}>
      <Svg width={16} height={16} viewBox="0 0 24 24">
        <Path d="M9.5 5.5L15 12l-5.5 6.5" {...s} />
      </Svg>
    </View>
  );
}

export default function Dersler() {
  const toast = useToast();
  const [veri, setVeri] = useState({ sinavlar: [], dersler: [] });
  const [sinavAd, setSinavAd] = useState("");
  const [sinavTarih, setSinavTarih] = useState("");
  const [serbestAd, setSerbestAd] = useState("");
  // id -> true: kapalı akordeonlar; varsayılan hepsi açık
  const [kapali, setKapali] = useState({});
  const [fabAcik, setFabAcik] = useState(false);

  const yenile = useCallback(() => {
    api.dersler().then(setVeri).catch((e) => toast(e.message, "hata"));
  }, [toast]);

  useFocusEffect(
    useCallback(() => {
      yenile();
    }, [yenile])
  );

  // Başarılıysa true döner, formlar buna göre temizlenir
  const islem = async (fn, basari) => {
    try {
      await fn();
      if (basari) toast(basari);
      yenile();
      return true;
    } catch (e) {
      toast(e.message, "hata");
      return false;
    }
  };

  const sinavEkle = async () => {
    if (!sinavAd.trim()) return toast("Sınav adı yaz", "hata");
    const ok = await islem(
      () => api.sinavEkle(sinavAd.trim(), sinavTarih.trim() || null),
      "Sınav eklendi"
    );
    if (ok) {
      setSinavAd("");
      setSinavTarih("");
      setFabAcik(false);
    }
  };

  const sinavSil = async (s) => {
    if (!(await onayAl(`"${s.ad}" sınavı ve içindeki dersler silinsin mi?`))) return;
    islem(() => api.sinavSil(s.id), "Sınav silindi");
  };

  const dersSil = async (d) => {
    if (!(await onayAl(`"${d.ad}" dersi ve içindeki tüm konular silinsin mi?`))) return;
    islem(() => api.dersSil(d.id), "Ders silindi");
  };

  const serbestEkle = async () => {
    if (!serbestAd.trim()) return;
    const ok = await islem(() => api.dersEkle(serbestAd.trim(), "Serbest", null), "Ders eklendi");
    if (ok) setSerbestAd("");
  };

  const sinavaDersEkle = (sinavId) => (grup, metin) =>
    islem(() => api.topluDersEkle(sinavId, grup, metin), "Dersler eklendi");

  const serbestDersler = veri.dersler.filter((d) => !d.sinav_id);
  const sinavliDersler = veri.dersler.filter((d) => d.sinav_id);
  const genel = {
    tamam: sinavliDersler.reduce((t, d) => t + (d.tamam || 0), 0),
    toplam: sinavliDersler.reduce((t, d) => t + (d.toplam || 0), 0),
  };
  const bos = veri.sinavlar.length === 0 && serbestDersler.length === 0;

  return (
    <Sayfa>
      <Text style={theme.type.baslik}>Derslerim</Text>

      {/* Hedef sınav: geri sayım + genel ilerleme. Boşken bu bölüm gizlenir, CTA gösterilir */}
      {!bos && (
        <View style={styles.bolum}>
          <Text style={theme.type.altBaslik}>Hedef sınavın</Text>
          <SinavGeriSayim sinavlar={veri.sinavlar} />
          {genel.toplam > 0 && (
            <IlerlemeCubugu
              tamam={genel.tamam}
              toplam={genel.toplam}
              hepsiMetni="Tüm konular tamamlandı"
            />
          )}
        </View>
      )}

      {bos ? (
        <View style={styles.icerikAlt}>
          <BosDurum
            metin="Henüz hedef sınavın yok. Sınavını ekle, derslerini planlamaya başla."
            altMetin="Sağ alttaki + butonuna basarak sınav ekleyebilir ya da serbest ders tanımlayabilirsin."
            aksiyonMetni="Hedef sınavını ekle"
            onAksiyon={() => setFabAcik(true)}
          />
        </View>
      ) : (
        <View style={styles.icerikAlt}>
          <CiftSutun
            oranSol={3}
            oranSag={2}
            sol={
              <View>
                <View style={styles.bolum}>
                  <Text style={theme.type.altBaslik}>Sınavlar</Text>
                  {veri.sinavlar.length === 0 ? (
                    <Text style={styles.soluk}>
                      Henüz sınav yok. Sağ alttaki + ile ekleyebilirsin.
                    </Text>
                  ) : (
                    veri.sinavlar.map((s) => {
                      const kalan = sinaviKalanGun(s.tarih);
                      const a = aciliyet(kalan);
                      const dersler = veri.dersler.filter((d) => d.sinav_id === s.id);
                      const gruplar = [...new Set(dersler.map((d) => d.grup))];
                      const tamamD = dersler.reduce((t, d) => t + (d.tamam || 0), 0);
                      const toplamD = dersler.reduce((t, d) => t + (d.toplam || 0), 0);
                      const acik = !kapali[s.id];

                      const kalanYazi =
                        kalan === null
                          ? "Tarih girilmedi"
                          : kalan < 0
                          ? "Sınav tarihi geçti"
                          : kalan === 0
                          ? "Bugün"
                          : `${kalan} gün kaldı`;

                      return (
                        <View key={s.id} style={styles.sinavKart}>
                          <Pressable
                            style={styles.sinavBaslik}
                            onPress={() => setKapali((k) => ({ ...k, [s.id]: !k[s.id] }))}
                            accessibilityRole="button"
                          >
                            <Ok acik={acik} />
                            <View style={styles.sinavBaslikMetin}>
                              <Text style={theme.type.altBaslik}>{s.ad}</Text>
                              <Text style={[styles.soluk, a === "acil" && styles.acilYazi]}>
                                {kalanYazi}
                              </Text>
                            </View>
                            <Pressable onPress={() => sinavSil(s)} hitSlop={10}>
                              <Text style={styles.sil}>Sil</Text>
                            </Pressable>
                          </Pressable>

                          {acik && (
                            <View style={styles.sinavIc}>
                              {toplamD > 0 && (
                                <IlerlemeCubugu
                                  tamam={tamamD}
                                  toplam={toplamD}
                                  hepsiMetni="Bu sınavın konuları tamamlandı"
                                  duz
                                />
                              )}
                              <DersEkleFormu
                                mevcutGruplar={gruplar}
                                onEkle={sinavaDersEkle(s.id)}
                              />
                              {gruplar.map((g) => (
                                <View key={g} style={styles.grup}>
                                  <Text style={theme.type.etiket}>{g}</Text>
                                  {dersler
                                    .filter((d) => d.grup === g)
                                    .map((d) => (
                                      <DersKarti
                                        key={d.id}
                                        ders={d}
                                        onAc={() => router.push(`/dersler/${d.id}`)}
                                        onSil={() => dersSil(d)}
                                      />
                                    ))}
                                </View>
                              ))}
                            </View>
                          )}
                        </View>
                      );
                    })
                  )}
                </View>
              </View>
            }
            sag={
              <View>
                <View style={styles.bolum}>
                  <Text style={theme.type.altBaslik}>Serbest dersler</Text>
                  {serbestDersler.length === 0 ? (
                    <Text style={styles.soluk}>Serbest ders yok.</Text>
                  ) : (
                    <View style={styles.serbestListe}>
                      {serbestDersler.map((d) => (
                        <DersKarti
                          key={d.id}
                          ders={d}
                          onAc={() => router.push(`/dersler/${d.id}`)}
                          onSil={() => dersSil(d)}
                        />
                      ))}
                    </View>
                  )}
                </View>
              </View>
            }
          />
        </View>
      )}

      {/* Ekleme paneli: hafif karartılmış zemin + FAB'ın hemen üstünde diyalog kartı */}
      {fabAcik && (
        <>
          <Pressable
            style={styles.ekleArkaPlan}
            onPress={() => setFabAcik(false)}
            accessibilityRole="button"
            accessibilityLabel="Paneli kapatmak için dokun"
          />
          <View style={styles.eklePanel}>
            <View style={styles.ekleBaslik}>
              <Text style={theme.type.altBaslik}>Yeni ekle</Text>
              <Pressable
                onPress={() => setFabAcik(false)}
                style={styles.kapatKutu}
                accessibilityRole="button"
                accessibilityLabel="Kapat"
              >
                <Svg width={14} height={14} viewBox="0 0 24 24">
                  <Line x1="7" y1="7" x2="17" y2="17" stroke={theme.colors.ikincilYumusak} strokeWidth="2.5" strokeLinecap="round" />
                  <Line x1="17" y1="7" x2="7" y2="17" stroke={theme.colors.ikincilYumusak} strokeWidth="2.5" strokeLinecap="round" />
                </Svg>
              </Pressable>
            </View>

            <View style={styles.ekleBolum}>
              <Text style={theme.type.etiket}>Sınav</Text>
              <TextInput
                value={sinavAd}
                onChangeText={setSinavAd}
                placeholder="Örn. Anadolu Üniversitesi Sınavı"
                placeholderTextColor={theme.colors.metinSolgun}
                style={styles.girdi}
              />
              <TextInput
                value={sinavTarih}
                onChangeText={setSinavTarih}
                placeholder="Tarih: 2027-06-20 (bilmiyorsan boş bırak)"
                placeholderTextColor={theme.colors.metinSolgun}
                style={styles.girdi}
              />
              <Pressable onPress={sinavEkle} style={styles.panelButon}>
                <Text style={styles.butonYazi}>Sınavı ekle</Text>
              </Pressable>
            </View>

            <View style={styles.ekleBolum}>
              <Text style={theme.type.etiket}>Serbest ders</Text>
              <TextInput
                value={serbestAd}
                onChangeText={setSerbestAd}
                onSubmitEditing={serbestEkle}
                placeholder="Yeni ders adı"
                placeholderTextColor={theme.colors.metinSolgun}
                style={styles.girdi}
              />
              <Pressable onPress={serbestEkle} style={styles.panelButon}>
                <Text style={styles.butonYazi}>Dersi ekle</Text>
              </Pressable>
            </View>
          </View>
        </>
      )}

      <Pressable
        onPress={() => setFabAcik((v) => !v)}
        style={({ pressed }) => [styles.fab, pressed && { transform: [{ scale: 0.95 }] }]}
        accessibilityRole="button"
        accessibilityLabel={fabAcik ? "Ekleme panelini kapat" : "Sınav veya ders ekle"}
      >
        <Svg width={26} height={26} viewBox="0 0 24 24">
          {fabAcik ? (
            <>
              <Line x1="7" y1="7" x2="17" y2="17" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
              <Line x1="17" y1="7" x2="7" y2="17" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
            </>
          ) : (
            <>
              <Line x1="12" y1="5" x2="12" y2="19" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
              <Line x1="5" y1="12" x2="19" y2="12" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
            </>
          )}
        </Svg>
      </Pressable>
    </Sayfa>
  );
}

function DersKarti({ ders, onAc, onSil }) {
  const oran = ders.toplam === 0 ? 0 : ders.tamam / ders.toplam;
  return (
    <View style={styles.dersKart}>
      <View style={styles.dersKartUst}>
        <Pressable onPress={onAc} style={{ flex: 1 }}>
          <Text style={styles.dersAd}>{ders.ad}</Text>
          <Text style={styles.dersAlt}>
            {ders.tamam} / {ders.toplam} konu tamamlandı
          </Text>
        </Pressable>
        <Pressable onPress={onSil} hitSlop={10}>
          <Text style={styles.sil}>×</Text>
        </Pressable>
      </View>
      <View style={styles.miniZemin}>
        <View
          style={[
            styles.miniDolu,
            {
              width: `${oran * 100}%`,
              backgroundColor: oran === 1 ? theme.colors.basari : theme.colors.vurgu,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bolum: { marginTop: theme.spacing.xl, gap: theme.spacing.md },
  icerikAlt: { paddingBottom: 100 },
  soluk: {
    fontFamily: theme.fonts.normal,
    fontSize: 15,
    color: theme.colors.metinSolgun,
    marginTop: 2,
  },
  acilYazi: { color: theme.colors.vurgu, fontFamily: theme.fonts.yari },
  sinavKart: {
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    overflow: "hidden",
  },
  sinavBaslik: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
  },
  sinavBaslikMetin: { flex: 1 },
  okKutu: {
    width: 28,
    height: 28,
    borderRadius: theme.radius.kucuk,
    backgroundColor: theme.colors.zeminAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  sinavIc: {
    padding: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.sinir,
    gap: theme.spacing.md,
  },
  grup: { gap: theme.spacing.sm },
  girdi: {
    fontFamily: theme.fonts.normal,
    fontSize: 16,
    color: theme.colors.ikincil,
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.buton,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  panelButon: {
    backgroundColor: theme.colors.vurgu,
    borderRadius: theme.radius.buton,
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: "center",
  },
  butonYazi: { fontFamily: theme.fonts.kalin, fontSize: 15, color: "#FFFFFF" },
  ekleArkaPlan: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(45, 40, 35, 0.35)",
  },
  eklePanel: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 100,
    alignSelf: "center",
    width: 340,
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    padding: theme.spacing.md,
    ...theme.shadows.buyuk,
  },
  ekleBaslik: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: theme.spacing.sm,
  },
  kapatKutu: {
    width: 28,
    height: 28,
    borderRadius: theme.radius.kucuk,
    backgroundColor: theme.colors.zeminAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  ekleBolum: {
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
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
  dersKart: {
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.buton,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  serbestListe: { gap: theme.spacing.sm },
  dersKartUst: { flexDirection: "row", alignItems: "center", gap: theme.spacing.sm },
  dersAd: { fontFamily: theme.fonts.yari, fontSize: 16, color: theme.colors.ikincil },
  dersAlt: {
    fontFamily: theme.fonts.normal,
    fontSize: 13,
    color: theme.colors.metinSolgun,
    marginTop: 2,
  },
  miniZemin: {
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.zeminAlt,
    marginTop: theme.spacing.sm,
    overflow: "hidden",
  },
  miniDolu: { height: "100%", borderRadius: 3, backgroundColor: theme.colors.vurgu },
  sil: {
    fontFamily: theme.fonts.yari,
    fontSize: 14,
    color: theme.colors.vurguCoral,
    paddingHorizontal: 4,
  },
});
