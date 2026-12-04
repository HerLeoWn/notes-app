import { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, PanResponder, Platform, useColorScheme } from "react-native";
import Svg, { Path } from "react-native-svg";
import { theme, temayiSec } from "@/theme";
import TuvalPomodoro from "./TuvalPomodoro";
import { useCalismaCtx } from "@/features/calisma/CalismaContext";

const KUTU_W = 220;
const KUTU_H = 80;
const GRID = 32;

const uid = () => Math.random().toString(36).slice(2, 10);
const snap = (v) => Math.round(v / GRID) * GRID;

function figmaBezier(a, b) {
  const x1 = a.x + a.w / 2;
  const y1 = a.y + a.h / 2;
  const x2 = b.x + b.w / 2;
  const y2 = b.y + b.h / 2;

  const dx = x2 - x1;
  const dy = y2 - y1;
  const cx1 = x1 + dx * 0.5;
  const cy1 = y1;
  const cx2 = x1 + dx * 0.5;
  const cy2 = y2;

  const yol = `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`;
  const orta = { x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
  return { yol, orta };
}

export default function Tuval({ ilk, onDegisti }) {
  const [kutular, setKutular] = useState(ilk?.kutular ?? [
    { id: "1", x: 100, y: 150, metin: "Figma Tarzı Fikir" },
    { id: "2", x: 420, y: 150, metin: "Esnek Bağlantılar" }
  ]);
  const [oklar, setOklar] = useState(ilk?.oklar ?? [
    { id: "o1", from: "1", to: "2", soru: "Nasıl?" }
  ]);

  const [secili, setSecili] = useState(null);
  const [baglantiModu, setBaglantiModu] = useState(null);
  const [duzenleId, setDuzenleId] = useState(null);
  const [taslak, setTaslak] = useState("");
  const [vp, setVp] = useState({ x: 0, y: 0, s: 1 });

  const renkSemasi = useColorScheme();
  const colors = temayiSec(renkSemasi === "dark");
  const s = getStyles(colors);

  const calisma = useCalismaCtx();
  const aktifBaslangic = calisma?.durum?.oda?.baslangic || calisma?.durum?.kisisel?.baslangic || null;

  const kapRef = useRef(null);
  const kapSayfa = useRef({ x: 0, y: 0 });
  const aktifSurukle = useRef(null);

  useEffect(() => {
    onDegisti?.({ kutular, oklar });
  }, [kutular, oklar]);

  const tusBasla = (e, tip, id, extra = {}) => {
    const pageX = e.nativeEvent.pageX;
    const pageY = e.nativeEvent.pageY;
    aktifSurukle.current = { tip, id, startX: pageX, startY: pageY, ...extra };
  };

  const tusHareket = (e) => {
    if (!aktifSurukle.current) return;
    const { tip, id, startX, startY, origX, origY } = aktifSurukle.current;
    const dx = (e.nativeEvent.pageX - startX) / vp.s;
    const dy = (e.nativeEvent.pageY - startY) / vp.s;

    if (tip === "kutu") {
      setKutular(kList => kList.map(k => k.id === id ? { ...k, x: snap(origX + dx), y: snap(origY + dy) } : k));
    } else if (tip === "tuval") {
      setVp(v => ({ ...v, x: v.x + (e.nativeEvent.pageX - startX), y: v.y + (e.nativeEvent.pageY - startY) }));
      aktifSurukle.current.startX = e.nativeEvent.pageX;
      aktifSurukle.current.startY = e.nativeEvent.pageY;
    }
  };

  const tusBitir = (e, tip, id) => {
    const s = aktifSurukle.current;
    if (s && !s.moved && tip === "tuval") {
      // Boşluğa tıklandı -> Yeni kutu ekle
      const x = snap((e.nativeEvent.pageX - kapSayfa.current.x - vp.x) / vp.s - KUTU_W / 2);
      const y = snap((e.nativeEvent.pageY - kapSayfa.current.y - vp.y) / vp.s - KUTU_H / 2);
      const yeniId = uid();
      setKutular(k => [...k, { id: yeniId, x, y, metin: "Yeni Fikir" }]);
      setSecili(yeniId);
    }
    aktifSurukle.current = null;
  };

  const kutuTikla = (id) => {
    if (baglantiModu) {
      if (baglantiModu !== id) {
        // İki kutu arasına ok (bağlantı) ekle
        if (!oklar.some(o => (o.from === baglantiModu && o.to === id) || (o.from === id && o.to === baglantiModu))) {
          setOklar(o => [...o, { id: uid(), from: baglantiModu, to: id, soru: "Bağlantı" }]);
        }
      }
      setBaglantiModu(null);
    } else {
      setSecili(id);
    }
  };

  return (
    <View style={s.kok}>
      {/* Üst Toolbar / Aksiyonlar */}
      <View style={s.toolbar}>
        <Text style={s.baslik}>Figma Tarzı Zihin Tuvali</Text>
        <View style={s.toolbarButonlar}>
          <Pressable style={s.buton} onPress={() => {
            const yeniId = uid();
            setKutular(k => [...k, { id: yeniId, x: -vp.x / vp.s + 100, y: -vp.y / vp.s + 100, metin: "Yeni Kutu" }]);
          }}>
            <Text style={s.butonYazi}>+ Kutu Ekle</Text>
          </Pressable>
          {secili && (
            <Pressable style={[s.buton, s.butonVurgu]} onPress={() => setBaglantiModu(secili)}>
              <Text style={[s.butonYazi, s.butonVurguYazi]}>
                {baglantiModu ? "Bağlanacak kutuyu seç..." : "Çizgi / Ok Bağla"}
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Ana Tuval Alanı */}
      <View
        ref={kapRef}
        onLayout={() => kapRef.current?.measure((_, __, ___, ____, px, py) => { kapSayfa.current = { x: px, y: py }; })}
        onStartShouldSetResponder={() => true}
        onResponderGrant={(e) => tusBasla(e, "tuval", null)}
        onResponderMove={tusHareket}
        onResponderRelease={(e) => tusBitir(e, "tuval", null)}
        style={s.tuvalKapsayici}
      >
        {/* SVG Bezier Eğrileri */}
        <Svg style={StyleSheet.absoluteFill}>
          {oklar.map(ok => {
            const f = kutular.find(k => k.id === ok.from);
            const t = kutular.find(k => k.id === ok.to);
            if (!f || !t) return null;
            const { yol, orta } = figmaBezier(
              { x: vp.x + f.x * vp.s, y: vp.y + f.y * vp.s, w: KUTU_W * vp.s, h: KUTU_H * vp.s },
              { x: vp.x + t.x * vp.s, y: vp.y + t.y * vp.s, w: KUTU_W * vp.s, h: KUTU_H * vp.s }
            );
            return (
              <Svg.G key={ok.id}>
                <Path d={yol} stroke={colors.tuvalVurgu} strokeWidth={3} fill="none" strokeLinecap="round" />
                {/* Ok Etiketi / Sorusu */}
                <Svg.ForeignObject x={orta.x - 60} y={orta.y - 15} width={120} height={30}>
                  <TextInput
                    value={ok.soru}
                    onChangeText={txt => setOklar(oList => oList.map(o => o.id === ok.id ? { ...o, soru: txt } : o))}
                    style={s.okGirdi}
                    placeholder="İlişki..."
                    placeholderTextColor={colors.ikincilSolgun}
                  />
                </Svg.ForeignObject>
              </Svg.G>
            );
          })}
        </Svg>

        {/* Kutular */}
        {kutular.map(k => {
          const x = vp.x + k.x * vp.s;
          const y = vp.y + k.y * vp.s;
          const isSecili = secili === k.id;
          const isBaglanti = baglantiModu === k.id;

          return (
            <View
              key={k.id}
              onStartShouldSetResponder={() => true}
              onResponderGrant={(e) => {
                e.stopPropagation();
                tusBasla(e, "kutu", k.id, { origX: k.x, origY: k.y });
              }}
              onResponderMove={(e) => {
                e.stopPropagation();
                tusHareket(e);
              }}
              onResponderRelease={(e) => {
                e.stopPropagation();
                kutuTikla(k.id);
              }}
              style={[
                s.kutu,
                {
                  left: x,
                  top: y,
                  width: KUTU_W * vp.s,
                  minHeight: KUTU_H * vp.s,
                },
                isSecili && s.kutuSecili,
                isBaglanti && s.kutuBaglanti,
              ]}
            >
              {duzenleId === k.id ? (
                <TextInput
                  value={taslak}
                  onChangeText={setTaslak}
                  onBlur={() => {
                    setKutular(kList => kList.map(item => item.id === k.id ? { ...item, metin: taslak } : item));
                    setDuzenleId(null);
                  }}
                  autoFocus
                  multiline
                  style={s.kutuGirdi}
                />
              ) : (
                <Pressable onPress={() => { setDuzenleId(k.id); setTaslak(k.metin); }}>
                  <Text style={s.kutuMetin}>{k.metin || "Başlıksız Kutu"}</Text>
                </Pressable>
              )}
            </View>
          );
        })}

        <TuvalPomodoro baslangic={aktifBaslangic} />
      </View>
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    kok: { flex: 1, backgroundColor: colors.zemin },
    toolbar: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: colors.kart,
      borderBottomWidth: 1,
      borderColor: colors.sinir,
    },
    baslik: { fontFamily: theme.fonts.kalin, fontSize: 18, color: colors.ikincil },
    toolbarButonlar: { flexDirection: "row", gap: 8 },
    buton: {
      backgroundColor: colors.zeminAlt,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: theme.radius.buton,
      borderWidth: 1,
      borderColor: colors.sinir,
    },
    butonYazi: { fontFamily: theme.fonts.yari, fontSize: 13, color: colors.ikincil },
    butonVurgu: { backgroundColor: colors.vurgu, borderColor: colors.vurgu },
    butonVurguYazi: { color: "#FFFFFF" },
    tuvalKapsayici: {
      flex: 1,
      backgroundColor: colors.tuvalZemin,
      overflow: "hidden",
      position: "relative",
    },
    kutu: {
      position: "absolute",
      backgroundColor: colors.tuvalKutu,
      borderRadius: 16,
      borderWidth: 1.5,
      borderColor: colors.tuvalKenar,
      padding: 12,
      justifyContent: "center",
      shadowColor: "#000",
      shadowOpacity: 0.15,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
      elevation: 4,
    },
    kutuSecili: { borderColor: colors.tuvalVurgu, borderWidth: 2.5 },
    kutuBaglanti: { borderColor: colors.vurguAmber, backgroundColor: colors.vurguAmberYumusak },
    kutuMetin: { fontFamily: theme.fonts.normal, fontSize: 15, color: colors.tuvalMetin, textAlign: "center" },
    kutuGirdi: { fontFamily: theme.fonts.normal, fontSize: 15, color: colors.tuvalMetin, textAlign: "center", padding: 0 },
    okGirdi: {
      backgroundColor: colors.tuvalKutu,
      borderRadius: 6,
      borderWidth: 1,
      borderColor: colors.tuvalKenar,
      fontSize: 11,
      fontFamily: theme.fonts.yari,
      color: colors.tuvalMetin,
      textAlign: "center",
      paddingHorizontal: 4,
      paddingVertical: 2,
    }
  });
}