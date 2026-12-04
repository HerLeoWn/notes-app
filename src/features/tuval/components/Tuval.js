import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  PanResponder,
  Platform,
} from "react-native";
import Svg, { Line, Polygon } from "react-native-svg";
import { theme } from "@/theme";

const KAYIT_GECIKME = 700;
const KUTU_W = 170;
const KUTU_H = 64;
const CANVAS_W = 1600;
const CANVAS_H = 1000;
const yerelSurucu = Platform.OS !== "web";

const uid = () => Math.random().toString(36).slice(2, 10);
const sinirla = (v, min, max) => Math.max(min, Math.min(max, v));

const DURUM_YAZI = {
  hazir: "",
  bekliyor: "Değişiklik var",
  kaydediliyor: "Kaydediliyor…",
  kaydedildi: "Kaydedildi",
  hata: "Kaydedilemedi",
};

function okNoktalari(a, b) {
  const x1 = a.x + KUTU_W / 2;
  const y1 = a.y;
  const x2 = b.x - KUTU_W / 2;
  const y2 = b.y;
  const aci = Math.atan2(y2 - y1, x2 - x1);
  const u = 11;
  const sol = [x2 - u * Math.cos(aci - 0.42), y2 - u * Math.sin(aci - 0.42)];
  const sag = [x2 - u * Math.cos(aci + 0.42), y2 - u * Math.sin(aci + 0.42)];
  return {
    x1,
    y1,
    x2,
    y2,
    ucgen: `${x2},${y2} ${sol[0]},${sol[1]} ${sag[0]},${sag[1]}`,
  };
}

// Kutu kendi dokunuşunu tüketir. Tuval bu dokunuşu görmez.
function Kutu({ kutu, secili, baglantiBekliyor, onSecim, onHareket, onBitti }) {
  const cb = useRef({});
  cb.current = { kutu, onSecim, onHareket, onBitti };
  const baslangic = useRef({ x: 0, y: 0 });
  const hareket = useRef(false);

  const handlers = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) + Math.abs(g.dy) > 4,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        baslangic.current = { x: cb.current.kutu.x, y: cb.current.kutu.y };
        hareket.current = false;
      },
      onPanResponderMove: (_, g) => {
        hareket.current = true;
        cb.current.onHareket(
          cb.current.kutu.id,
          baslangic.current.x + g.dx,
          baslangic.current.y + g.dy
        );
      },
      onPanResponderRelease: () => {
        if (hareket.current) cb.current.onBitti();
        else cb.current.onSecim(cb.current.kutu.id);
      },
      onPanResponderTerminate: () => {
        if (hareket.current) cb.current.onBitti();
      },
    })
  ).current;

  return (
    <View
      {...handlers.panHandlers}
      style={[
        styles.kutu,
        { left: kutu.x - KUTU_W / 2, top: kutu.y - KUTU_H / 2 },
        secili && styles.kutuSecili,
        baglantiBekliyor && styles.kutuBaglanti,
      ]}
    >
      <Text style={[styles.kutuMetin, !kutu.metin && styles.soluk]} numberOfLines={3}>
        {kutu.metin || "Yazmak için dokun"}
      </Text>
    </View>
  );
}

export default function Tuval({ ilk, onKaydet, durumYuksekligi = 0 }) {
  const [kutular, setKutular] = useState(ilk?.kutular ?? []);
  const [oklar, setOklar] = useState(ilk?.oklar ?? []);
  const [secim, setSecim] = useState(null);
  const [baglantiKaynak, setBaglantiKaynak] = useState(null);
  const [kaydetDurum, setKaydetDurum] = useState("hazir");

  const hazir = useRef(false);
  const kaydetRef = useRef(null);
  const alanCb = useRef(null);
  const alanBaslangic = useRef({ x: 0, y: 0 });

  const kaydetElle = async () => {
    setKaydetDurum("kaydediliyor");
    try {
      await onKaydet({ kutular, oklar });
      setKaydetDurum("kaydedildi");
    } catch {
      setKaydetDurum("hata");
    }
  };
  kaydetRef.current = kaydetElle;

  useEffect(() => {
    if (!hazir.current) {
      hazir.current = true;
      return;
    }
    setKaydetDurum("bekliyor");
    const zamanlayici = setTimeout(() => {
      kaydetRef.current?.();
    }, KAYIT_GECIKME);
    return () => clearTimeout(zamanlayici);
  }, [kutular, oklar]);

  const alanaTikla = (x, y) => {
    if (baglantiKaynak) {
      setBaglantiKaynak(null);
      return;
    }
    if (secim) {
      setSecim(null);
      return;
    }
    const id = uid();
    setKutular((o) => [
      ...o,
      {
        id,
        x: sinirla(Math.round(x), KUTU_W / 2, CANVAS_W - KUTU_W / 2),
        y: sinirla(Math.round(y), KUTU_H / 2, CANVAS_H - KUTU_H / 2),
        metin: "",
      },
    ]);
    setSecim({ tip: "kutu", id });
  };

  alanCb.current = alanaTikla;

  const alanPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => true,
      onPanResponderGrant: (e) => {
        alanBaslangic.current = {
          x: e.nativeEvent.locationX,
          y: e.nativeEvent.locationY,
        };
      },
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) + Math.abs(g.dy) > 6) return;
        alanCb.current?.(alanBaslangic.current.x, alanBaslangic.current.y);
      },
    })
  ).current;

  const harita = Object.fromEntries(kutular.map((k) => [k.id, k]));
  const secilenKutu = secim?.tip === "kutu" ? kutular.find((k) => k.id === secim.id) : null;
  const secilenOk = secim?.tip === "ok" ? oklar.find((o) => o.id === secim.id) : null;

  const kutuSecimi = (id) => {
    if (baglantiKaynak && baglantiKaynak !== id) {
      const zatenVar = oklar.some((o) => o.from === baglantiKaynak && o.to === id);
      if (!zatenVar) {
        setOklar((o) => [...o, { id: uid(), from: baglantiKaynak, to: id, soru: "" }]);
      }
      setBaglantiKaynak(null);
      setSecim({ tip: "kutu", id });
      return;
    }
    if (baglantiKaynak === id) {
      setBaglantiKaynak(null);
      return;
    }
    setSecim({ tip: "kutu", id });
  };

  const okBaglaBaslat = () => {
    if (!secilenKutu) return;
    setBaglantiKaynak(secilenKutu.id);
  };

  const kutuHareket = (id, x, y) =>
    setKutular((o) =>
      o.map((k) =>
        k.id === id
          ? {
              ...k,
              x: sinirla(x, KUTU_W / 2, CANVAS_W - KUTU_W / 2),
              y: sinirla(y, KUTU_H / 2, CANVAS_H - KUTU_H / 2),
            }
          : k
      )
    );

  const metinDegistir = (id, metin) =>
    setKutular((o) => o.map((k) => (k.id === id ? { ...k, metin } : k)));

  const soruDegistir = (id, soru) =>
    setOklar((o) => o.map((x) => (x.id === id ? { ...x, soru } : x)));

  const kutuSil = (id) => {
    setKutular((o) => o.filter((k) => k.id !== id));
    setOklar((o) => o.filter((x) => x.from !== id && x.to !== id));
    setSecim(null);
  };

  const okSil = (id) => {
    setOklar((o) => o.filter((x) => x.id !== id));
    setSecim(null);
  };

  // Alt barda gösterilecek içerik. Seçim yoksa ipucu, ok bağlama sırasında yönlendirme.
  const altBarIcerik = () => {
    if (baglantiKaynak) {
      return <Text style={styles.ipucu}>Bağlamak istediğin kutuya dokun</Text>;
    }
    if (secilenKutu) {
      return (
        <View style={styles.barSatir}>
          <TextInput
            value={secilenKutu.metin}
            onChangeText={(m) => metinDegistir(secilenKutu.id, m)}
            placeholder="Kutunun metni"
            placeholderTextColor={theme.colors.metinSolgun}
            style={styles.barGirdi}
          />
          <Pressable onPress={okBaglaBaslat} style={styles.barButon}>
            <Text style={styles.barButonYazi}>Ok bağla</Text>
          </Pressable>
          <Pressable onPress={() => kutuSil(secilenKutu.id)} hitSlop={8}>
            <Text style={styles.barSil}>Sil</Text>
          </Pressable>
        </View>
      );
    }
    if (secilenOk) {
      return (
        <View style={styles.barSatir}>
          <TextInput
            value={secilenOk.soru}
            onChangeText={(s) => soruDegistir(secilenOk.id, s)}
            placeholder="Okun üstündeki soru"
            placeholderTextColor={theme.colors.metinSolgun}
            style={styles.barGirdi}
          />
          <Pressable onPress={() => okSil(secilenOk.id)} hitSlop={8}>
            <Text style={styles.barSil}>Sil</Text>
          </Pressable>
        </View>
      );
    }
    return <Text style={styles.ipucu}>Yeni kutu için boş alana dokun</Text>;
  };

  return (
    <View style={styles.kok}>
      <View style={styles.kaydetCubugu}>
        <Text style={[styles.kaydetDurum, kaydetDurum === "hata" && styles.kaydetHata]}>
          {DURUM_YAZI[kaydetDurum]}
        </Text>
        <Pressable
          onPress={() => kaydetRef.current?.()}
          disabled={kaydetDurum === "kaydediliyor"}
          style={({ pressed }) => [
            styles.kaydetButon,
            kaydetDurum === "kaydediliyor" && styles.kaydetPasif,
            pressed && { transform: [{ scale: 0.97 }] },
          ]}
        >
          <Text style={styles.kaydetYazi}>Kaydet</Text>
        </Pressable>
      </View>

      <View style={styles.tuvalKapsayici}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.yatay}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View
              {...alanPan.panHandlers}
              style={{
                width: CANVAS_W,
                height: CANVAS_H,
                backgroundColor: theme.colors.tuvalZemin,
              }}
            >
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                <Svg width={CANVAS_W} height={CANVAS_H}>
                  {oklar.map((ok) => {
                    const a = harita[ok.from];
                    const b = harita[ok.to];
                    if (!a || !b) return null;
                    const g = okNoktalari(a, b);
                    const renk = secim?.id === ok.id ? theme.colors.vurgu : "#9CA3AF";
                    return (
                      <Svg key={ok.id}>
                        <Line x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2} stroke={renk} strokeWidth={2} />
                        <Polygon points={g.ucgen} fill={renk} />
                      </Svg>
                    );
                  })}
                </Svg>
              </View>

              {oklar.map((ok) => {
                const a = harita[ok.from];
                const b = harita[ok.to];
                if (!a || !b) return null;
                const g = okNoktalari(a, b);
                const orta = { x: (g.x1 + g.x2) / 2, y: (g.y1 + g.y2) / 2 };
                return (
                  <Pressable
                    key={ok.id}
                    onPress={() => setSecim({ tip: "ok", id: ok.id })}
                    style={[styles.okEtiket, { left: orta.x - 80, top: orta.y - 34 }]}
                  >
                    <Text
                      style={[
                        styles.okEtiketYazi,
                        !ok.soru && styles.soluk,
                        secim?.id === ok.id && styles.okEtiketSecili,
                      ]}
                      numberOfLines={1}
                    >
                      {ok.soru || "soru ekle"}
                    </Text>
                  </Pressable>
                );
              })}

              {kutular.map((k) => (
                <Kutu
                  key={k.id}
                  kutu={k}
                  secili={secim?.tip === "kutu" && secim.id === k.id}
                  baglantiBekliyor={baglantiKaynak === k.id}
                  onSecim={kutuSecimi}
                  onHareket={kutuHareket}
                  onBitti={() => {}}
                />
              ))}
            </View>
          </ScrollView>
        </ScrollView>
      </View>

      <View style={styles.altBar}>{altBarIcerik()}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  kok: { flex: 1, backgroundColor: theme.colors.zemin },

  kaydetCubugu: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  kaydetDurum: { fontFamily: theme.fonts.normal, fontSize: 13, color: theme.colors.metinSolgun },
  kaydetHata: { color: "#D9423A" },
  kaydetButon: {
    backgroundColor: theme.colors.vurgu,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 20,
  },
  kaydetPasif: { opacity: 0.5 },
  kaydetYazi: { fontFamily: theme.fonts.kalin, fontSize: 14, color: "#FFFFFF" },

  tuvalKapsayici: {
    flex: 1,
    backgroundColor: theme.colors.tuvalZemin,
    borderRadius: theme.radius.kart,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.colors.tuvalIzgara,
  },
  yatay: { flex: 1 },

  kutu: {
    position: "absolute",
    width: KUTU_W,
    minHeight: KUTU_H,
    justifyContent: "center",
    backgroundColor: theme.colors.kart,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: theme.colors.tuvalIzgara,
    paddingHorizontal: 12,
    paddingVertical: 8,
    shadowColor: theme.colors.ikincil,
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  kutuSecili: { borderColor: theme.colors.vurgu, borderWidth: 2 },
  kutuBaglanti: { backgroundColor: theme.colors.ikincilYumusak },
  kutuMetin: {
    fontFamily: theme.fonts.yari,
    fontSize: 15,
    color: theme.colors.ikincil,
    textAlign: "center",
  },
  soluk: { color: theme.colors.metinSolgun, fontFamily: theme.fonts.normal },

  okEtiket: { position: "absolute", width: 160, alignItems: "center" },
  okEtiketYazi: {
    fontFamily: theme.fonts.yari,
    fontSize: 12,
    color: theme.colors.ikincil,
    backgroundColor: theme.colors.tuvalZemin,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: "hidden",
  },
  okEtiketSecili: { color: theme.colors.vurgu },

  altBar: {
    marginTop: theme.spacing.md,
    minHeight: 56,
    backgroundColor: theme.colors.kart,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    justifyContent: "center",
    shadowColor: theme.colors.ikincil,
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  barSatir: { flexDirection: "row", alignItems: "center", gap: theme.spacing.sm },
  barGirdi: {
    flex: 1,
    fontFamily: theme.fonts.normal,
    fontSize: 15,
    color: theme.colors.ikincil,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  barButon: {
    backgroundColor: theme.colors.ikincilYumusak,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  barButonYazi: { fontFamily: theme.fonts.yari, fontSize: 13, color: theme.colors.ikincil },
  barSil: { fontFamily: theme.fonts.yari, fontSize: 14, color: "#D9423A", paddingHorizontal: 6 },
  ipucu: {
    fontFamily: theme.fonts.normal,
    fontSize: 14,
    color: theme.colors.metinSolgun,
    textAlign: "center",
  },
});