import { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, PanResponder, Platform, useColorScheme } from "react-native";
import Svg, { Path } from "react-native-svg";
import { theme, temayiSec } from "@/theme";
import TuvalPomodoro from "./TuvalPomodoro";
import { useCalismaCtx } from "@/features/calisma/CalismaContext";
import CanvasBox from "./CanvasBox";
import { getCanvasStyles } from "./CanvasStyles";

const KAYIT_GECIKME = 700;
const MIN_OLCEK = 0.3;
const MAX_OLCEK = 3;
const WEB = Platform.OS === "web";
const BASLANGIC_VP = { x: 60, y: 60, s: 1 };
const OK_ETIKET_W = 170;
const GRID_BOYUT = 40;
const UNDO_LIMIT = 50;

const uid = () => Math.random().toString(36).slice(2, 10);
const sinirla = (v, min, max) => Math.max(min, Math.min(max, v));
const dunyaya = (p, v) => ({ x: (p.x - v.x) / v.s, y: (p.y - v.y) / v.s });
const gridSnap = (v) => Math.round(v / GRID_BOYUT) * GRID_BOYUT;

export default function Tuval({ ilk, onDegisti }) {
  const [kutular, setKutular] = useState(ilk?.kutular ?? []);
  const [oklar, setOklar] = useState(ilk?.oklar ?? []);
  const [secim, setSecim] = useState(null);
  const [baglanti, setBaglanti] = useState(null);
  const [duzenle, setDuzenle] = useState(null);
  const [taslak, setTaslak] = useState("");
  const [vp, setVpState] = useState(BASLANGIC_VP);
  const [boyut, setBoyut] = useState({ w: 0, h: 0 });
  const [surukleniyor, setSurukleniyor] = useState(false);
  const [yanki, setYanki] = useState([]);
  const [yankiIndex, setYankiIndex] = useState(-1);
  const [yanPanel, setYanPanel] = useState(null);
  const [yanPanelMetin, setYanPanelMetin] = useState("");

  const renkSemasi = useColorScheme();
  const colors = temayiSec(renkSemasi === "dark");
  const s = getCanvasStyles(colors);

  const calisma = useCalismaCtx();
  const aktifBaslangic = calisma?.durum?.oda?.baslangic || calisma?.durum?.kisisel?.baslangic || null;

  const vpRef = useRef(BASLANGIC_VP);
  const boyutRef = useRef({ w: 0, h: 0 });
  const kapRef = useRef(null);
  const kapSayfa = useRef({ x: 0, y: 0 });
  const hazir = useRef(false);
  const timerRef = useRef(null);

  useEffect(() => {
    if (ilk?.kutular || ilk?.oklar) {
      setYanki([{ kutular: ilk?.kutular ?? [], oklar: ilk?.oklar ?? [] }]);
      setYankiIndex(0);
    }
  }, [ilk]);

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

  const kutuHareket = (id, x, y) => {
    setKutular((o) => o.map((k) => (k.id === id ? { ...k, x: gridSnap(x), y: gridSnap(y) } : k)));
  };

  const kutuDokun = (id) => {
    setSecim({ tip: "kutu", id });
  };

  const yakinlastir = (carpan) => {
    const v = vpRef.current;
    const { w, h } = boyutRef.current;
    const d = dunyaya({ x: w / 2, y: h / 2 }, v);
    const s_yeni = v.s * carpan;
    setVp({ s: s_yeni, x: w / 2 - d.x * s_yeni, y: h / 2 - d.y * s_yeni });
  };

  const ekranHarita = Object.fromEntries(
    kutular.map((k) => [
      k.x,
      {
        x: vp.x + k.x * vp.s,
        y: vp.y + k.y * vp.s,
        w: 240 * vp.s,
        h: 84 * vp.s,
      },
    ])
  );

  return (
    <View style={s.kok}>
      <View
        ref={kapRef}
        onLayout={onLayout}
        style={[s.tuvalKapsayici]}
      >
        {kutular.map((k) => (
          <CanvasBox
            key={k.id}
            kutu={k}
            r={{ x: vp.x + k.x * vp.s, y: vp.y + k.y * vp.s, w: 240 * vp.s, h: 84 * vp.s }}
            olcek={vp.s}
            secili={secim?.tip === "kutu" && secim.id === k.id}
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