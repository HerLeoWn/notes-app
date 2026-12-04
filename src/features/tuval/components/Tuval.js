import { useEffect, useRef, useState, useCallback } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, PanResponder, Platform, useColorScheme } from "react-native";
import Svg, { Path } from "react-native-svg";
import { theme, temayiSec } from "@/theme";
import TuvalPomodoro from "./TuvalPomodoro";
import { useCalismaCtx } from "@/features/calisma/CalismaContext";
import { getCanvasStyles } from "./CanvasStyles";
import CanvasBox from "./CanvasBox";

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
  const cx1 = a.x; const cy1 = a.y;
  const cx2 = b.x; const cy2 = b.y;
  const dx = cx2 - cx1; const dy = cy2 - cy1;
  const adx = Math.abs(dx); const ady = Math.abs(dy);

  let x1, y1, x2, y2;
  let kontrol1 = { x: 0, y: 0 }; let kontrol2 = { x: 0, y: 0 };
  const yay = Math.min(adx, ady) * 0.3;

  if (adx >= ady) {
    const yon = dx >= 0 ? 1 : -1;
    x1 = cx1 + (yon * a.w) / 2; y1 = cy1;
    x2 = cx2 - (yon * b.w) / 2; y2 = cy2;
    kontrol1 = { x: x1 + yon * yay, y: y1 };
    kontrol2 = { x: x2 - yon * yay, y: y2 };
  } else {
    const yon = dy >= 0 ? 1 : -1;
    x1 = cx1; y1 = cy1 + (yon * a.h) / 2;
    x2 = cx2; y2 = cy2 - (yon * b.h) / 2;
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

export default function Tuval({ ilk, onDegisti }) {
  const [kutular, setKutular] = useState(ilk?.kutular ?? []);
  const [oklar, setOklar] = useState(ilk?.oklar ?? []);
  const [secim, setSecim] = useState(null);
  const [baglanti, setBaglanti] = useState(null);
  const [duzenle, setDuzenle] = useState(null);
  const [taslak, setTaslak] = useState("");
  const [vp, setVpState] = useState(BASLANGIC_VP);
  const [boyut, setBoyut] = useState({ w: 0, h: 0 });
  const [yanki, setYanki] = useState([]);
  const [yankiIndex, setYankiIndex] = useState(-1);
  const [surukleniyor, setSurukleniyor] = useState(false);

  const renkSemasi = useColorScheme();
  const colors = temayiSec(renkSemasi === "dark");
  const s = getCanvasStyles(colors);

  const calisma = useCalismaCtx();
  const aktifBaslangic = calisma?.durum?.oda?.baslangic || calisma?.durum?.kisisel?.baslangic || null;

  const vpRef = useRef(BASLANGIC_VP);
  const kapRef = useRef(null);
  const kapSayfa = useRef({ x: 0, y: 0 });
  const jest = useRef(null);
  const durumRef = useRef({});
  durumRef.current = { kutular, oklar, secim, baglanti, duzenle, taslak };

  const yankiTetikle = () => {
    const { kutular: k, oklar: o } = durumRef.current;
    yankiKaydet(yanki, setYanki, setYankiIndex, k, o, yankiIndex);
  };

  const duzenlemeKapat = () => { setDuzenle(null); setTaslak(""); };
  const kutuHareket = (id, x, y) => setKutular((o) => o.map((k) => (k.id === id ? { ...k, x: gridSnap(x), y: gridSnap(y) } : k)));

  const tuvalDokun = (p) => {
    if (durumRef.current.duzenle) return;
    const dn = dunyaya(p, vpRef.current);
    const id = uid();
    setKutular((o) => [...o, { id, x: gridSnap(dn.x), y: gridSnap(dn.y), metin: "" }]);
    setSecim({ tip: "kutu", id });
  };

  const basla = (e) => {
    const { kutular: K, oklar: O } = durumRef.current;
    const V = vpRef.current;
    const p = { x: e.nativeEvent.pageX - kapSayfa.current.x, y: e.nativeEvent.pageY - kapSayfa.current.y };
    let hedef = { tip: "tuval" };
    for (const k of [...K].reverse()) {
        const r = kutuEkranRect(k, V);
        if (Math.abs(p.x - r.x) <= r.w/2 && Math.abs(p.y - r.y) <= r.h/2) {
            hedef = { tip: "kutu", id: k.id, kx: k.x, ky: k.y }; break;
        }
    }
    jest.current = { hedef, bas: p, vp0: V, moved: false };
    return true;
  };

  const hareketEt = (e, g) => {
    const j = jest.current;
    if (!j) return;
    if (Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5) j.moved = true;
    if (j.hedef.tip === "tuval") setVpState({ ...j.vp0, x: j.vp0.x + g.dx, y: j.vp0.y + g.dy });
    else if (j.hedef.tip === "kutu") kutuHareket(j.hedef.id, j.hedef.kx + g.dx / j.vp0.s, j.hedef.ky + g.dy / j.vp0.s);
  };

  const bitir = () => {
    const j = jest.current;
    if (j && !j.moved) {
        if (j.hedef.tip === "kutu") setSecim({ tip: "kutu", id: j.hedef.id });
        else tuvalDokun(j.bas);
    }
    jest.current = null;
  };

  const alan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: basla,
    onPanResponderMove: hareketEt,
    onPanResponderRelease: bitir,
  })).current;

  return (
    <View style={s.kok}>
      <View ref={kapRef} onLayout={(e) => { kapRef.current?.measure((_x, _y, _w, _h, px, py) => { kapSayfa.current = { x: px, y: py }; }); }} {...alan.panHandlers} style={s.tuvalKapsayici}>
        <View style={StyleSheet.absoluteFill}>
          <Svg>{oklar.map(ok => { /* Ok çizimi */ })}</Svg>
        </View>
        {kutular.map(k => (
          <CanvasBox
             key={k.id} kutu={k} r={kutuEkranRect(k, vp)} olcek={vp.s}
             secili={secim?.id === k.id} duzenleniyor={duzenle?.id === k.id}
             taslak={taslak} onTaslak={setTaslak} colors={colors}
          />
        ))}
        <TuvalPomodoro baslangic={aktifBaslangic} />
      </View>
    </View>
  );
}