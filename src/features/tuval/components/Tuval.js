import { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, PanResponder, Platform } from "react-native";
import Svg, { Line, Polygon } from "react-native-svg";
import { theme } from "@/theme";

const KAYIT_GECIKME = 700;
const KUTU_W = 170;
const KUTU_H = 64;
const CANVAS_W = 1600;
const CANVAS_H = 1000;
const MIN_OLCEK = 0.4;
const MAX_OLCEK = 2.5;
const WEB = Platform.OS === "web";
const BASLANGIC_VP = { x: 40, y: 40, s: 1 };
const OK_ETIKET_W = 160;

const IPUCU = WEB
  ? "Boş alana tıkla: yeni kutu · Alt + tekerlek: yakınlaştır"
  : "Boş alana dokun: yeni kutu · İki parmak: yakınlaştır";

const uid = () => Math.random().toString(36).slice(2, 10);
const sinirla = (v, min, max) => Math.max(min, Math.min(max, v));
const dunyaya = (p, v) => ({ x: (p.x - v.x) / v.s, y: (p.y - v.y) / v.s });
const ekranda = (k, v) => ({ x: v.x + k.x * v.s, y: v.y + k.y * v.s });

// Girdi alanlarında tarayıcının siyah odak çerçevesini kaldırır
const GIRDI_TEMIZ = { outlineStyle: "none", borderWidth: 0 };

function okNoktalari(a, b, genislik) {
  const yarim = genislik / 2;
  const x1 = a.x + yarim;
  const y1 = a.y;
  const x2 = b.x - yarim;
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

// Kutu yalnızca görüntüdür. Dokunmaları tuval yönetir, düzenlenirken yazı alanı açılır.
function Kutu({ kutu, ekran, olcek, secili, baglantiBekliyor, duzenleniyor, taslak, onTaslak }) {
  const w = KUTU_W * olcek;
  const h = KUTU_H * olcek;
  const yazi = sinirla(15 * olcek, 11, 18);

  return (
    <View
      pointerEvents={duzenleniyor ? "auto" : "none"}
      style={[
        styles.kutu,
        { left: ekran.x - w / 2, top: ekran.y - h / 2, width: w, minHeight: h },
        secili && styles.kutuSecili,
        baglantiBekliyor && styles.kutuBaglanti,
      ]}
    >
      {duzenleniyor ? (
        <TextInput
          value={taslak}
          onChangeText={onTaslak}
          autoFocus
          placeholder="Yaz…"
          placeholderTextColor={theme.colors.metinSolgun}
          selectionColor={theme.colors.vurgu}
          underlineColorAndroid="transparent"
          style={[styles.kutuGirdi, GIRDI_TEMIZ, { fontSize: yazi }]}
        />
      ) : (
        <Text
          selectable={false}
          numberOfLines={3}
          style={[styles.kutuMetin, { fontSize: yazi }, !kutu.metin && styles.soluk]}
        >
          {kutu.metin || "Yazmak için dokun"}
        </Text>
      )}
    </View>
  );
}

export default function Tuval({ ilk, onDegisti }) {
  const [kutular, setKutular] = useState(ilk?.kutular ?? []);
  const [oklar, setOklar] = useState(ilk?.oklar ?? []);
  const [secim, setSecim] = useState(null);
  const [baglanti, setBaglanti] = useState(null);
  const [duzenle, setDuzenle] = useState(null); // { tip: "kutu" | "ok", id }
  const [taslak, setTaslak] = useState("");
  const [vp, setVpState] = useState(BASLANGIC_VP);
  const [boyut, setBoyut] = useState({ w: 0, h: 0 });
  const [tus, setTus] = useState({ bosluk: false, alt: false });
  const [surukleniyor, setSurukleniyor] = useState(false);

  const vpRef = useRef(BASLANGIC_VP);
  const boyutRef = useRef({ w: 0, h: 0 });
  const kapRef = useRef(null);
  const kapSayfa = useRef({ x: 0, y: 0 });
  const hazir = useRef(false);
  const jest = useRef(null);
  const bosluk = useRef(false);
  const alt = useRef(false);

  // Olay yöneticileri her çizimde güncel veriyi görsün diye ref'lerde tutulur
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

  // Web: Space ve Alt tuşları. Yazı yazarken devre dışı kalır.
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

  // Web: Alt + tekerlek, imlecin altına doğru yakınlaştırır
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

  // Ekran dokunuşunu tuvalin içindeki koordinata çevirir
  const yerelNokta = (e) => ({
    x: e.nativeEvent.pageX - kapSayfa.current.x,
    y: e.nativeEvent.pageY - kapSayfa.current.y,
  });

  // Düzenleme yardımcıları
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
      const k = kutular.find((x) => x.id === duzenle.id);
      // Hiç yazılmamış yeni kutu geri alınır
      if (k && !k.metin) kutuSil(k.id);
    }
    duzenlemeKapat();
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

  // Dokunma sonuçları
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
    const v = vpRef.current;
    const dn = dunyaya(p, v);
    const id = uid();
    setKutular((o) => [
      ...o,
      {
        id,
        x: sinirla(Math.round(dn.x), KUTU_W / 2, CANVAS_W - KUTU_W / 2),
        y: sinirla(Math.round(dn.y), KUTU_H / 2, CANVAS_H - KUTU_H / 2),
        metin: "",
      },
    ]);
    duzenlemeyeAc("kutu", id);
  };

  // Tüm jestler tek yerden: önce neye dokunulduğu bulunur, sonra hareket yönetilir
  const basla = (e) => {
    const { kutular: K, oklar: O } = durumRef.current;
    const V = vpRef.current;
    const p = yerelNokta(e);
    let hedef = { tip: "tuval" };
    const modKaydir = WEB && bosluk.current;
    const modYakinlas = WEB && alt.current && !bosluk.current;

    if (!modKaydir && !modYakinlas) {
      for (const ok of [...O].reverse()) {
        const a = K.find((k) => k.id === ok.from);
        const b = K.find((k) => k.id === ok.to);
        if (!a || !b) continue;
        const na = ekranda(a, V);
        const nb = ekranda(b, V);
        const orta = { x: (na.x + nb.x) / 2, y: (na.y + nb.y) / 2 };
        if (Math.abs(p.x - orta.x) <= OK_ETIKET_W / 2 + 10 && Math.abs(p.y - orta.y) <= 20) {
          hedef = { tip: "ok", id: ok.id };
          break;
        }
      }
      if (hedef.tip === "tuval") {
        for (const k of [...K].reverse()) {
          const n = ekranda(k, V);
          if (
            Math.abs(p.x - n.x) <= (KUTU_W * V.s) / 2 &&
            Math.abs(p.y - n.y) <= Math.max(KUTU_H * V.s, 40) / 2
          ) {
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
      setVp({
        s,
        x: merkez.x - j.pinch.dunya.x * s,
        y: merkez.y - j.pinch.dunya.y * s,
      });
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
      setVp({ ...j.vp0, x: j.vp0.x + g.dx, y: j.vp0.y + g.dy });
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
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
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

  // Çizim
  const ekranHarita = Object.fromEntries(kutular.map((k) => [k.id, ekranda(k, vp)]));
  const kutuGenislik = KUTU_W * vp.s;
  const secKutu =
    !duzenle && secim?.tip === "kutu" ? kutular.find((k) => k.id === secim.id) : null;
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

  // Kabul / reddet düğmelerinin konumu
  let kabulKonum = null;
  if (duzenle && degisiklikVar()) {
    if (duzenle.tip === "kutu") {
      const n = ekranHarita[duzenle.id];
      if (n) kabulKonum = { x: n.x, y: n.y + (KUTU_H * vp.s) / 2 + 10 };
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
    <View style={styles.kok}>
      <View ref={kapRef} onLayout={onLayout} {...alan.panHandlers} style={[styles.tuvalKapsayici, WEB && { cursor: imlec }]}>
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
          const orta = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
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
                  placeholderTextColor={theme.colors.metinSolgun}
                  selectionColor={theme.colors.vurgu}
                  underlineColorAndroid="transparent"
                  style={[styles.okGirdi, GIRDI_TEMIZ]}
                />
              ) : (
                <Text
                  numberOfLines={1}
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

        {kutular.map((k) => (
          <Kutu
            key={k.id}
            kutu={k}
            ekran={ekranHarita[k.id]}
            olcek={vp.s}
            secili={secim?.tip === "kutu" && secim.id === k.id}
            baglantiBekliyor={baglanti === k.id}
            duzenleniyor={duzenle?.tip === "kutu" && duzenle.id === k.id}
            taslak={taslak}
            onTaslak={setTaslak}
          />
        ))}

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

      <View style={styles.altBar}>{altBarIcerik}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  kok: { flex: 1, backgroundColor: theme.colors.zemin },

  tuvalKapsayici: {
    flex: 1,
    minHeight: 0,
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
  kutuMetin: { fontFamily: theme.fonts.yari, color: theme.colors.ikincil, textAlign: "center" },
  kutuGirdi: {
    fontFamily: theme.fonts.yari,
    color: theme.colors.ikincil,
    textAlign: "center",
    paddingVertical: 0,
    backgroundColor: "transparent",
    width: "100%",
  },
  soluk: { color: theme.colors.metinSolgun, fontFamily: theme.fonts.normal },

  okEtiket: {
    position: "absolute",
    width: OK_ETIKET_W,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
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
  okGirdi: {
    fontFamily: theme.fonts.yari,
    fontSize: 13,
    color: theme.colors.ikincil,
    textAlign: "center",
    backgroundColor: theme.colors.kart,
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
    width: OK_ETIKET_W,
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
    backgroundColor: theme.colors.vurgu,
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 14,
  },
  kabulYazi: { fontFamily: theme.fonts.kalin, fontSize: 13, color: "#FFFFFF" },
  reddetButon: {
    backgroundColor: theme.colors.kart,
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  reddetYazi: { fontFamily: theme.fonts.yari, fontSize: 13, color: theme.colors.metinSolgun },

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
    zIndex: 40,
  },
  olcekButon: { paddingVertical: 6, paddingHorizontal: 12 },
  olcekYazi: { fontFamily: theme.fonts.kalin, fontSize: 18, color: theme.colors.ikincil },
  olcekYaziKucuk: { fontFamily: theme.fonts.yari, fontSize: 12, color: theme.colors.metinSolgun },

  altBar: {
    marginTop: theme.spacing.md,
    height: 56,
    backgroundColor: theme.colors.kart,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.sinir,
  },
  barSatir: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  barButon: {
    backgroundColor: theme.colors.ikincilYumusak,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  barButonYazi: { fontFamily: theme.fonts.yari, fontSize: 13, color: theme.colors.ikincil },
  barSilAlan: { paddingHorizontal: 8, paddingVertical: 6 },
  barSil: { fontFamily: theme.fonts.yari, fontSize: 14, color: "#D9423A" },
  ipucu: {
    fontFamily: theme.fonts.normal,
    fontSize: 13,
    color: theme.colors.metinSolgun,
    textAlign: "center",
  },
});