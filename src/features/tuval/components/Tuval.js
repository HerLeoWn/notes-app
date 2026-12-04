import { useEffect, useRef, useState, useCallback } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, PanResponder, Platform, useColorScheme } from "react-native";
import Svg, { Path } from "react-native-svg";
import { theme, temayiSec } from "@/theme";
import TuvalPomodoro from "./TuvalPomodoro";
import { useCalismaCtx } from "@/features/calisma/CalismaContext";

const KAYIT_GECIKME = 700;
const KUTU_W = 240;
const KUTU_H = 84;
const MIN_OLCEK = 0.3;
const MAX_OLCEK = 3;
const WEB = Platform.OS === "web";
const BASLANGIC_VP = { x: 60, y: 60, s: 1 };
const OK_ETIKET_W = 170;
const KARAKTER_SATIR = 24;
const SATIR_YUK = 22;
const GRID_BOYUT = 40;
const UNDO_LIMIT = 50;

const GIRDI_TEMIZ = WEB ? { outlineStyle: "none", borderWidth: 0 } : { borderWidth: 0 };
const IPUCU = WEB
  ? "Boş alana tıkla: yeni kutu · Alt + tekerlek: yakınlaştır · Enter: düzenle · Esc: iptal · Tab: alt kutu · Ctrl+Z: geri al"
  : "Boş alana dokun: yeni kutu · İki parmak: yakınlaştır";

const uid = () => Math.random().toString(36).slice(2, 10);
const sinirla = (v, min, max) => Math.max(min, Math.min(max, v));
const dunyaya = (p, v) => ({ x: (p.x - v.x) / v.s, y: (p.y - v.y) / v.s });
const gridSnap = (v) => Math.round(v / GRID_BOYUT) * GRID_BOYUT;

const yankiKaydet = (y, setY, setYIdx, yeniKutular, yeniOklar, idx) => {
  const yenis = y.slice(0, idx + 1);
  yenis.push({ kutular: yeniKutular, oklar: yeniOklar });
  if (yenis.length > UNDO_LIMIT) yenis.shift();
  setY(yenis);
  setYIdx(yenis.length - 1);
};

const kutuYuk = (k) =>
  Math.max(KUTU_H, 36 + Math.ceil((k.metin?.length || 0) / KARAKTER_SATIR) * SATIR_YUK);

const kutuEkranRect = (k, V) => ({
  x: V.x + k.x * V.s,
  y: V.y + k.y * V.s,
  w: KUTU_W * V.s,
  h: kutuYuk(k) * V.s,
});

function okYolu(a, b) {
  const cx1 = a.x;
  const cy1 = a.y;
  const cx2 = b.x;
  const cy2 = b.y;
  const dx = cx2 - cx1;
  const dy = cy2 - cy1;
  const adx = Math.abs(dx);
  const ady = Math.abs(dy);

  let x1, y1, x2, y2;
  let kontrol1 = { x: 0, y: 0 };
  let kontrol2 = { x: 0, y: 0 };
  const yay = Math.min(adx, ady) * 0.3;

  if (adx >= ady) {
    const yon = dx >= 0 ? 1 : -1;
    x1 = cx1 + (yon * a.w) / 2;
    y1 = cy1;
    x2 = cx2 - (yon * b.w) / 2;
    y2 = cy2;
    kontrol1 = { x: x1 + yon * yay, y: y1 };
    kontrol2 = { x: x2 - yon * yay, y: y2 };
  } else {
    const yon = dy >= 0 ? 1 : -1;
    x1 = cx1;
    y1 = cy1 + (yon * a.h) / 2;
    x2 = cx2;
    y2 = cy2 - (yon * b.h) / 2;
    kontrol1 = { x: x1, y: y1 + yon * yay };
    kontrol2 = { x: x2, y: y2 - yon * yay };
  }

  const aci = Math.atan2(y2 - kontrol2.y, x2 - kontrol2.x);
  const u = 11;
  const ucGen = [
    x2, y2,
    x2 - u * Math.cos(aci - 0.42), y2 - u * Math.sin(aci - 0.42),
    x2 - u * Math.cos(aci + 0.42), y2 - u * Math.sin(aci + 0.42),
  ];

  const yol = `M ${x1} ${y1} C ${kontrol1.x} ${kontrol1.y} ${kontrol2.x} ${kontrol2.y} ${x2} ${y2}`;
  return { yol, ucGen, orta: { x: (x1 + x2) / 2, y: (y1 + y2) / 2 } };
}

function Kutu({ kutu, r, olcek, secili, baglantiBekliyor, duzenleniyor, taslak, onTaslak, colors }) {
  const yazi = sinirla(16 * olcek, 11, 22);
  const s = getStyles(colors);
  return (
    <View
      pointerEvents={duzenleniyor ? "auto" : "none"}
      style={[
        s.kutu,
        {
          left: r.x - r.w / 2,
          top: r.y - r.h / 2,
          width: r.w,
          minHeight: r.h,
          paddingHorizontal: 14 * olcek,
          paddingVertical: 10 * olcek,
          borderRadius: 18 * olcek,
        },
        secili && s.kutuSecili,
        baglantiBekliyor && s.kutuBaglanti,
      ]}
    >
      {duzenleniyor ? (
        <TextInput
          value={taslak}
          onChangeText={onTaslak}
          autoFocus
          multiline
          scrollEnabled={false}
          placeholder="Yaz…"
          placeholderTextColor={colors.ikincilSolgun}
          selectionColor={colors.tuvalVurgu}
          underlineColorAndroid="transparent"
          style={[s.kutuGirdi, GIRDI_TEMIZ, { fontSize: yazi }]}
        />
      ) : (
        <Text
          selectable={false}
          style={[s.kutuMetin, { fontSize: yazi }, !kutu.metin && s.soluk]}
        >
          {kutu.metin || "Yazmak için dokun"}
        </Text>
      )}
    </View>
  );
}

function YanPanel({ seciliKutu, seciliOk, metin, onMetinDegis, onKapat, onKaydet, colors }) {
  if (!seciliKutu && !seciliOk) return null;
  const s = getStyles(colors);
  const baslik = seciliKutu ? "Kutu Detayı" : "Ok Detayı (Soru)";
  const placeholder = seciliKutu ? "Kutu içeriği..." : "Soru metni...";

  return (
    <View style={s.yanPanel}>
      <View style={s.yanPanelUst}>
        <Text style={s.yanPanelBaslik}>{baslik}</Text>
        <Pressable onPress={onKapat} hitSlop={10} style={s.yanPanelKapat}>
          <Text style={s.yanPanelKapatYazi}>✕</Text>
        </Pressable>
      </View>
      <TextInput
        value={metin}
        onChangeText={onMetinDegis}
        multiline
        placeholder={placeholder}
        placeholderTextColor={colors.ikincilSolgun}
        selectionColor={colors.tuvalVurgu}
        underlineColorAndroid="transparent"
        style={s.yanPanelGirdi}
      />
      <Pressable onPress={onKaydet} style={s.yanPanelKaydet}>
        <Text style={s.yanPanelKaydetYazi}>Kaydet</Text>
      </Pressable>
    </View>
  );
}

export default function Tuval({ ilk, onDegisti }) {
  const [kutular, setKutular] = useState(ilk?.kutular ?? []);
  const [oklar, setOklar] = useState(ilk?.oklar ?? []);
  const [secim, setSecim] = useState(null);
  const [baglanti, setBaglanti] = useState(null);
  const [duzenle, setDuzenle] = useState(null);
  const [taslak, setTaslak] = useState("");
  const [vp, setVpState] = useState(BASLANGIC_VP);
  const [boyut, setBoyut] = useState({ w: 0, h: 0 });
  const [tus, setTus] = useState({ bosluk: false, alt: false, ctrl: false });
  const [surukleniyor, setSurukleniyor] = useState(false);
  const [yanki, setYanki] = useState([]);
  const [yankiIndex, setYankiIndex] = useState(-1);
  const [yanPanel, setYanPanel] = useState(null);
  const [yanPanelMetin, setYanPanelMetin] = useState("");

  const renkSemasi = useColorScheme();
  const colors = temayiSec(renkSemasi === "dark");
  const s = getStyles(colors);

  const calisma = useCalismaCtx();
  const aktifBaslangic = calisma?.durum?.oda?.baslangic || calisma?.durum?.kisisel?.baslangic || null;

  useEffect(() => {
    if (ilk?.kutular || ilk?.oklar) {
      setYanki([{ kutular: ilk?.kutular ?? [], oklar: ilk?.oklar ?? [] }]);
      setYankiIndex(0);
    }
  }, [ilk]);

  const vpRef = useRef(BASLANGIC_VP);
  const boyutRef = useRef({ w: 0, h: 0 });
  const kapRef = useRef(null);
  const kapSayfa = useRef({ x: 0, y: 0 });
  const hazir = useRef(false);
  const jest = useRef(null);
  const bosluk = useRef(false);
  const alt = useRef(false);

  const durumRef = useRef({});
  durumRef.current = { kutular, oklar, secim, baglanti, duzenle, taslak };
  const timerRef = useRef(null);

  const yankiTetikle = () => {
    const { kutular: k, oklar: o } = durumRef.current;
    yankiKaydet(yanki, setYanki, setYankiIndex, k, o, yankiIndex);
  };

  useEffect(() => {
    if (!hazir.current) {
      hazir.current = true;
      return;
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => onDegisti?.({ kutular, oklar }), KAYIT_GECIKME);
  }, [kutular, oklar, onDegisti]);

  const setVp = (v) => {
    const c = { s: sinirla(v.s, MIN_OLCEK, MAX_OLCEK), x: v.x, y: v.y };
    vpRef.current = c;
    setVpState(c);
  };

  const onLayout = (e) => {
    const { width, height } = e.nativeEvent.layout;
    boyutRef.current = { w: width, h: height };
    setBoyut({ w: width, h: height });
    kapRef.current?.measure?.((_x, _y, _w, _h, px, py) => {
      kapSayfa.current = { x: px, y: py };
    });
  };

  const yerelNokta = (e) => ({
    x: e.nativeEvent.pageX - kapSayfa.current.x,
    y: e.nativeEvent.pageY - kapSayfa.current.y,
  });

  const kayitliMetin = (tip, id) => {
    const d = durumRef.current;
    if (tip === "kutu") return d.kutular.find((k) => k.id === id)?.metin ?? "";
    return d.oklar.find((o) => o.id === id)?.soru ?? "";
  };

  const degisiklikVar = () => {
    const d = durumRef.current;
    return !!d.duzenle && d.taslak !== kayitliMetin(d.duzenle.tip, d.duzenle.id);
  };

  const duzenlemeyeAc = (tip, id) => {
    setSecim({ tip, id });
    setDuzenle({ tip, id });
    setTaslak(kayitliMetin(tip, id));
  };

  const duzenlemeKapat = () => {
    setDuzenle(null);
    setTaslak("");
  };

  const kutuSil = (id) => {
    yankiTetikle();
    setKutular((o) => o.filter((k) => k.id !== id));
    setOklar((o) => o.filter((x) => x.from !== id && x.to !== id));
    setSecim(null);
    if (durumRef.current.duzenle?.id === id) duzenlemeKapat();
  };

  const okSil = (id) => {
    yankiTetikle();
    setOklar((o) => o.filter((x) => x.id !== id));
    setSecim(null);
    if (durumRef.current.duzenle?.id === id) duzenlemeKapat();
  };

  const kabul = () => {
    if (!duzenle) return;
    const t = taslak.trim();
    if (duzenle.tip === "kutu") {
      setKutular((o) => o.map((k) => (k.id === duzenle.id ? { ...k, metin: t } : k)));
    } else {
      setOklar((o) => o.map((x) => (x.id === duzenle.id ? { ...x, soru: t } : x)));
    }
    if (yanPanel?.tip === duzenle.tip && yanPanel.id === duzenle.id) {
      setYanPanelMetin(t);
    }
    duzenlemeKapat();
  };

  const reddet = () => {
    if (duzenle?.tip === "kutu") {
      const k = durumRef.current.kutular.find((x) => x.id === duzenle.id);
      if (k && !k.metin) kutuSil(k.id);
    }
    duzenlemeKapat();
  };

  const kutuHareket = (id, x, y) => {
    setKutular((o) => o.map((k) => (k.id === id ? { ...k, x: gridSnap(x), y: gridSnap(y) } : k)));
  };

  const kutuDokun = (id) => {
    if (degisiklikVar()) return;
    const { baglanti: bk, duzenle: d, secim: s, oklar: O } = durumRef.current;
    if (bk) {
      if (bk !== id) {
        const zatenVar = O.some((o) => o.from === bk && o.to === id);
        if (!zatenVar) {
          yankiTetikle();
          setOklar((o) => [...o, { id: uid(), from: bk, to: id, soru: "" }]);
        }
        setSecim({ tip: "kutu", id });
      }
      setBaglanti(null);
      return;
    }
    if (s?.tip === "kutu" && s.id === id && !d) {
      duzenlemeyeAc("kutu", id);
      return;
    }
    setSecim({ tip: "kutu", id });
  };

  const okDokun = (id) => {
    if (degisiklikVar()) return;
    if (durumRef.current.baglanti) {
      setBaglanti(null);
      return;
    }
    const { duzenle: d, secim: s } = durumRef.current;
    if (s?.tip === "ok" && s.id === id && !d) {
      duzenlemeyeAc("ok", id);
      return;
    }
    setSecim({ tip: "ok", id });
  };

  const tuvalDokun = (p) => {
    if (degisiklikVar()) return;
    const { baglanti: bk, duzenle: d, secim: s } = durumRef.current;
    if (bk || d || s) {
      setBaglanti(null);
      duzenlemeKapat();
      setSecim(null);
      return;
    }
    yankiTetikle();
    const dn = dunyaya(p, vpRef.current);
    const id = uid();
    setKutular((o) => [...o, { id, x: gridSnap(dn.x), y: gridSnap(dn.y), metin: "" }]);
    setSecim({ tip: "kutu", id });
  };

  const basla = (e) => {
    if (durumRef.current.duzenle) return false;
    const { kutular: K, oklar: O } = durumRef.current;
    const V = vpRef.current;
    const p = yerelNokta(e);
    let hedef = { tip: "tuval" };

    for (const ok of [...O].reverse()) {
      const a = K.find((k) => k.id === ok.from);
      const b = K.find((k) => k.id === ok.to);
      if (!a || !b) continue;
      const g = okYolu(kutuEkranRect(a, V), kutuEkranRect(b, V));
      if (Math.abs(p.x - g.orta.x) <= OK_ETIKET_W / 2 + 10 && Math.abs(p.y - g.orta.y) <= 20) {
        hedef = { tip: "ok", id: ok.id };
        break;
      }
    }
    if (hedef.tip === "tuval") {
      for (const k of [...K].reverse()) {
        const r = kutuEkranRect(k, V);
        if (Math.abs(p.x - r.x) <= r.w / 2 && Math.abs(p.y - r.y) <= r.h / 2) {
          hedef = { tip: "kutu", id: k.id, kx: k.x, ky: k.y };
          break;
        }
      }
    }

    jest.current = { hedef, bas: p, vp0: V, moved: false };
    return true;
  };

  const hareketEt = (e, g) => {
    const j = jest.current;
    if (!j) return;
    if (Math.abs(g.dx) + Math.abs(g.dy) > 6) j.moved = true;
    if (!j.moved) return;

    if (j.hedef.tip === "tuval") {
      setSurukleniyor(true);
      setVp({ s: j.vp0.s, x: j.vp0.x + g.dx, y: j.vp0.y + g.dy });
      return;
    }
    if (j.hedef.tip === "kutu") {
      setSurukleniyor(true);
      kutuHareket(j.hedef.id, j.hedef.kx + g.dx / j.vp0.s, j.hedef.ky + g.dy / j.vp0.s);
    }
  };

  const bitir = () => {
    const j = jest.current;
    jest.current = null;
    setSurukleniyor(false);
    if (!j || j.moved) return;
    if (j.hedef.tip === "kutu") kutuDokun(j.hedef.id);
    else if (j.hedef.tip === "ok") okDokun(j.hedef.id);
    else tuvalDokun(j.bas);
  };

  const alan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: basla,
      onMoveShouldSetPanResponder: (e, g) => !durumRef.current.duzenle && (Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5),
      onPanResponderGrant: (e) => basla(e),
      onPanResponderMove: (e, g) => hareketEt(e, g),
      onPanResponderRelease: () => bitir(),
    })
  ).current;

  const ekranHarita = Object.fromEntries(kutular.map((k) => [k.id, kutuEkranRect(k, vp)]));
  const secKutu = !duzenle && secim?.tip === "kutu" ? kutular.find((k) => k.id === secim.id) : null;
  const secOk = !duzenle && secim?.tip === "ok" ? oklar.find((o) => o.id === secim.id) : null;

  return (
    <View style={s.kok}>
      {yanPanel && (
        <YanPanel
          seciliKutu={yanPanel.tip === "kutu" ? secKutu : null}
          seciliOk={yanPanel.tip === "ok" ? secOk : null}
          metin={yanPanelMetin}
          onMetinDegis={setYanPanelMetin}
          onKapat={() => setYanPanel(null)}
          onKaydet={() => {
            if (yanPanel.tip === "kutu") setKutular((o) => o.map((k) => (k.id === yanPanel.id ? { ...k, metin: yanPanelMetin } : k)));
            else setOklar((o) => o.map((x) => (x.id === yanPanel.id ? { ...x, soru: yanPanelMetin } : x)));
            setYanPanel(null);
          }}
          colors={colors}
        />
      )}
      <View ref={kapRef} onLayout={onLayout} {...alan.panHandlers} style={s.tuvalKapsayici}>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width={boyut.w} height={boyut.h}>
            {oklar.map((ok) => {
              const a = ekranHarita[ok.from];
              const b = ekranHarita[ok.to];
              if (!a || !b) return null;
              const g = okYolu(a, b);
              const renk = secim?.id === ok.id ? colors.tuvalVurgu : "#9CA3AF";
              return (
                <Svg key={ok.id}>
                  <Path d={g.yol} stroke={renk} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  <Path d={`M ${g.ucGen[0]} ${g.ucGen[1]} L ${g.ucGen[2]} ${g.ucGen[3]} L ${g.ucGen[4]} ${g.ucGen[5]} Z`} fill={renk} />
                </Svg>
              );
            })}
          </Svg>
        </View>

        {kutular.map((k) => (
          <Kutu
            key={k.id}
            kutu={k}
            r={ekranHarita[k.id]}
            olcek={vp.s}
            secili={secim?.tip === "kutu" && secim.id === k.id}
            baglantiBekliyor={baglanti === k.id}
            duzenleniyor={duzenle?.tip === "kutu" && duzenle.id === k.id}
            taslak={taslak}
            onTaslak={setTaslak}
            colors={colors}
          />
        ))}

        <TuvalPomodoro
          baslangic={aktifBaslangic}
          onAc={calisma?.kisiselBaslat}
          onKapat={calisma?.bitir}
          konum="sag-ust"
        />
      </View>
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    kok: { flex: 1, backgroundColor: colors.zemin },
    tuvalKapsayici: {
      flex: 1,
      minHeight: 0,
      backgroundColor: colors.tuvalZemin,
      borderRadius: theme.radius.kart,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: colors.tuvalKenar,
    },
    kutu: {
      position: "absolute",
      justifyContent: "center",
      backgroundColor: colors.tuvalKutu,
      borderWidth: 1.5,
      borderColor: colors.tuvalKenar,
      shadowColor: "#000",
      shadowOpacity: 0.12,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
      elevation: 2,
    },
    kutuSecili: { borderColor: colors.tuvalVurgu, borderWidth: 2 },
    kutuBaglanti: { backgroundColor: colors.ikincilYumusak },
    kutuMetin: { fontFamily: theme.fonts.normal, lineHeight: 24, color: colors.tuvalMetin, textAlign: "left" },
    kutuGirdi: { fontFamily: theme.fonts.normal, lineHeight: 24, color: colors.tuvalMetin, textAlign: "left", padding: 0, backgroundColor: "transparent", width: "100%" },
    soluk: { color: colors.ikincilSolgun },
    yanPanel: {
      position: "absolute",
      right: 0, top: 0, bottom: 90, width: 320,
      backgroundColor: colors.kart,
      borderLeftWidth: 1, borderLeftColor: colors.sinir,
      zIndex: 50, padding: theme.spacing.md,
    },
    yanPanelUst: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: theme.spacing.md },
    yanPanelBaslik: { fontFamily: theme.fonts.kalin, fontSize: 16, color: colors.ikincil },
    yanPanelKapat: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.ikincilYumusak, alignItems: "center", justifyContent: "center" },
    yanPanelKapatYazi: { fontFamily: theme.fonts.kalin, fontSize: 16, color: colors.ikincil },
    yanPanelGirdi: { flex: 1, fontFamily: theme.fonts.normal, fontSize: 15, color: colors.ikincil, backgroundColor: colors.zeminAlt, borderRadius: theme.radius.buton, padding: theme.spacing.md, textAlignVertical: "top", marginBottom: theme.spacing.md },
    yanPanelKaydet: { backgroundColor: colors.vurgu, borderRadius: theme.radius.buton, paddingVertical: 12, alignItems: "center" },
    yanPanelKaydetYazi: { fontFamily: theme.fonts.kalin, fontSize: 14, color: "#FFFFFF" },
  });
}