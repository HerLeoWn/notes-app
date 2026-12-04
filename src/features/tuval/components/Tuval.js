import { useEffect, useRef, useState } from "react";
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
const GRID_BOYUT = 40; // Snap-to-grid aralığı
const UNDO_LIMIT = 50; // Geri alma geçmişi sınırı

const GIRDI_TEMIZ = WEB ? { outlineStyle: "none", borderWidth: 0 } : { borderWidth: 0 };

const IPUCU = WEB
  ? "Boş alana tıkla: yeni kutu · Alt + tekerlek: yakınlaştır · Enter: düzenle · Esc: iptal · Tab: alt kutu · Ctrl+Z: geri al"
  : "Boş alana dokun: yeni kutu · İki parmak: yakınlaştır";

const uid = () => Math.random().toString(36).slice(2, 10);
const sinirla = (v, min, max) => Math.max(min, Math.min(max, v));
const dunyaya = (p, v) => ({ x: (p.x - v.x) / v.s, y: (p.y - v.y) / v.s });

// Snap-to-grid yardımcı
const gridSnap = (v) => Math.round(v / GRID_BOYUT) * GRID_BOYUT;

// Undo geçmişi kaydet
const yankiKaydet = (y, setY, setYIdx, yeniKutular, yeniOklar, idx) => {
  const yenis = y.slice(0, idx + 1);
  yenis.push({ kutular: yeniKutular, oklar: yeniOklar });
  if (yenis.length > UNDO_LIMIT) yenis.shift();
  setY(yenis);
  setYIdx(yenis.length - 1);
};

// Undo uygula
const yankiGeriAl = (yanki, yankiIndex, setKutular, setOklar, setYankiIndex) => {
  if (yankiIndex <= 0) return;
  const onceki = yanki[yankiIndex - 1];
  setKutular(onceki.kutular);
  setOklar(onceki.oklar);
  setYankiIndex(yankiIndex - 1);
};

// Undo tetikle (state güncellemelerinden önce çağrılmalı - Tuval bileşeni içinde tanımlıdır)

// Metin uzadıkça kutu da uzar
const kutuYuk = (k) =>
  Math.max(KUTU_H, 36 + Math.ceil((k.metin?.length || 0) / KARAKTER_SATIR) * SATIR_YUK);

// Kutunun ekrandaki merkezi ve boyutu
const kutuEkranRect = (k, V) => ({
  x: V.x + k.x * V.s,
  y: V.y + k.y * V.s,
  w: KUTU_W * V.s,
  h: kutuYuk(k) * V.s,
});

// =========================
// FIGMA TARZI BEZIER OK HESAPLAMASI
// =========================
function okYolu(a, b) {
  // a, b = { x, y, w, h } (ekran koordinatları)
  const cx1 = a.x;
  const cy1 = a.y;
  const cx2 = b.x;
  const cy2 = b.y;

  // Hangi kenardan çıkmalı? Mesafelere göre karar ver
  const dx = cx2 - cx1;
  const dy = cy2 - cy1;
  const adx = Math.abs(dx);
  const ady = Math.abs(dy);

  let x1, y1, x2, y2;
  let kontrol1 = { x: 0, y: 0 };
  let kontrol2 = { x: 0, y: 0 };
  const yay = Math.min(adx, ady) * 0.3; // Kıvrım derecesi

  if (adx >= ady) {
    // YATAY BAĞLANTI (Sağ/Sol)
    const yon = dx >= 0 ? 1 : -1;
    x1 = cx1 + (yon * a.w) / 2;
    y1 = cy1;
    x2 = cx2 - (yon * b.w) / 2;
    y2 = cy2;

    // Kontrol noktaları: Yumuşak S eğrisi
    kontrol1 = { x: x1 + yon * yay, y: y1 };
    kontrol2 = { x: x2 - yon * yay, y: y2 };
  } else {
    // DİKEY BAĞLANTI (Alt/Üst)
    const yon = dy >= 0 ? 1 : -1;
    x1 = cx1;
    y1 = cy1 + (yon * a.h) / 2;
    x2 = cx2;
    y2 = cy2 - (yon * b.h) / 2;

    // Kontrol noktaları
    kontrol1 = { x: x1, y: y1 + yon * yay };
    kontrol2 = { x: x2, y: y2 - yon * yay };
  }

  // Ok ucu için açı hesapla (son kontrol noktasından hedefe doğru)
  const aci = Math.atan2(y2 - kontrol2.y, x2 - kontrol2.x);
  const u = 11;
  const ucGen = [
    x2, y2,
    x2 - u * Math.cos(aci - 0.42), y2 - u * Math.sin(aci - 0.42),
    x2 - u * Math.cos(aci + 0.42), y2 - u * Math.sin(aci + 0.42),
  ];

  // SVG Path d string'i: M x1 y1 C cx1 cy1 cx2 cy2 x2 y2
  const yol = `M ${x1} ${y1} C ${kontrol1.x} ${kontrol1.y} ${kontrol2.x} ${kontrol2.y} ${x2} ${y2}`;

  return {
    yol,
    ucGen,
    orta: { x: (x1 + x2) / 2, y: (y1 + y2) / 2 }, // Etiket için orta nokta
  };
}

function Kutu({ kutu, r, olcek, secili, baglantiBekliyor, duzenleniyor, taslak, onTaslak }) {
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
          placeholderTextColor={theme.colors.metinSolgun}
          selectionColor={theme.colors.vurgu}
          underlineColorAndroid="transparent"
          style={[styles.kutuGirdi, GIRDI_TEMIZ, { fontSize: yazi }]}
          onBlur={() => {}}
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

// Yan panel bileşeni - uzun metinler için
function YanPanel({ seciliKutu, seciliOk, metin, onMetinDegis, onKapat, onKaydet }) {
  if (!seciliKutu && !seciliOk) return null;

  const baslik = seciliKutu ? "Kutu Detayı" : "Ok Detayı (Soru)";
  const placeholder = seciliKutu ? "Kutu içeriği..." : "Soru metni...";

  return (
    <View style={styles.yanPanel}>
      <View style={styles.yanPanelUst}>
        <Text style={styles.yanPanelBaslik}>{baslik}</Text>
        <Pressable onPress={onKapat} hitSlop={10} style={styles.yanPanelKapat}>
          <Text style={styles.yanPanelKapatYazi}>✕</Text>
        </Pressable>
      </View>
      <TextInput
        value={metin}
        onChangeText={onMetinDegis}
        multiline
        placeholder={placeholder}
        placeholderTextColor={theme.colors.metinSolgun}
        selectionColor={theme.colors.vurgu}
        underlineColorAndroid="transparent"
        style={styles.yanPanelGirdi}
        onBlur={() => {}}
      />
      <Pressable onPress={onKaydet} style={styles.yanPanelKaydet}>
        <Text style={styles.yanPanelKaydetYazi}>Kaydet</Text>
      </Pressable>
    </View>
  );
}

export default function Tuval({ ilk, onKaydet }) {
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
  const [yanki, setYanki] = useState([]); // Undo geçmişi
  const [yankiIndex, setYankiIndex] = useState(-1);
  const [yanPanel, setYanPanel] = useState(null); // { tip: "kutu"|"ok", id }
  const [yanPanelMetin, setYanPanelMetin] = useState("");

  const calisma = useCalismaCtx();
  const aktifBaslangic = calisma?.durum?.oda?.baslangic || calisma?.durum?.kisisel?.baslangic || null;

  // İlk yüklemede yanki geçmişini başlat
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
  const gesturRef = useRef({});
  const timerRef = useRef(null);

  // Undo tetikle (durumRef tanımlandıktan sonra)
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
    timerRef.current = setTimeout(() => onKaydet?.({ kutular, oklar }), KAYIT_GECIKME);
  }, [kutular, oklar]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sadece yakınlaştırma sınırlanır
  const setVp = (v) => {
    const c = { s: sinirla(v.s, MIN_OLCEK, MAX_OLCEK), x: v.x, y: v.y };
    vpRef.current = c;
    setVpState(c);
  };

  // Web klavye kısayolları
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
      if (e.key === "Control" || e.key === "Meta") {
        e.preventDefault();
        setTus((t) => ({ ...t, ctrl: true }));
      }
      // Enter: Seçili öğeyi düzenle
      if (e.key === "Enter" && !metinAlaninda(e)) {
        e.preventDefault();
        const { secim: s, duzenle: d } = durumRef.current;
        if (s && !d) {
          duzenlemeyeAc(s.tip, s.id);
        }
      }
      // Tab: Seçili kutudan alt kutu oluştur
      if (e.key === "Tab" && !metinAlaninda(e)) {
        e.preventDefault();
        const { secim: s, kutular: k } = durumRef.current;
        if (s?.tip === "kutu") {
          const ebeveyn = k.find((x) => x.id === s.id);
          if (ebeveyn) {
            yankiTetikle();
            const id = uid();
            setKutular((o) => [
              ...o,
              { id, x: gridSnap(ebeveyn.x + KUTU_W + 40), y: gridSnap(ebeveyn.y), metin: "" },
            ]);
            setOklar((o) => [...o, { id: uid(), from: s.id, to: id, soru: "" }]);
            setSecim({ tip: "kutu", id });
          }
        }
      }
      // Ctrl+Z / Cmd+Z: Geri al
      if ((e.key === "z" || e.key === "Z") && (e.ctrlKey || e.metaKey) && !e.shiftKey && !metinAlaninda(e)) {
        e.preventDefault();
        if (yankiIndex > 0) {
          const onceki = yanki[yankiIndex - 1];
          setKutular(onceki.kutular);
          setOklar(onceki.oklar);
          setYankiIndex(yankiIndex - 1);
        }
      }
      // Escape: Düzenlemeyi iptal / Seçimi temizle
      if (e.key === "Escape") {
        e.preventDefault();
        if (durumRef.current.duzenle) {
          duzenlemeKapat();
        } else if (durumRef.current.secim) {
          setSecim(null);
        }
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
      if (e.key === "Control" || e.key === "Meta") {
        setTus((t) => ({ ...t, ctrl: false }));
      }
    };
    const sifirla = () => {
      bosluk.current = false;
      alt.current = false;
      setTus({ bosluk: false, alt: false, ctrl: false });
    };

    window.addEventListener("keydown", bas);
    window.addEventListener("keyup", birak);
    window.addEventListener("blur", sifirla);
    return () => {
      window.removeEventListener("keydown", bas);
      window.removeEventListener("keyup", birak);
      window.removeEventListener("blur", sifirla);
    };
  }, [yanki, yankiIndex]);

  // Web tekerlek zoom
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
    // Yan panel metnini de güncelle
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
    const gx = gridSnap(x);
    const gy = gridSnap(y);
    setKutular((o) => o.map((k) => (k.id === id ? { ...k, x: gx, y: gy } : k)));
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
    if (d?.tip === "kutu" && d.id === id) return;
    // Seçili ama düzenleme YOKSA → 2. tıkta düzenlemeye aç
    if (s?.tip === "kutu" && s.id === id && !d) {
      duzenlemeyeAc("kutu", id);
      return;
    }
    // Aksi halde sadece seç
    setSecim({ tip: "kutu", id });
  };

  const okDokun = (id) => {
    if (degisiklikVar()) return;
    if (durumRef.current.baglanti) {
      setBaglanti(null);
      return;
    }
    const { duzenle: d, secim: s } = durumRef.current;
    if (d?.id === id) return;
    // Seçili ama düzenleme YOKSA → 2. tıkta düzenlemeye aç
    if (s?.tip === "ok" && s.id === id && !d) {
      duzenlemeyeAc("ok", id);
      return;
    }
    // Aksi halde sadece seç
    setSecim({ tip: "ok", id });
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
    yankiTetikle();
    const dn = dunyaya(p, vpRef.current);
    const id = uid();
    const gx = gridSnap(dn.x);
    const gy = gridSnap(dn.y);
    setKutular((o) => [...o, { id, x: gx, y: gy, metin: "" }]);
    // Sadece seç, düzenleme AÇMA - kullanıcı tekrar tıklarsa düzenler
    setSecim({ tip: "kutu", id });
  };

  // =========================
  // PAN RESPONDER - DÜZELTİLMİŞ VERSİYON
  // =========================
  const basla = (e) => {
    // Eğer düzenleme modundaysak, tuval sürüklemesini BAŞLATMA
    if (durumRef.current.duzenle) return false;

    const { kutular: K, oklar: O } = durumRef.current;
    const V = vpRef.current;
    const p = yerelNokta(e);
    const modKaydir = WEB && bosluk.current;
    const modYakinlas = WEB && alt.current && !bosluk.current;
    let hedef = { tip: "tuval" };

    if (!modKaydir && !modYakinlas) {
      // Önce ok etiketlerine bak (ters sırada, üstteki kazanır)
      for (const ok of [...O].reverse()) {
        const a = K.find((k) => k.id === ok.from);
        const b = K.find((k) => k.id === ok.to);
        if (!a || !b) continue;
        const g = okYolu(kutuEkranRect(a, V), kutuEkranRect(b, V));
        const orta = g.orta;
        if (Math.abs(p.x - orta.x) <= OK_ETIKET_W / 2 + 10 && Math.abs(p.y - orta.y) <= 20) {
          hedef = { tip: "ok", id: ok.id };
          break;
        }
      }
      // Sonra kutulara bak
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
    return true; // Responder'ı al
  };

  const hareketEt = (e, g) => {
    const j = jest.current;
    if (!j) return;

    const dokunmalar = e.nativeEvent.touches;
    // Çift parmak zoom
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
        </View>

        {/* POMODORO SAYACI (Kompakt / Sağ üst köşede) */}
        <TuvalPomodoro
          baslangic={aktifBaslangic}
          onAc={calisma?.kisiselBaslat}
          onKapat={calisma?.bitir}
          konum="sag-ust"
        />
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
    borderWidth: 1.5,
    borderColor: theme.colors.tuvalIzgara,
    shadowColor: theme.colors.ikincil,
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  kutuSecili: { borderColor: theme.colors.vurgu, borderWidth: 2 },
  kutuBaglanti: { backgroundColor: theme.colors.ikincilYumusak },
  kutuMetin: {
    fontFamily: theme.fonts.normal,
    lineHeight: 24,
    color: theme.colors.ikincil,
    textAlign: "left",
  },
  kutuGirdi: {
    fontFamily: theme.fonts.normal,
    lineHeight: 24,
    color: theme.colors.ikincil,
    textAlign: "left",
    padding: 0,
    backgroundColor: "transparent",
    width: "100%",
  },
  soluk: { color: theme.colors.metinSolgun },

  okEtiket: {
    position: "absolute",
    width: OK_ETIKET_W,
    alignItems: "center",
    justifyContent: "center",
  },
  okEtiketYazi: {
    fontFamily: theme.fonts.yari,
    fontSize: 13,
    color: theme.colors.ikincil,
    backgroundColor: theme.colors.tuvalZemin,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    overflow: "hidden",
    textAlign: "center",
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

  // Yan Panel Stilleri
  yanPanel: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 90, // altBar için boşluk
    width: 320,
    backgroundColor: theme.colors.kart,
    borderLeftWidth: 1,
    borderLeftColor: theme.colors.sinir,
    borderTopLeftRadius: theme.radius.kart,
    borderBottomLeftRadius: theme.radius.kart,
    shadowColor: theme.colors.ikincil,
    shadowOpacity: 0.15,
    shadowRadius: 20,
    shadowOffset: { width: -4, height: 0 },
    elevation: 4,
    zIndex: 50,
    padding: theme.spacing.md,
  },
  yanPanelUst: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.sinir,
  },
  yanPanelBaslik: {
    fontFamily: theme.fonts.kalin,
    fontSize: 16,
    color: theme.colors.ikincil,
  },
  yanPanelKapat: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.ikincilYumusak,
    alignItems: "center",
    justifyContent: "center",
  },
  yanPanelKapatYazi: {
    fontFamily: theme.fonts.kalin,
    fontSize: 16,
    color: theme.colors.ikincil,
  },
  yanPanelGirdi: {
    flex: 1,
    fontFamily: theme.fonts.normal,
    fontSize: 15,
    lineHeight: 24,
    color: theme.colors.ikincil,
    backgroundColor: theme.colors.tuvalZemin,
    borderRadius: theme.radius.buton,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    textAlignVertical: "top",
    marginBottom: theme.spacing.md,
  },
  yanPanelKaydet: {
    backgroundColor: theme.colors.vurgu,
    borderRadius: theme.radius.buton,
    paddingVertical: 12,
    alignItems: "center",
  },
  yanPanelKaydetYazi: {
    fontFamily: theme.fonts.kalin,
    fontSize: 14,
    color: "#FFFFFF",
  },
});