import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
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
const MIN_OLCEK = 0.4;
const MAX_OLCEK = 2.5;
const UZUN_BASMA = 350;
const WEB = Platform.OS === "web";
const BASLANGIC_VP = { x: 40, y: 40, s: 1 };

const uid = () => Math.random().toString(36).slice(2, 10);
const sinirla = (v, min, max) => Math.max(min, Math.min(max, v));
const dunyaya = (p, v) => ({ x: (p.x - v.x) / v.s, y: (p.y - v.y) / v.s });

const DURUM_YAZI = {
  hazir: "",
  bekliyor: "Değişiklik var",
  kaydediliyor: "Kaydediliyor…",
  kaydedildi: "Kaydedildi",
  hata: "Kaydedilemedi",
};

function okNoktalari(a, b, genislik) {
  const yarim = genislik / 2;
  const x1 = a.sx + yarim;
  const y1 = a.sy;
  const x2 = b.sx - yarim;
  const y2 = b.sy;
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

// Kutu kendi dokunuşunu tüketir. Kaydırma modundayken (Space ya da Alt) sürüklenmez.
function Kutu({ kutu, ekran, olcek, secili, baglantiBekliyor, kaydirmaModu, onSecim, onHareket }) {
  const cb = useRef({});
  cb.current = { kutu, olcek, kaydirmaModu, onSecim, onHareket };
  const baslangic = useRef({ x: 0, y: 0 });
  const hareket = useRef(false);

  const handlers = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !cb.current.kaydirmaModu,
      onMoveShouldSetPanResponder: (_, g) =>
        !cb.current.kaydirmaModu && Math.abs(g.dx) + Math.abs(g.dy) > 4,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        baslangic.current = { x: cb.current.kutu.x, y: cb.current.kutu.y };
        hareket.current = false;
      },
      onPanResponderMove: (_, g) => {
        if (Math.abs(g.dx) + Math.abs(g.dy) > 4) hareket.current = true;
        const s = cb.current.olcek;
        cb.current.onHareket(
          cb.current.kutu.id,
          baslangic.current.x + g.dx / s,
          baslangic.current.y + g.dy / s
        );
      },
      onPanResponderRelease: () => {
        if (!hareket.current) cb.current.onSecim(cb.current.kutu.id);
      },
    })
  ).current;

  const w = KUTU_W * olcek;
  const h = KUTU_H * olcek;

  return (
    <View
      {...handlers.panHandlers}
      style={[
        styles.kutu,
        {
          left: ekran.sx - w / 2,
          top: ekran.sy - h / 2,
          width: w,
          minHeight: h,
        },
        secili && styles.kutuSecili,
        baglantiBekliyor && styles.kutuBaglanti,
      ]}
    >
      <Text
        style={[
          styles.kutuMetin,
          { fontSize: sinirla(15 * olcek, 10, 18) },
          !kutu.metin && styles.soluk,
        ]}
        numberOfLines={3}
      >
        {kutu.metin || "Yazmak için dokun"}
      </Text>
    </View>
  );
}

export default function Tuval({ ilk, onKaydet }) {
  const [kutular, setKutular] = useState(ilk?.kutular ?? []);
  const [oklar, setOklar] = useState(ilk?.oklar ?? []);
  const [secim, setSecim] = useState(null);
  const [baglantiKaynak, setBaglantiKaynak] = useState(null);
  const [kaydetDurum, setKaydetDurum] = useState("hazir");
  const [vp, setVpState] = useState(BASLANGIC_VP);
  const [boyut, setBoyut] = useState({ w: 0, h: 0 });
  const [tus, setTus] = useState({ bosluk: false, alt: false });
  const [surukleniyor, setSurukleniyor] = useState(false);

  const vpRef = useRef(BASLANGIC_VP);
  const boyutRef = useRef({ w: 0, h: 0 });
  const kapRef = useRef(null);
  const kapSayfa = useRef({ x: 0, y: 0 });
  const hazir = useRef(false);
  const kaydetRef = useRef(null);
  const guncel = useRef({});
  const basla = useRef({ x: 0, y: 0 });
  const baslaVp = useRef(BASLANGIC_VP);
  const hareketEtti = useRef(false);
  const pinch = useRef(null);
  const panModu = useRef(false);
  const uzunBasildi = useRef(false);
  const basmaZamanlayici = useRef(null);
  const bosluk = useRef(false);
  const alt = useRef(false);

  // Ofseti ve ölçeği sınırlar. Tuval tamamen ekrandan kaybolmasın diye.
  const vpSinirla = (v) => {
    const s = sinirla(v.s, MIN_OLCEK, MAX_OLCEK);
    const { w, h } = boyutRef.current;
    const minX = w - CANVAS_W * s - 120;
    const minY = h - CANVAS_H * s - 120;
    return {
      s,
      x: Math.min(120, Math.max(minX, v.x)),
      y: Math.min(120, Math.max(minY, v.y)),
    };
  };

  const setVp = (v) => {
    const c = vpSinirla(v);
    vpRef.current = c;
    setVpState(c);
  };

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

  // Web: Space ve Alt tuşlarını dinler. Metin alanına yazarken devreye girmez.
  useEffect(() => {
    if (!WEB) return;
    const metinAlaninda = (e) =>
      e.target?.tagName === "INPUT" || e.target?.tagName === "TEXTAREA";

    const bas = (e) => {
      if (metinAlaninda(e)) return;
      if (e.code === "Space") {
        e.preventDefault();
        bosluk.current = true;
        setTus((t) => ({ ...t, bosluk: true }));
      }
      if (e.key === "Alt") {
        e.preventDefault();
        alt.current = true;
        setTus((t) => ({ ...t, alt: true }));
      }
    };
    const birak = (e) => {
      if (e.code === "Space") {
        bosluk.current = false;
        setTus((t) => ({ ...t, bosluk: false }));
      }
      if (e.key === "Alt") {
        alt.current = false;
        setTus((t) => ({ ...t, alt: false }));
      }
    };
    const sifirla = () => {
      bosluk.current = false;
      alt.current = false;
      setTus({ bosluk: false, alt: false });
    };

    window.addEventListener("keydown", bas);
    window.addEventListener("keyup", birak);
    window.addEventListener("blur", sifirla);
    return () => {
      window.removeEventListener("keydown", bas);
      window.removeEventListener("keyup", birak);
      window.removeEventListener("blur", sifirla);
    };
  }, []);

  // Web: Alt + tekerlek ile imlecin altına doğru yakınlaştırır
  useEffect(() => {
    if (!WEB) return;
    const tekerlek = (e) => {
      if (!e.altKey) return;
      const kap = kapRef.current;
      const r = kap?.getBoundingClientRect?.();
      if (!r) return;
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (x < 0 || y < 0 || x > r.width || y > r.height) return;
      e.preventDefault();
      const v = vpRef.current;
      const d = dunyaya({ x, y }, v);
      const s = v.s * Math.exp(-e.deltaY * 0.0015);
      setVp({ s, x: x - d.x * s, y: y - d.y * s });
    };
    window.addEventListener("wheel", tekerlek, { passive: false });
    return () => window.removeEventListener("wheel", tekerlek);
  }, []);

  const onLayout = (e) => {
    const { width, height } = e.nativeEvent.layout;
    boyutRef.current = { w: width, h: height };
    setBoyut({ w: width, h: height });
    kapRef.current?.measure?.((_x, _y, _w, _h, px, py) => {
      kapSayfa.current = { x: px, y: py };
    });
  };

  const alanaTikla = (p) => {
    const { baglantiKaynak: bk, secim: s } = guncel.current;
    if (bk) {
      setBaglantiKaynak(null);
      return;
    }
    if (s) {
      setSecim(null);
      return;
    }
    const d = dunyaya(p, vpRef.current);
    const id = uid();
    setKutular((o) => [
      ...o,
      {
        id,
        x: sinirla(Math.round(d.x), KUTU_W / 2, CANVAS_W - KUTU_W / 2),
        y: sinirla(Math.round(d.y), KUTU_H / 2, CANVAS_H - KUTU_H / 2),
        metin: "",
      },
    ]);
    setSecim({ tip: "kutu", id });
  };

  // Tuvalin boş alanındaki tüm jestler: tıklama, basılı tutup kaydırma, iki parmak, Space/Alt
  const alan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const { locationX, locationY } = e.nativeEvent;
        basla.current = { x: locationX, y: locationY };
        baslaVp.current = vpRef.current;
        hareketEtti.current = false;
        uzunBasildi.current = false;
        pinch.current = null;
        panModu.current = false;

        if (!WEB) {
          clearTimeout(basmaZamanlayici.current);
          basmaZamanlayici.current = setTimeout(() => {
            panModu.current = true;
            uzunBasildi.current = true;
            setSurukleniyor(true);
          }, UZUN_BASMA);
        }
      },
      onPanResponderMove: (e, g) => {
        const dokunmalar = e.nativeEvent.touches;

        // İki parmak: yakınlaştırma ve birlikte kaydırma
        if (dokunmalar && dokunmalar.length >= 2) {
          clearTimeout(basmaZamanlayici.current);
          const [a, b] = dokunmalar;
          const mesafe = Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
          const merkez = {
            x: (a.pageX + b.pageX) / 2 - kapSayfa.current.x,
            y: (a.pageY + b.pageY) / 2 - kapSayfa.current.y,
          };
          if (!pinch.current) {
            pinch.current = {
              mesafe,
              vp: vpRef.current,
              dunya: dunyaya(merkez, vpRef.current),
            };
            hareketEtti.current = true;
            return;
          }
          const s = pinch.current.vp.s * (mesafe / pinch.current.mesafe);
          setVp({
            s,
            x: merkez.x - pinch.current.dunya.x * s,
            y: merkez.y - pinch.current.dunya.y * s,
          });
          return;
        }

        if (Math.abs(g.dx) + Math.abs(g.dy) > 6) hareketEtti.current = true;
        if (!hareketEtti.current) return;

        // Web: Space basılıyken sürükleyince kaydır
        if (WEB && bosluk.current) {
          setSurukleniyor(true);
          setVp({
            ...baslaVp.current,
            x: baslaVp.current.x + g.dx,
            y: baslaVp.current.y + g.dy,
          });
          return;
        }

        // Mobil: basılı tutup sürükleyince kaydır
        if (!WEB && panModu.current) {
          setVp({
            ...baslaVp.current,
            x: baslaVp.current.x + g.dx,
            y: baslaVp.current.y + g.dy,
          });
          return;
        }

        // Web: Alt basılıyken yukarı/aşağı sürükleyince yakınlaştır
        if (WEB && alt.current) {
          const d = dunyaya(basla.current, baslaVp.current);
          const s = baslaVp.current.s * Math.exp(-g.dy * 0.004);
          setVp({ s, x: basla.current.x - d.x * s, y: basla.current.y - d.y * s });
        }
      },
      onPanResponderRelease: () => {
        clearTimeout(basmaZamanlayici.current);
        const tapMi =
          !hareketEtti.current && !pinch.current && !uzunBasildi.current;
        if (tapMi) alanaTikla(basla.current);
        panModu.current = false;
        pinch.current = null;
        setSurukleniyor(false);
      },
      onPanResponderTerminate: () => {
        clearTimeout(basmaZamanlayici.current);
        panModu.current = false;
        pinch.current = null;
        setSurukleniyor(false);
      },
    })
  ).current;

  const yakinlastir = (carpan) => {
    const v = vpRef.current;
    const { w, h } = boyutRef.current;
    const mx = w / 2;
    const my = h / 2;
    const d = dunyaya({ x: mx, y: my }, v);
    const s = v.s * carpan;
    setVp({ s, x: mx - d.x * s, y: my - d.y * s });
  };

  const secilenKutu = secim?.tip === "kutu" ? kutular.find((k) => k.id === secim.id) : null;
  const secilenOk = secim?.tip === "ok" ? oklar.find((o) => o.id === secim.id) : null;

  guncel.current = { secim, baglantiKaynak };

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

  const ekranaCevir = (k) => ({ sx: vp.x + k.x * vp.s, sy: vp.y + k.y * vp.s });
  const ekranHarita = Object.fromEntries(kutular.map((k) => [k.id, { ...k, ...ekranaCevir(k) }]));
  const kutuGenislik = KUTU_W * vp.s;

  const imlec = WEB
    ? surukleniyor
      ? "grabbing"
      : tus.bosluk
      ? "grab"
      : tus.alt
      ? "zoom-in"
      : undefined
    : undefined;

  const ipucuMetni = WEB
    ? "Yeni kutu: boş alana tıkla · Kaydır: Space basılı tut · Yakınlaştır: Alt + tekerlek"
    : "Yeni kutu: boş alana dokun · Kaydır: basılı tutup sürükle · Yakınlaştır: iki parmak";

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
    return <Text style={styles.ipucu}>{ipucuMetni}</Text>;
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

      <View
        ref={kapRef}
        onLayout={onLayout}
        {...alan.panHandlers}
        style={[styles.tuvalKapsayici, WEB && { cursor: imlec }]}
      >
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width={boyut.w} height={boyut.h}>
            {oklar.map((ok) => {
              const a = ekranHarita[ok.from];
              const b = ekranHarita[ok.to];
              if (!a || !b) return null;
              const g = okNoktalari(a, b, kutuGenislik);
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
          const a = ekranHarita[ok.from];
          const b = ekranHarita[ok.to];
          if (!a || !b) return null;
          const g = okNoktalari(a, b, kutuGenislik);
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
            ekran={ekranaCevir(k)}
            olcek={vp.s}
            secili={secim?.tip === "kutu" && secim.id === k.id}
            baglantiBekliyor={baglantiKaynak === k.id}
            kaydirmaModu={WEB && (tus.bosluk || tus.alt)}
            onSecim={kutuSecimi}
            onHareket={kutuHareket}
          />
        ))}

        <View style={styles.olcekKontrol}>
          <Pressable onPress={() => yakinlastir(0.8)} hitSlop={6} style={styles.olcekButon}>
            <Text style={styles.olcekYazi}>−</Text>
          </Pressable>
          <Pressable onPress={() => setVp(BASLANGIC_VP)} hitSlop={6} style={styles.olcekButon}>
            <Text style={styles.olcekYaziKucuk}>{Math.round(vp.s * 100)}%</Text>
          </Pressable>
          <Pressable onPress={() => yakinlastir(1.25)} hitSlop={6} style={styles.olcekButon}>
            <Text style={styles.olcekYazi}>+</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.altBar}>{altBarIcerik()}</View>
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

  kutu: {
    position: "absolute",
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

  olcekKontrol: {
    position: "absolute",
    right: theme.spacing.md,
    bottom: theme.spacing.md,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.kart,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    overflow: "hidden",
  },
  olcekButon: { paddingVertical: 6, paddingHorizontal: 12 },
  olcekYazi: { fontFamily: theme.fonts.kalin, fontSize: 18, color: theme.colors.ikincil },
  olcekYaziKucuk: { fontFamily: theme.fonts.yari, fontSize: 12, color: theme.colors.metinSolgun },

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
    fontSize: 13,
    color: theme.colors.metinSolgun,
    textAlign: "center",
  },
});