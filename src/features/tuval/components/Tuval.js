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

<<<<<<< HEAD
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
=======
  gesturRef.current = { basla, hareketEt, bitir };

  const alan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: basla, // Fonksiyon olarak ver, içinde duzenle kontrolü var
      onMoveShouldSetPanResponder: (e, g) => !durumRef.current.duzenle && (Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => gesturRef.current.basla(e),
      onPanResponderMove: (e, g) => gesturRef.current.hareketEt(e, g),
      onPanResponderRelease: () => gesturRef.current.bitir(),
      onPanResponderTerminate: () => {
        jest.current = null;
        setSurukleniyor(false);
      },
    })
  ).current;

  const yakinlastir = (carpan) => {
    const v = vpRef.current;
    const { w, h } = boyutRef.current;
    const d = dunyaya({ x: w / 2, y: h / 2 }, v);
    const s = v.s * carpan;
    setVp({ s, x: w / 2 - d.x * s, y: h / 2 - d.y * s });
  };

  const ekranHarita = Object.fromEntries(kutular.map((k) => [k.id, kutuEkranRect(k, vp)]));
  const secKutu = !duzenle && secim?.tip === "kutu" ? kutular.find((k) => k.id === secim.id) : null;
  const secOk = !duzenle && secim?.tip === "ok" ? oklar.find((o) => o.id === secim.id) : null;

  const yanPanelKapat = () => setYanPanel(null);
  const yanPanelKaydet = () => {
    if (!yanPanel) return;
    if (yanPanel.tip === "kutu") {
      setKutular((o) => o.map((k) => (k.id === yanPanel.id ? { ...k, metin: yanPanelMetin } : k)));
    } else {
      setOklar((o) => o.map((x) => (x.id === yanPanel.id ? { ...x, soru: yanPanelMetin } : x)));
    }
    setYanPanel(null);
  };

  const imlec = WEB
    ? surukleniyor
      ? "grabbing"
      : tus.bosluk
      ? "grab"
      : tus.alt
      ? "zoom-in"
      : undefined
    : undefined;

  let kabulKonum = null;
  if (duzenle && degisiklikVar()) {
    if (duzenle.tip === "kutu") {
      const r = ekranHarita[duzenle.id];
      if (r) kabulKonum = { x: r.x, y: r.y + r.h / 2 + 10 };
    } else {
      const ok = oklar.find((o) => o.id === duzenle.id);
      const a = ok && ekranHarita[ok.from];
      const b = ok && ekranHarita[ok.to];
      if (a && b) kabulKonum = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + 22 };
    }
  }

  let altBarIcerik;
  if (duzenle) {
    altBarIcerik = <Text style={styles.ipucu}>Yazdığını kabul et ya da reddet</Text>;
  } else if (baglanti) {
    altBarIcerik = <Text style={styles.ipucu}>Bağlamak istediğin kutuya dokun</Text>;
  } else if (secKutu) {
    altBarIcerik = (
      <View style={styles.barSatir}>
        <Pressable onPress={() => setBaglanti(secKutu.id)} style={styles.barButon}>
          <Text style={styles.barButonYazi}>Ok bağla</Text>
        </Pressable>
        <Pressable onPress={() => duzenlemeyeAc("kutu", secKutu.id)} style={styles.barButon}>
          <Text style={styles.barButonYazi}>Düzenle</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setYanPanel({ tip: "kutu", id: secKutu.id });
            setYanPanelMetin(secKutu.metin || "");
          }}
          style={styles.barButon}
        >
          <Text style={styles.barButonYazi}>Detay</Text>
        </Pressable>
        <Pressable onPress={() => kutuSil(secKutu.id)} hitSlop={8} style={styles.barSilAlan}>
          <Text style={styles.barSil}>Sil</Text>
        </Pressable>
      </View>
    );
  } else if (secOk) {
    altBarIcerik = (
      <View style={styles.barSatir}>
        <Pressable onPress={() => duzenlemeyeAc("ok", secOk.id)} style={styles.barButon}>
          <Text style={styles.barButonYazi}>Düzenle</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setYanPanel({ tip: "ok", id: secOk.id });
            setYanPanelMetin(secOk.soru || "");
          }}
          style={styles.barButon}
        >
          <Text style={styles.barButonYazi}>Detay</Text>
        </Pressable>
        <Pressable onPress={() => okSil(secOk.id)} hitSlop={8} style={styles.barSilAlan}>
          <Text style={styles.barSil}>Oku sil</Text>
        </Pressable>
      </View>
    );
  } else {
    altBarIcerik = <Text style={styles.ipucu}>{IPUCU}</Text>;
  }

  return (
    <View style={styles.kok}>
      {/* Yan Panel (Sağ tarafta açılır) */}
      {yanPanel && (
        <YanPanel
          seciliKutu={yanPanel.tip === "kutu" ? secKutu : null}
          seciliOk={yanPanel.tip === "ok" ? secOk : null}
          metin={yanPanelMetin}
          onMetinDegis={setYanPanelMetin}
          onKapat={yanPanelKapat}
          onKaydet={yanPanelKaydet}
        />
      )}
      <View
        ref={kapRef}
        onLayout={onLayout}
        {...alan.panHandlers}
        style={[styles.tuvalKapsayici, WEB && { cursor: imlec }]}
      >
        {/* OKLAR - FIGMA TARZI BEZIER */}
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width={boyut.w} height={boyut.h}>
            {oklar.map((ok) => {
              const a = ekranHarita[ok.from];
              const b = ekranHarita[ok.to];
              if (!a || !b) return null;
              const g = okYolu(a, b);
              const renk = secim?.id === ok.id ? theme.colors.vurgu : "#9CA3AF";
              return (
                <Svg key={ok.id}>
                  <Path
                    d={g.yol}
                    stroke={renk}
                    strokeWidth={2}
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <Path
                    d={`M ${g.ucGen[0]} ${g.ucGen[1]} L ${g.ucGen[2]} ${g.ucGen[3]} L ${g.ucGen[4]} ${g.ucGen[5]} Z`}
                    fill={renk}
                  />
                </Svg>
              );
            })}
          </Svg>
        </View>

        {/* OK ETİKETLERİ (SORULAR) */}
        {oklar.map((ok) => {
          const a = ekranHarita[ok.from];
          const b = ekranHarita[ok.to];
          if (!a || !b) return null;
          const g = okYolu(a, b);
          const duzenleniyor = duzenle?.tip === "ok" && duzenle.id === ok.id;
          return (
            <View
              key={ok.id}
              pointerEvents={duzenleniyor ? "auto" : "none"}
              style={[styles.okEtiket, { left: g.orta.x - OK_ETIKET_W / 2, top: g.orta.y - 16 }]}
            >
              {duzenleniyor ? (
                <TextInput
                  value={taslak}
                  onChangeText={setTaslak}
                  autoFocus
                  placeholder="Soru yaz…"
                  placeholderTextColor={theme.colors.metinSolgun}
                  selectionColor={theme.colors.vurgu}
                  underlineColorAndroid="transparent"
                  style={[styles.okGirdi, GIRDI_TEMIZ]}
                />
              ) : (
                <Text
                  numberOfLines={2}
                  style={[
                    styles.okEtiketYazi,
                    !ok.soru && styles.soluk,
                    secim?.id === ok.id && styles.okEtiketSecili,
                  ]}
                >
                  {ok.soru || "soru ekle"}
                </Text>
              )}
            </View>
          );
        })}

        {/* KUTULAR */}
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
          />
        ))}

        {/* KABUL / RED BUTONLARI */}
        {kabulKonum && (
          <View
            pointerEvents="box-none"
            style={[styles.kabulKapsayici, { left: kabulKonum.x - 115, top: kabulKonum.y }]}
          >
            <Pressable onPress={kabul} style={styles.kabulButon}>
              <Text style={styles.kabulYazi}>Kabul et</Text>
            </Pressable>
            <Pressable onPress={reddet} style={styles.reddetButon}>
              <Text style={styles.reddetYazi}>Reddet</Text>
            </Pressable>
          </View>
        )}

        {/* ZOOM KONTROLLERİ */}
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
>>>>>>> parent of f8510ed (Geri dönülüceğini düşündüğüm işlem v10)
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