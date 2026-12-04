import { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, PanResponder, Platform, useColorScheme } from "react-native";
import Svg, { Line, Polygon } from "react-native-svg";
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

const GIRDI_TEMIZ = WEB ? { outlineStyle: "none", borderWidth: 0 } : { borderWidth: 0 };

const IPUCU = WEB
  ? "Boş alana tıkla: yeni kutu · Alt + tekerlek: yakınlaştır"
  : "Boş alana dokun: yeni kutu · İki parmak: yakınlaştır";

const uid = () => Math.random().toString(36).slice(2, 10);
const sinirla = (v, min, max) => Math.max(min, Math.min(max, v));
const dunyaya = (p, v) => ({ x: (p.x - v.x) / v.s, y: (p.y - v.y) / v.s });

// Metin uzadıkça kutu da uzar. Hem çizim hem dokunma bu değeri kullanır.
const kutuYuk = (k) =>
  Math.max(KUTU_H, 36 + Math.ceil((k.metin?.length || 0) / KARAKTER_SATIR) * SATIR_YUK);

// Kutunun ekrandaki merkezi ve boyutu
const kutuEkranRect = (k, V) => ({
  x: V.x + k.x * V.s,
  y: V.y + k.y * V.s,
  w: KUTU_W * V.s,
  h: kutuYuk(k) * V.s,
});

// İki kutu arasındaki ok, kutuların birbirine bakan kenarından çıkar.
// Yatay mesafe baskınsa sağ/sol kenar, dikey baskınsa üst/alt kenar kullanılır.
function okNoktalari(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let x1, y1, x2, y2;
  if (Math.abs(dx) >= Math.abs(dy)) {
    const yon = dx >= 0 ? 1 : -1;
    x1 = a.x + (yon * a.w) / 2;
    y1 = a.y;
    x2 = b.x - (yon * b.w) / 2;
    y2 = b.y;
  } else {
    const yon = dy >= 0 ? 1 : -1;
    x1 = a.x;
    y1 = a.y + (yon * a.h) / 2;
    x2 = b.x;
    y2 = b.y - (yon * b.h) / 2;
  }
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

function Kutu({ kutu, r, olcek, secili, baglantiBekliyor, duzenleniyor, taslak, onTaslak, colors }) {
  const yazi = sinirla(16 * olcek, 11, 22);
  return (
    <View
      pointerEvents={duzenleniyor ? "auto" : "none"}
      style={[
        styles.kutu,
        {
          left: r.x - r.w / 2,
          top: r.y - r.h / 2,
          width: r.w,
          minHeight: r.h,
          paddingHorizontal: 14 * olcek,
          paddingVertical: 10 * olcek,
          borderRadius: 18 * olcek,
        },
        secili && styles.kutuSecili,
        baglantiBekliyor && styles.kutuBaglanti,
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
          style={[styles.kutuGirdi, GIRDI_TEMIZ, { fontSize: yazi, color: colors.tuvalMetin }]}
        />
      ) : (
        <Text
          selectable={false}
          style={[styles.kutuMetin, { fontSize: yazi }, !kutu.metin && styles.soluk]}
        >
          {kutu.metin || "Yazmak için dokun"}
        </Text>
      )}
    </View>
  );
}

export default function Tuval({ ilk, onDegisti }) {
  const renkSemasi = useColorScheme();
  const colors = temayiSec(renkSemasi === "dark");

  const [kutular, setKutular] = useState(ilk?.kutular ?? []);
  const [oklar, setOklar] = useState(ilk?.oklar ?? []);
  const [secim, setSecim] = useState(null);
  const [baglanti, setBaglanti] = useState(null);
  const [duzenle, setDuzenle] = useState(null);
  const [taslak, setTaslak] = useState("");
  const [vp, setVpState] = useState(BASLANGIC_VP);
  const [boyut, setBoyut] = useState({ w: 0, h: 0 });
  const [tus, setTus] = useState({ bosluk: false, alt: false });
  const [surukleniyor, setSurukleniyor] = useState(false);

  const calisma = useCalismaCtx();
  const aktifBaslangic = calisma?.durum?.oda?.baslangic || calisma?.durum?.kisisel?.baslangic || null;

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
  const gesturRef = useRef({});

  useEffect(() => {
    if (!hazir.current) {
      hazir.current = true;
      return;
    }
    onDegisti?.({ kutular, oklar });
  }, [kutular, oklar]); // eslint-disable-line react-hooks/exhaustive-deps

  // Yalnızca yakınlaştırma sınırlanır. Konum için sınır yok, alan sonsuz.
  const setVp = (v) => {
    const c = { s: sinirla(v.s, MIN_OLCEK, MAX_OLCEK), x: v.x, y: v.y };
    vpRef.current = c;
    setVpState(c);
  };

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

  useEffect(() => {
    if (!WEB) return;
    const tekerlek = (e) => {
      if (!e.altKey) return;
      const r = kapRef.current?.getBoundingClientRect?.();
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
    setKutular((o) => o.filter((k) => k.id !== id));
    setOklar((o) => o.filter((x) => x.from !== id && x.to !== id));
    setSecim(null);
    if (durumRef.current.duzenle?.id === id) duzenlemeKapat();
  };

  const okSil = (id) => {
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
    duzenlemeKapat();
  };

  const reddet = () => {
    if (duzenle?.tip === "kutu") {
      const k = durumRef.current.kutular.find((x) => x.id === duzenle.id);
      if (k && !k.metin) kutuSil(k.id);
    }
    duzenlemeKapat();
  };

  const kutuHareket = (id, x, y) =>
    setKutular((o) => o.map((k) => (k.id === id ? { ...k, x, y } : k)));

  const kutuDokun = (id) => {
    if (degisiklikVar()) return;
    const { baglanti: bk, duzenle: d, oklar: O } = durumRef.current;
    if (bk) {
      if (bk !== id) {
        const zatenVar = O.some((o) => o.from === bk && o.to === id);
        if (!zatenVar) setOklar((o) => [...o, { id: uid(), from: bk, to: id, soru: "" }]);
        setSecim({ tip: "kutu", id });
      }
      setBaglanti(null);
      return;
    }
    if (d?.tip === "kutu" && d.id === id) return;
    duzenlemeyeAc("kutu", id);
  };

  const okDokun = (id) => {
    if (degisiklikVar()) return;
    if (durumRef.current.baglanti) {
      setBaglanti(null);
      return;
    }
    if (durumRef.current.duzenle?.id === id) return;
    duzenlemeyeAc("ok", id);
  };

  const tuvalDokun = (p) => {
    if (degisiklikVar()) return;
    const { baglanti: bk, duzenle: d, secim: s } = durumRef.current;
    if (bk) {
      setBaglanti(null);
      return;
    }
    if (d) {
      duzenlemeKapat();
      return;
    }
    if (s) {
      setSecim(null);
      return;
    }
    const dn = dunyaya(p, vpRef.current);
    const id = uid();
    setKutular((o) => [...o, { id, x: Math.round(dn.x), y: Math.round(dn.y), metin: "" }]);
    duzenlemeyeAc("kutu", id);
  };

  // Tüm jestler tek yerden. Önce neye dokunulduğu bulunur, sonra hareket yönetilir.
  const basla = (e) => {
    const { kutular: K, oklar: O } = durumRef.current;
    const V = vpRef.current;
    const p = yerelNokta(e);
    const modKaydir = WEB && bosluk.current;
    const modYakinlas = WEB && alt.current && !bosluk.current;
    let hedef = { tip: "tuval" };

    if (!modKaydir && !modYakinlas) {
      for (const ok of [...O].reverse()) {
        const a = K.find((k) => k.id === ok.from);
        const b = K.find((k) => k.id === ok.to);
        if (!a || !b) continue;
        const g = okNoktalari(kutuEkranRect(a, V), kutuEkranRect(b, V));
        const orta = { x: (g.x1 + g.x2) / 2, y: (g.y1 + g.y2) / 2 };
        if (Math.abs(p.x - orta.x) <= OK_ETIKET_W / 2 + 10 && Math.abs(p.y - orta.y) <= 20) {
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
    }

    jest.current = { hedef, bas: p, vp0: V, moved: false, pinch: null, modKaydir, modYakinlas };
  };

  const hareketEt = (e, g) => {
    const j = jest.current;
    if (!j) return;

    const dokunmalar = e.nativeEvent.touches;
    if (dokunmalar && dokunmalar.length >= 2) {
      const [a, b] = dokunmalar;
      const mesafe = Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
      const merkez = {
        x: (a.pageX + b.pageX) / 2 - kapSayfa.current.x,
        y: (a.pageY + b.pageY) / 2 - kapSayfa.current.y,
      };
      j.moved = true;
      if (!j.pinch) {
        j.pinch = { mesafe, vp: vpRef.current, dunya: dunyaya(merkez, vpRef.current) };
        return;
      }
      const s = j.pinch.vp.s * (mesafe / j.pinch.mesafe);
      setVp({ s, x: merkez.x - j.pinch.dunya.x * s, y: merkez.y - j.pinch.dunya.y * s });
      return;
    }

    if (Math.abs(g.dx) + Math.abs(g.dy) > 6) j.moved = true;
    if (!j.moved || j.pinch) return;

    if (j.modYakinlas) {
      const d = dunyaya(j.bas, j.vp0);
      const s = j.vp0.s * Math.exp(-g.dy * 0.004);
      setVp({ s, x: j.bas.x - d.x * s, y: j.bas.y - d.y * s });
      return;
    }

    if (j.modKaydir || j.hedef.tip === "tuval") {
      setSurukleniyor(true);
      setVp({ s: j.vp0.s, x: j.vp0.x + g.dx, y: j.vp0.y + g.dy });
      return;
    }

    if (j.hedef.tip === "kutu" && durumRef.current.duzenle?.id !== j.hedef.id) {
      setSurukleniyor(true);
      const s = j.vp0.s;
      kutuHareket(j.hedef.id, j.hedef.kx + g.dx / s, j.hedef.ky + g.dy / s);
    }
  };

  const bitir = () => {
    const j = jest.current;
    jest.current = null;
    setSurukleniyor(false);
    if (!j || j.moved || j.pinch) return;
    const h = j.hedef;
    if (h.tip === "kutu") kutuDokun(h.id);
    else if (h.tip === "ok") okDokun(h.id);
    else tuvalDokun(j.bas);
  };

  gesturRef.current = { basla, hareketEt, bitir };

  const alan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: (e, g) => !durumRef.current.duzenle,
      onMoveShouldSetPanResponder: (e, g) => !durumRef.current.duzenle && (Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => !durumRef.current.duzenle && gesturRef.current.basla(e),
      onPanResponderMove: (e, g) => !durumRef.current.duzenle && gesturRef.current.hareketEt(e, g),
      onPanResponderRelease: () => !durumRef.current.duzenle && gesturRef.current.bitir(),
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
    altBarIcerik = <Text style={styles.ipucu}>{IPUCU}</Text>;
  } else if (baglanti) {
    altBarIcerik = <Text style={styles.ipucu}>Bağlamak istediğin kutuya dokun</Text>;
  } else if (secKutu) {
    altBarIcerik = (
      <View style={styles.barSatir}>
        <Pressable onPress={() => setBaglanti(secKutu.id)} style={styles.barButon}>
          <Text style={styles.barButonYazi}>Ok bağla</Text>
        </Pressable>
        <Pressable onPress={() => kutuSil(secKutu.id)} hitSlop={8} style={styles.barSilAlan}>
          <Text style={styles.barSil}>Sil</Text>
        </Pressable>
      </View>
    );
  } else if (secOk) {
    altBarIcerik = (
      <View style={styles.barSatir}>
        <Pressable onPress={() => okSil(secOk.id)} hitSlop={8} style={styles.barSilAlan}>
          <Text style={styles.barSil}>Oku sil</Text>
        </Pressable>
      </View>
    );
  } else {
    altBarIcerik = <Text style={styles.ipucu}>{IPUCU}</Text>;
  }

  return (
    <View style={[styles.kok, { backgroundColor: colors.zemin }]}>
      <View
        ref={kapRef}
        onLayout={onLayout}
        {...alan.panHandlers}
        style={[styles.tuvalKapsayici, { backgroundColor: colors.tuvalZemin, borderColor: colors.tuvalIzgara }, WEB && { cursor: imlec }]}
      >
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width={boyut.w} height={boyut.h}>
            {oklar.map((ok) => {
              const a = ekranHarita[ok.from];
              const b = ekranHarita[ok.to];
              if (!a || !b) return null;
              const g = okNoktalari(a, b);
              const renk = secim?.id === ok.id ? colors.tuvalVurgu : colors.tuvalKenar;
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
          const g = okNoktalari(a, b);
          const orta = { x: (g.x1 + g.x2) / 2, y: (g.y1 + g.y2) / 2 };
          const duzenleniyor = duzenle?.tip === "ok" && duzenle.id === ok.id;
          return (
            <View
              key={ok.id}
              pointerEvents={duzenleniyor ? "auto" : "none"}
              style={[styles.okEtiket, { left: orta.x - OK_ETIKET_W / 2, top: orta.y - 16 }]}
            >
              {duzenleniyor ? (
                <TextInput
                  value={taslak}
                  onChangeText={setTaslak}
                  autoFocus
                  placeholder="Soru yaz…"
                  placeholderTextColor={colors.ikincilSolgun}
                  selectionColor={colors.tuvalVurgu}
                  underlineColorAndroid="transparent"
                  style={[styles.okGirdi, GIRDI_TEMIZ, { backgroundColor: colors.tuvalKutu, borderColor: colors.tuvalKenar, color: colors.tuvalMetin }]}
                />
              ) : (
                <Text
                  numberOfLines={2}
                  style={[
                    styles.okEtiketYazi,
                    !ok.soru && styles.soluk,
                    secim?.id === ok.id && styles.okEtiketSecili,
                    { color: colors.tuvalMetin, backgroundColor: colors.tuvalZemin }
                  ]}
                >
                  {ok.soru || "soru ekle"}
                </Text>
              )}
            </View>
          );
        })}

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

        {kabulKonum && (
          <View
            pointerEvents="box-none"
            style={[styles.kabulKapsayici, { left: kabulKonum.x - 115, top: kabulKonum.y }]}
          >
            <Pressable onPress={kabul} style={[styles.kabulButon, { backgroundColor: colors.tuvalVurgu }]}>
              <Text style={styles.kabulYazi}>Kabul et</Text>
            </Pressable>
            <Pressable onPress={reddet} style={[styles.reddetButon, { backgroundColor: colors.tuvalKutu, borderColor: colors.tuvalKenar }]}>
              <Text style={[styles.reddetYazi, { color: colors.ikincilSolgun }]}>Reddet</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.olcekKontrol}>
          <Pressable onPress={() => yakinlastir(0.8)} hitSlop={6} style={[styles.olcekButon, { backgroundColor: colors.tuvalKutu, borderColor: colors.tuvalKenar }]}>
            <Text style={[styles.olcekYazi, { color: colors.tuvalMetin }]}>−</Text>
          </Pressable>
          <Pressable onPress={() => setVp(BASLANGIC_VP)} hitSlop={6} style={[styles.olcekButon, { backgroundColor: colors.tuvalKutu, borderColor: colors.tuvalKenar }]}>
            <Text style={[styles.olcekYaziKucuk, { color: colors.tuvalMetin }]}>{Math.round(vp.s * 100)}%</Text>
          </Pressable>
          <Pressable onPress={() => yakinlastir(1.25)} hitSlop={6} style={[styles.olcekButon, { backgroundColor: colors.tuvalKutu, borderColor: colors.tuvalKenar }]}>
            <Text style={[styles.olcekYazi, { color: colors.tuvalMetin }]}>+</Text>
          </Pressable>
        </View>

        <TuvalPomodoro baslangic={aktifBaslangic} />
      </View>

      <View style={[styles.altBar, { backgroundColor: colors.tuvalKutu, borderColor: colors.tuvalKenar }]}>{altBarIcerik}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  kok: { flex: 1 },

  tuvalKapsayici: {
    flex: 1,
    minHeight: 0,
    borderRadius: theme.radius.kart,
    overflow: "hidden",
    borderWidth: 1,
  },

  kutu: {
    position: "absolute",
    justifyContent: "center",
    backgroundColor: "#FFFFFF", // will be overridden by inline style with colors.tuvalKutu
    borderWidth: 1.5,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  kutuSecili: { borderWidth: 2 },
  kutuBaglanti: { backgroundColor: "#E8F5E9" }, // will be overridden
  kutuMetin: {
    fontFamily: theme.fonts.normal,
    lineHeight: 24,
    textAlign: "left",
  },
  kutuGirdi: {
    fontFamily: theme.fonts.normal,
    lineHeight: 24,
    textAlign: "left",
    padding: 0,
    backgroundColor: "transparent",
    width: "100%",
  },
  soluk: { color: "#8A919E" }, // will be overridden

  okEtiket: {
    position: "absolute",
    width: OK_ETIKET_W,
    alignItems: "center",
    justifyContent: "center",
  },
  okEtiketYazi: {
    fontFamily: theme.fonts.yari,
    fontSize: 13,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    overflow: "hidden",
    textAlign: "center",
  },
  okEtiketSecili: {},
  okGirdi: {
    fontFamily: theme.fonts.yari,
    fontSize: 13,
    textAlign: "center",
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
    width: OK_ETIKET_W,
    borderWidth: 1,
  },

  kabulKapsayici: {
    position: "absolute",
    width: 230,
    flexDirection: "row",
    justifyContent: "center",
    gap: theme.spacing.sm,
    zIndex: 40,
  },
  kabulButon: {
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 14,
  },
  kabulYazi: { fontFamily: theme.fonts.kalin, fontSize: 13, color: "#FFFFFF" },
  reddetButon: {
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderWidth: 1,
  },
  reddetYazi: { fontFamily: theme.fonts.yari, fontSize: 13 },

  olcekKontrol: {
    position: "absolute",
    right: theme.spacing.md,
    bottom: theme.spacing.md,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1,
    overflow: "hidden",
    zIndex: 40,
  },
  olcekButon: { paddingVertical: 6, paddingHorizontal: 12 },
  olcekYazi: { fontFamily: theme.fonts.kalin, fontSize: 18 },
  olcekYaziKucuk: { fontFamily: theme.fonts.yari, fontSize: 12 },

  altBar: {
    marginTop: theme.spacing.md,
    height: 56,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    justifyContent: "center",
    borderWidth: 1,
  },
  barSatir: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  barButon: {
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  barButonYazi: { fontFamily: theme.fonts.yari, fontSize: 13 },
  barSilAlan: { paddingHorizontal: 8, paddingVertical: 6 },
  barSil: { fontFamily: theme.fonts.yari, fontSize: 14, color: "#D9423A" },
  ipucu: {
    fontFamily: theme.fonts.normal,
    fontSize: 13,
    textAlign: "center",
  },
});