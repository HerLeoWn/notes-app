import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  PanResponder,
} from "react-native";
import Svg, { Line, Polygon } from "react-native-svg";
import { theme } from "@/theme";

const KUTU_W = 170;
const KUTU_H = 64;
const CANVAS_W = 1600;
const CANVAS_H = 1000;
const uid = () => Math.random().toString(36).slice(2, 10);
const sinirla = (v, min, max) => Math.max(min, Math.min(max, v));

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
    x1, y1, x2, y2,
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

export default function Tuval({ ilk, onKaydet }) {
  const [kutular, setKutular] = useState(ilk?.kutular ?? []);
  const [oklar, setOklar] = useState(ilk?.oklar ?? []);
  const [secim, setSecim] = useState(null); // { tip: "kutu" | "ok", id }
  const [baglantiKaynak, setBaglantiKaynak] = useState(null);
  const [ipucu, setIpucu] = useState("");
  const hazir = useRef(false);

  // Her çizimde güncel fonksiyonu tutar, PanResponder eski değeri kullanmasın diye
  const alanCb = useRef(null);
  const alanBaslangic = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!hazir.current) {
      hazir.current = true;
      return;
    }
    const zamanlayici = setTimeout(() => onKaydet({ kutular, oklar }), 700);
    return () => clearTimeout(zamanlayici);
  }, [kutular, oklar, onKaydet]);

  // Tuval boş alanına dokunma. Yalnızca tuvalin kendisi yanıt verdiğinde çalışır.
  const alanaTikla = (x, y) => {
    if (baglantiKaynak) {
      setBaglantiKaynak(null);
      setIpucu("");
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
      // Yatay ya da dikey kaydırma yapılırsa tuval yanıtı bırakır, ScrollView devralır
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
      setIpucu("");
      setSecim({ tip: "kutu", id });
      return;
    }
    if (baglantiKaynak === id) {
      setBaglantiKaynak(null);
      setIpucu("");
      return;
    }
    setSecim({ tip: "kutu", id });
  };

  const okBaglaBaslat = () => {
    setBaglantiKaynak(secilenKutu.id);
    setIpucu("Bağlamak istediğin kutuya dokun. Vazgeçmek için boş alana dokun.");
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

  return (
    <View style={styles.kok}>
      {!!ipucu && <Text style={styles.ipucuYazi}>{ipucu}</Text>}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.yatay}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View
            {...alanPan.panHandlers}
            style={{ width: CANVAS_W, height: CANVAS_H }}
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

      {secilenKutu && (
        <View style={styles.panel}>
          <TextInput
            value={secilenKutu.metin}
            onChangeText={(m) => metinDegistir(secilenKutu.id, m)}
            placeholder="Kutunun metni"
            placeholderTextColor={theme.colors.metinSolgun}
            style={styles.girdi}
          />
          <View style={styles.panelButonlar}>
            <Btn label="Ok bağla" onPress={okBaglaBaslat} />
            <Btn label="Kutuyu sil" tehlike onPress={() => kutuSil(secilenKutu.id)} />
          </View>
        </View>
      )}

      {secilenOk && (
        <View style={styles.panel}>
          <TextInput
            value={secilenOk.soru}
            onChangeText={(s) => soruDegistir(secilenOk.id, s)}
            placeholder="Okun üstündeki soru"
            placeholderTextColor={theme.colors.metinSolgun}
            style={styles.girdi}
          />
          <View style={styles.panelButonlar}>
            <Btn label="Oku sil" tehlike onPress={() => okSil(secilenOk.id)} />
          </View>
        </View>
      )}
    </View>
  );
}

function Btn({ label, onPress, tehlike }) {
  return (
    <Pressable onPress={onPress} style={[styles.btn, tehlike && styles.btnTehlike]}>
      <Text style={[styles.btnYazi, tehlike && styles.btnYaziTehlike]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kok: { flex: 1 },
  ipucuYazi: {
    fontFamily: theme.fonts.yari,
    fontSize: 14,
    color: theme.colors.vurgu,
    paddingVertical: theme.spacing.sm,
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
    borderColor: theme.colors.sinir,
    paddingHorizontal: 12,
    paddingVertical: 8,
    shadowColor: theme.colors.ikincil,
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  kutuSecili: { borderColor: theme.colors.vurgu, borderWidth: 2 },
  kutuBaglanti: { backgroundColor: theme.colors.ikincilYumusak },
  kutuMetin: { fontFamily: theme.fonts.yari, fontSize: 15, color: theme.colors.ikincil, textAlign: "center" },
  soluk: { color: theme.colors.metinSolgun, fontFamily: theme.fonts.normal },
  okEtiket: { position: "absolute", width: 160, alignItems: "center" },
  okEtiketYazi: {
    fontFamily: theme.fonts.yari,
    fontSize: 12,
    color: theme.colors.ikincil,
    backgroundColor: theme.colors.zemin,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: "hidden",
  },
  okEtiketSecili: { color: theme.colors.vurgu },
  panel: {
    backgroundColor: theme.colors.kart,
    borderTopWidth: 1,
    borderColor: theme.colors.sinir,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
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
  },
  panelButonlar: { flexDirection: "row", gap: theme.spacing.sm },
  btn: {
    backgroundColor: theme.colors.ikincilYumusak,
    borderRadius: theme.radius.buton,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  btnYazi: { fontFamily: theme.fonts.yari, fontSize: 14, color: theme.colors.ikincil },
  btnTehlike: { backgroundColor: "#FDE7E5" },
  btnYaziTehlike: { color: "#D9423A" },
});