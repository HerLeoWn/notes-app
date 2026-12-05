import { useCallback, useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { useFocusEffect } from "expo-router";
import { theme } from "@/theme";
import { api } from "@/services/api";
import { useToast } from "@/shared/toast/ToastContext";
import { onayAl } from "@/shared/onayAl";
import Sayfa from "@/shared/components/Sayfa";
import CiftSutun from "@/shared/components/CiftSutun";
import BosDurum from "@/shared/components/BosDurum";
import Iskelet from "@/features/ana-ekran/components/Iskelet";
import CalismaKarti from "@/features/calisma/components/CalismaKarti";
import { useCalismaCtx } from "@/features/calisma/CalismaContext";
import HareketAkisi from "@/features/ana-ekran/components/HareketAkisi";

const gunYazi = (iso) =>
  new Date(iso).toLocaleDateString("tr-TR", { day: "2-digit", month: "short" });
const saatYazi = (iso) =>
  new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });

export default function Aktivite() {
  const toast = useToast();
  const calisma = useCalismaCtx();

  const [ben, setBen] = useState(null);
  const [arkadaslar, setArkadaslar] = useState([]);
  const [gelen, setGelen] = useState([]);
  const [giden, setGiden] = useState([]);
  const [idGirdi, setIdGirdi] = useState("");
  const [gecmis, setGecmis] = useState([]);
  const [kisisel, setKisisel] = useState([]);
  const [hareketler, setHareketler] = useState([]);
  // İlk veri gelene kadar boş durumlar yerine iskelet gösterilir
  const [yuklendi, setYuklendi] = useState(false);

  const yenile = useCallback(() => {
    Promise.all([api.arkadaslar(), api.calismaGecmis(), api.calismaKisisel(), api.hareketler()])
      .then(([a, g, k, h]) => {
        setBen(a.ben);
        setArkadaslar(a.arkadaslar);
        setGelen(a.gelen);
        setGiden(a.giden);
        setGecmis(g);
        setKisisel(k);
        setHareketler(h);
        setYuklendi(true);
      })
      .catch((e) => toast(e.message, "hata"));
  }, [toast]);

  useFocusEffect(
    useCallback(() => {
      yenile();
    }, [yenile])
  );

  useEffect(() => {
    if (!calisma?.panelOdaId) yenile();
  }, [calisma?.panelOdaId, yenile]);

  const islem = async (fn, basari) => {
    try {
      await fn();
      if (basari) toast(basari);
    } catch (e) {
      toast(e.message, "hata");
    }
    yenile();
  };

  const istekGonder = async () => {
    if (!idGirdi.trim()) return;
    try {
      const s = await api.arkadasEkle(idGirdi.trim());
      toast(s.durum === "arkadas" ? `${s.ad} ile arkadaş oldunuz` : `${s.ad} için istek gönderildi`);
      setIdGirdi("");
    } catch (e) {
      toast(e.message, "hata");
    }
    yenile();
  };

  const kabulEt = (i) => islem(() => api.arkadasKabul(i.id), `${i.ad} arkadaş oldu`);
  const reddet = (i) => islem(() => api.arkadasReddet(i.id), "İstek reddedildi");

  // Kendi kimliğin karttan tek dokunuşla panoya kopyalanır; arkadaşına yollamaya hazır
  const idKopyala = async (kimlik) => {
    try {
      await navigator.clipboard.writeText(kimlik);
      toast("ID kopyalandı");
    } catch {
      toast("Kopyalanamadı", "hata");
    }
  };

  // Ortak geçmiş kartında "Sen ve Ali" biçiminde: sen "Sen", kalan isimler "ve" ile bağlanır
  const isimYazi = (kisiler, kullaniciId) =>
    kisiler
      .map((k) => (String(k.kullanici_id) === String(kullaniciId) ? "Sen" : k.ad))
      .join(" ve ");
  const iptal = (i) => islem(() => api.arkadasIstekIptal(i.id), "İstek iptal edildi");

  const arkadasSil = async (a) => {
    if (!(await onayAl(`${a.ad} arkadaş listenden çıkarılsın mı?`))) return;
    islem(() => api.arkadasSil(a.id), "Arkadaşlıktan çıkarıldı");
  };

  const gecmisSil = async (o) => {
    if (!(await onayAl("Bu çalışma senin listenden kaldırılsın mı? Arkadaşının listesinde kalmaya devam eder."))) return;
    islem(() => api.calismaGecmisSil(o.id), "Kaldırıldı");
  };

  const gecmisTemizle = async () => {
    if (!(await onayAl("Ortak geçmişin tamamı senin listenden kaldırılsın mı?"))) return;
    islem(() => api.calismaGecmisTemizle(), "Ortak geçmiş temizlendi");
  };

  const hareketSil = (id) => islem(() => api.hareketSil(id));

  const hareketleriTemizle = async () => {
    if (!(await onayAl("Tüm son hareketler silinsin mi?"))) return;
    islem(() => api.hareketleriTemizle(), "Hareketler temizlendi");
  };

  const gunlere = kisisel.reduce((acc, o) => {
    const g = gunYazi(o.zaman);
    if (!acc[g]) acc[g] = [];
    acc[g].push(o);
    return acc;
  }, {});

  return (
    <Sayfa>
      <Text style={theme.type.baslik}>Aktivite</Text>

      {!yuklendi ? (
        <View style={styles.iskeletAlani}>
          <Iskelet satirSayisi={5} />
        </View>
      ) : (
      <CiftSutun
        oranSol={3}
        oranSag={2}
        sol={
          <View>
            {/* Arkadaşlar */}
            <View style={styles.bolum}>
              <View style={styles.baslikSatir}>
                <Text style={theme.type.altBaslik}>Arkadaşlar</Text>
                {gelen.length > 0 && (
                  <View style={styles.rozet}>
                    <Text style={styles.rozetYazi}>{gelen.length} istek</Text>
                  </View>
                )}
              </View>

              {ben && (
                <View style={styles.kimlik}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.kimlikEtiket}>Senin ID&apos;n</Text>
                    <Text style={styles.kimlikYazi}>
                      {ben.ad}#{ben.etiket}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => idKopyala(`${ben.ad}#${ben.etiket}`)}
                    style={styles.kimlikButon}
                    accessibilityRole="button"
                  >
                    <Text style={styles.kimlikButonYazi}>Kopyala</Text>
                  </Pressable>
                </View>
              )}

              <View style={styles.satir}>
                <TextInput
                  value={idGirdi}
                  onChangeText={setIdGirdi}
                  onSubmitEditing={istekGonder}
                  placeholder="Ad#1234"
                  placeholderTextColor={theme.colors.metinSolgun}
                  autoCapitalize="none"
                  style={[styles.girdi, { flex: 1, outlineStyle: "none" }]}
                />
                <Pressable onPress={istekGonder} style={styles.buton}>
                  <Text style={styles.butonYazi}>İstek gönder</Text>
                </Pressable>
              </View>

              {gelen.length > 0 && (
                <>
                  <Text style={styles.altBaslik}>Sana gelen istekler</Text>
                  {gelen.map((i) => (
                    <View key={i.id} style={[styles.kart, styles.kartVurgu]}>
                      <Text style={styles.kartBaslik}>
                        {i.ad}#{i.etiket}
                      </Text>
                      <View style={styles.eylemler}>
                        <Pressable onPress={() => kabulEt(i)} style={styles.kucukButon}>
                          <Text style={styles.kucukButonYazi}>Kabul et</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => reddet(i)}
                          hitSlop={8}
                          accessibilityRole="button"
                        >
                          <Text style={styles.sil}>Reddet</Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </>
              )}

              {giden.length > 0 && (
                <>
                  <Text style={styles.altBaslik}>Onay bekleyen istekler</Text>
                  {giden.map((i) => (
                    <View key={i.id} style={styles.kart}>
                      <Text style={styles.kartBaslik}>
                        {i.ad}#{i.etiket}
                      </Text>
                      <Pressable
                        onPress={() => iptal(i)}
                        hitSlop={8}
                        accessibilityRole="button"
                      >
                        <Text style={styles.sil}>İptal</Text>
                      </Pressable>
                    </View>
                  ))}
                </>
              )}

              <Text style={styles.altBaslik}>Arkadaşların</Text>
              {arkadaslar.length === 0 ? (
                <BosDurum metin="Henüz arkadaş yok. ID'ni paylaş, onayladığında burada görünür." />
              ) : (
                arkadaslar.map((a) => (
                  <View key={a.id} style={styles.kart}>
                    <Text style={styles.kartBaslik}>
                      {a.ad}#{a.etiket}
                    </Text>
                    <Pressable
                      onPress={() => arkadasSil(a)}
                      hitSlop={8}
                      accessibilityRole="button"
                    >
                      <Text style={styles.sil}>Çıkar</Text>
                    </Pressable>
                  </View>
                ))
              )}
            </View>

            {/* Ortak geçmiş */}
            <View style={styles.bolum}>
              <View style={styles.baslikSatir}>
                <Text style={theme.type.altBaslik}>Ortak geçmiş</Text>
                {gecmis.length > 0 && (
                  <Pressable
                    onPress={gecmisTemizle}
                    hitSlop={8}
                    accessibilityRole="button"
                  >
                    <Text style={styles.sil}>Tümünü sil</Text>
                  </Pressable>
                )}
              </View>

              {gecmis.length === 0 ? (
                <BosDurum metin="Henüz tamamlanmış bir ortak çalışma yok." />
              ) : (
                gecmis.map((o) => {
                  const konuToplami = o.kisiler.reduce((t, k) => t + (k.konu ?? 0), 0);
                  const ozetToplami = o.kisiler.reduce((t, k) => t + (k.notsayisi ?? 0), 0);
                  return (
                    <View key={o.id} style={styles.kart}>
                      <View style={styles.kartMetin}>
                        <Text style={styles.kartBaslik}>
                          {isimYazi(o.kisiler, ben?.id)} · {konuToplami} konu · {ozetToplami}{" "}
                          özet
                        </Text>
                        <Text style={styles.satirYazi}>
                          {gunYazi(o.baslangic)} · {saatYazi(o.baslangic)} – {saatYazi(o.bitis)}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => gecmisSil(o)}
                        hitSlop={8}
                        accessibilityRole="button"
                      >
                        <Text style={styles.sil}>Sil</Text>
                      </Pressable>
                    </View>
                  );
                })
              )}
            </View>
          </View>
        }
        sag={
          <View>
            {/* Çalışma */}
            <View style={styles.bolum}>
              <Text style={theme.type.altBaslik}>Çalışma</Text>
              {calisma && (
                <CalismaKarti
                  durum={calisma.durum}
                  benimBitirdi={calisma.benimBitirdi}
                  onBaslat={calisma.baslat}
                  onKatil={calisma.katil}
                  onBitir={calisma.bitir}
                  onKisiselBaslat={calisma.kisiselBaslat}
                />
              )}
            </View>

            {/* Benim çalışmam: yalnızca sana görünür */}
            <View style={styles.bolum}>
              <Text style={theme.type.altBaslik}>Benim çalışmam</Text>
              {kisisel.length === 0 ? (
                <BosDurum metin="Henüz kişisel bir kayıt yok." />
              ) : (
                Object.entries(gunlere).map(([gun, liste]) => (
                  <View key={gun} style={styles.kart}>
                    <View style={styles.kartMetin}>
                      <Text style={styles.kartBaslik}>{gun}</Text>
                      {liste.map((o) => (
                        <Text key={o.id} style={styles.satirYazi}>
                          {o.tip === "konu"
                            ? `${o.ders} · ${o.konu} tamamlandı`
                            : `${o.not_baslik ?? "Not"} notu eklendi`}
                        </Text>
                      ))}
                    </View>
                  </View>
                ))
              )}
            </View>

            {/* Son hareketler */}
            <View style={styles.bolum}>
              <Text style={theme.type.altBaslik}>Son hareketler</Text>
              <HareketAkisi
                hareketler={hareketler}
                onSil={hareketSil}
                onTumunuTemizle={hareketleriTemizle}
              />
            </View>
          </View>
        }
      />
      )}
    </Sayfa>
  );
}

const styles = StyleSheet.create({
  iskeletAlani: { marginTop: theme.spacing.xl },
  bolum: { marginTop: theme.spacing.xl, gap: theme.spacing.sm },
  baslikSatir: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rozet: {
    backgroundColor: theme.colors.vurguYumusak,
    borderRadius: theme.radius.yuvarlak,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
  },
  rozetYazi: {
    fontFamily: theme.fonts.kalin,
    fontSize: 12,
    color: theme.colors.vurgu,
  },
  altBaslik: {
    fontFamily: theme.fonts.yari,
    fontSize: 14,
    color: theme.colors.metinSolgun,
    marginTop: theme.spacing.sm,
  },
  kimlik: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.buton,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  kimlikEtiket: { fontFamily: theme.fonts.normal, fontSize: 12, color: theme.colors.metinSolgun },
  kimlikYazi: {
    fontFamily: theme.fonts.kalin,
    fontSize: 18,
    color: theme.colors.ikincil,
    marginTop: 2,
  },
  kimlikButon: {
    backgroundColor: theme.colors.zeminAlt,
    borderRadius: theme.radius.yuvarlak,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  kimlikButonYazi: { fontFamily: theme.fonts.kalin, fontSize: 13, color: theme.colors.ikincilYumusak },
  satir: { flexDirection: "row", gap: theme.spacing.sm, alignItems: "center" },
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
  buton: {
    backgroundColor: theme.colors.vurgu,
    borderRadius: theme.radius.buton,
    paddingVertical: 13,
    paddingHorizontal: 18,
  },
  butonYazi: { fontFamily: theme.fonts.kalin, fontSize: 14, color: "#FFFFFF" },
  kart: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.buton,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    gap: theme.spacing.sm,
  },
  kartMetin: { flex: 1, gap: theme.spacing.xs },
  kartVurgu: {
    backgroundColor: theme.colors.vurguYumusak,
    borderColor: theme.colors.vurgu,
  },
  kartBaslik: { fontFamily: theme.fonts.kalin, fontSize: 14, color: theme.colors.ikincil },
  satirYazi: { fontFamily: theme.fonts.normal, fontSize: 14, color: theme.colors.metinSolgun },
  eylemler: { flexDirection: "row", alignItems: "center", gap: theme.spacing.md },
  kucukButon: {
    backgroundColor: theme.colors.vurgu,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  kucukButonYazi: { fontFamily: theme.fonts.kalin, fontSize: 13, color: "#FFFFFF" },
  sil: { fontFamily: theme.fonts.yari, fontSize: 14, color: theme.colors.vurguCoral },
});