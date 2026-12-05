import { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, PanResponder, Platform, useColorScheme } from "react-native";
import Svg, { Path, Polygon } from "react-native-svg";
import { theme, temayiSec } from "@/theme";
import TuvalPomodoro from "./TuvalPomodoro";
import { useCalismaCtx } from "@/features/calisma/CalismaContext";
import { useToast } from "@/shared/toast/ToastContext";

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
const CIFT_TIK_MS = 320;
// Kutu üstündeki ince renk şeridi (etiket). Varsayılan: bej (kenar rengi).
const RENG_CUBUK = {
  bej: "#D9C9A3",
  amber: "#E2A63D",
  mercan: "#DE6A4F",
  zeytin: "#8A9A4E",
  kahve: "#8B5E3C",
};

const RENG_AD = {
  bej: "Varsayılan",
  amber: "Ders",
  mercan: "Not",
  zeytin: "Görev",
  kahve: "Kişisel",
};

// Şablonlar: boş tuvalde hızlı başlangıç. Kutu konumları dünya koordinatında.
const SABLOTLAR = [
  {
    id: "kos",
    ad: "Boş",
    aciklama: "Sıfırdan başla",
    kutular: [],
    oklar: [],
  },
  {
    id: "cornell",
    ad: "Cornell",
    aciklama: "Anahtarlar · Özet · Notlar",
    kutular: [
      { id: "c1", x: -180, y: -60, metin: "ANAHTARLAR", renk: "amber" },
      { id: "c2", x: 180, y: -60, metin: "NOT ALANI", renk: "mercan" },
      { id: "c3", x: 0, y: 120, metin: "ÖZET", renk: "zeytin" },
      { id: "c4", x: -180, y: 120, metin: "", renk: "bej" },
    ],
    oklar: [
      { id: "o1", from: "c1", to: "c3", soru: "" },
      { id: "o2", from: "c2", to: "c3", soru: "" },
    ],
  },
  {
    id: "mindmap",
    ad: "Mind Map",
    aciklama: "Merkezden dallanan harita",
    kutular: [
      { id: "m0", x: 0, y: 0, metin: "ANA KONU", renk: "mercan" },
      { id: "m1", x: -260, y: -120, metin: "Alt dal 1", renk: "amber" },
      { id: "m2", x: 260, y: -120, metin: "Alt dal 2", renk: "amber" },
      { id: "m3", x: -260, y: 120, metin: "Alt dal 3", renk: "zeytin" },
      { id: "m4", x: 260, y: 120, metin: "Alt dal 4", renk: "zeytin" },
    ],
    oklar: [
      { id: "mo1", from: "m0", to: "m1", soru: "" },
      { id: "mo2", from: "m0", to: "m2", soru: "" },
      { id: "mo3", from: "m0", to: "m3", soru: "" },
      { id: "mo4", from: "m0", to: "m4", soru: "" },
    ],
  },
  {
    id: "hafta",
    ad: "Haftalık Plan",
    aciklama: "Gün gün görev kutuları",
    kutular: [
      { id: "h1", x: -360, y: 0, metin: "Pazartesi", renk: "amber" },
      { id: "h2", x: -180, y: -140, metin: "Salı", renk: "amber" },
      { id: "h3", x: 0, y: 0, metin: "Çarşamba", renk: "mercan" },
      { id: "h4", x: 180, y: -140, metin: "Perşembe", renk: "amber" },
      { id: "h5", x: 360, y: 0, metin: "Cuma", renk: "amber" },
      { id: "h6", x: 0, y: 160, metin: "Hafta özeti", renk: "zeytin" },
    ],
    oklar: [
      { id: "ho1", from: "h1", to: "h6", soru: "" },
      { id: "ho2", from: "h5", to: "h6", soru: "" },
    ],
  },
];

const GIRDI_TEMIZ = WEB ? { outlineStyle: "none", borderWidth: 0 } : { borderWidth: 0 };

const IPUCU = WEB
  ? "Boş alana tıkla: yeni kutu · Kutuya çift tık: düzenle · N: kutu · Delete: sil · Ctrl+Z / Ctrl+Y: geri al / ileri · Alt+tekerlek: zoom · Space+sürükle: kaydır"
  : "Boş alana dokun: yeni kutu · Kutuya çift dokun: düzenle · Seçili kutuya tekrar dokun: seçenekler";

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

// FIGMA TARZI BEZIER OK HESAPLAMASI
// İki kutu arasındaki ok, kutuların birbirine bakan kenarından çıkar.
// Yumuşak kubik bezier eğrisi ile Figma benzeri akıcı geçiş.
function okYolu(a, b, ucBoyut = 9) {
  // a, b = { x, y, w, h } - ekran koordinatları
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let x1, y1, x2, y2, kenarA, kenarB;

  // Hangi kenarlardan çıkacağını belirle (yatay mı dikey mi baskın)
  if (Math.abs(dx) >= Math.abs(dy)) {
    // Yatay bağlantı - sağ/sol kenarlar
    const yon = dx >= 0 ? 1 : -1;
    kenarA = "sag-sol";
    kenarB = "sol-sag";
    x1 = a.x + (yon * a.w) / 2;
    y1 = a.y;
    x2 = b.x - (yon * b.w) / 2;
    y2 = b.y;
  } else {
    // Dikey bağlantı - üst/alt kenarlar
    const yon = dy >= 0 ? 1 : -1;
    kenarA = "alt-ust";
    kenarB = "ust-alt";
    x1 = a.x;
    y1 = a.y + (yon * a.h) / 2;
    x2 = b.x;
    y2 = b.y - (yon * b.h) / 2;
  }

  // Figma tarzı kontrol noktaları - mesafenin %50'sinde, yumuşak eğri
  const mesafe = Math.hypot(x2 - x1, y2 - y1);
  const kontrolMesafesi = Math.max(mesafe * 0.5, 60); // Minimum 60px kontrol mesafesi

  let cx1, cy1, cx2, cy2;

  if (Math.abs(dx) >= Math.abs(dy)) {
    // Yatay: kontrol noktaları yatay düzlemde
    const yon = dx >= 0 ? 1 : -1;
    cx1 = x1 + yon * kontrolMesafesi;
    cy1 = y1;
    cx2 = x2 - yon * kontrolMesafesi;
    cy2 = y2;
  } else {
    // Dikey: kontrol noktaları dikey düzlemde
    const yon = dy >= 0 ? 1 : -1;
    cx1 = x1;
    cy1 = y1 + yon * kontrolMesafesi;
    cx2 = x2;
    cy2 = y2 - yon * kontrolMesafesi;
  }

  // SVG Path: M x1 y1 C cx1 cy1 cx2 cy2 x2 y2
  const yol = `M ${x1} ${y1} C ${cx1} ${cy1} ${cx2} ${cy2} ${x2} ${y2}`;

  // Ok ucu için açı hesapla (eğrinin sonundaki teğet)
  // Kübik bezier'in sonundaki türev: P3 - P2 yönünde
  const aci = Math.atan2(y2 - cy2, x2 - cx2);
  const u = ucBoyut; // Ok boyutu
  const sol = [x2 - u * Math.cos(aci - 0.5), y2 - u * Math.sin(aci - 0.5)];
  const sag = [x2 - u * Math.cos(aci + 0.5), y2 - u * Math.sin(aci + 0.5)];

  // Etiket için orta nokta (eğri üzerindeki t=0.5 noktası - yaklaşık)
  // Daha doğru: t=0.5 için De Casteljau
  const mx = lerp(lerp(lerp(x1, cx1, 0.5), lerp(cx1, cx2, 0.5), 0.5), lerp(lerp(cx1, cx2, 0.5), lerp(cx2, x2, 0.5), 0.5), 0.5);
  const my = lerp(lerp(lerp(y1, cy1, 0.5), lerp(cy1, cy2, 0.5), 0.5), lerp(lerp(cy1, cy2, 0.5), lerp(cy2, y2, 0.5), 0.5), 0.5);

  return {
    yol,
    ucgen: `${x2},${y2} ${sol[0]},${sol[1]} ${sag[0]},${sag[1]}`,
    orta: { x: mx, y: my },
    aci,
    // Canvas (PNG dışa aktarım) için ham nokta seti
    k: { x1, y1, cx1, cy1, cx2, cy2, x2, y2 },
  };
}

// Linear interpolation helper
function lerp(a, b, t) {
  return a + (b - a) * t;
}

function Kutu({ kutu, r, olcek, secili, baglantiBekliyor, duzenleniyor, taslak, onTaslak, colors }) {
  const yazi = sinirla(16 * olcek, 11, 22);
  const koseler = theme.radius.tuvalKutu * olcek;
  const sirit = RENG_CUBUK[kutu.renk] || RENG_CUBUK.bej;
  return (
    <View
      pointerEvents={duzenleniyor ? "auto" : "none"}
      accessibilityRole="textbox"
      accessibilityLabel={`Ders notu: ${kutu.metin || "yeni kutu"}`}
      accessibilityHint="Düzenlemek için çift dokunun"
      accessible
      style={[
        styles.kutu,
        {
          left: r.x - r.w / 2,
          top: r.y - r.h / 2,
          width: r.w,
          minHeight: r.h,
          paddingHorizontal: 14 * olcek,
          paddingVertical: 10 * olcek,
          borderTopWidth: 5,
          borderTopColor: sirit,
          borderRadius: koseler,
          backgroundColor: colors.tuvalKutu,
          borderWidth: 1,
          borderColor: colors.tuvalKenar,
          ...theme.shadows.tuvalKutu,
        },
        secili && {
          borderWidth: 2,
          borderTopWidth: 5,
          borderColor: colors.tuvalKenarSecili,
          ...theme.shadows.tuvalKutuSecili,
        },
        baglantiBekliyor && {
          backgroundColor: colors.tuvalBaglantiBekliyor,
          borderColor: colors.tuvalBaglantiKenar,
          borderWidth: 2,
          borderTopWidth: 5,
        },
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
          style={[styles.kutuMetin, { fontSize: yazi, color: colors.tuvalMetin }, !kutu.metin && { color: colors.tuvalMetinSoluk }]}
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
  // Yeni: Seçenek menüsü için state
  const [secenekMenu, setSecenekMenu] = useState(null); // { id, x, y } veya null

  const calisma = useCalismaCtx();
  const toast = useToast();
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
  useEffect(() => {
    durumRef.current = { kutular, oklar, secim, baglanti, duzenle, taslak };
  }, [kutular, oklar, secim, baglanti, duzenle, taslak]);
  const gesturRef = useRef({});

  // GELİ / GİTMİ (undo / redo): her yapısal değişiklik öncesi anlık geçmişe yazılır.
  // Sürükleme için basla() hedefin anlık fotoğrafını alır, bitir() jest sonu yazar.
  const gelmisRef = useRef([]);
  const gitmisRef = useRef([]);
  const onDegistiRef = useRef(onDegisti);
  useEffect(() => {
    onDegistiRef.current = onDegisti;
  });

  // Şablon: yeni tuvalde boş durum CTA'si. Yalnızca kutular hiç eklenmemişse.
  const [sablonAcik, setSablonAcik] = useState(false);
  // Bağlantı modunda imlecin dünya konumu → kesikli önizleme çizgisi
  const [imlecNokta, setImlecNokta] = useState(null);
  const bosMu = kutular.length === 0 && oklar.length === 0;

  const anlik = () => {
    const d = durumRef.current;
    return { k: d.kutular.map((x) => ({ ...x })), o: d.oklar.map((x) => ({ ...x })) };
  };
  const gecmiseYaz = (a) => {
    gelmisRef.current.push(a);
    if (gelmisRef.current.length > 60) gelmisRef.current.shift();
    gitmisRef.current = [];
  };
  // Yapısal değişiklikten önce anlık geçmişe yazılır; redo sıfırlanır.
  const tarih = () => gecmiseYaz(anlik());

  const geriAl = () => {
    const t = gelmisRef.current.pop();
    if (!t) return;
    gitmisRef.current.push(anlik());
    setKutular(t.k);
    setOklar(t.o);
    setSecim(null);
    setSecenekMenu(null);
    setBaglanti(null);
    setSablonAcik(false);
    if (durumRef.current.duzenle) duzenlemeKapat();
  };

  const ilerle = () => {
    const t = gitmisRef.current.pop();
    if (!t) return;
    gelmisRef.current.push(anlik());
    setKutular(t.k);
    setOklar(t.o);
    setSecim(null);
    setSecenekMenu(null);
  };

  useEffect(() => {
    if (!hazir.current) {
      hazir.current = true;
      return;
    }
    onDegisti?.({ kutular, oklar });
  }, [kutular, oklar]);

  // Yalnızca yakınlaştırma sınırlanır. Konum için sınır yok, alan sonsuz.
  const setVp = (v) => {
    const c = { s: sinirla(v.s, MIN_OLCEK, MAX_OLCEK), x: v.x, y: v.y };
    vpRef.current = c;
    setVpState(c);
  };

  const vazgec = () => {
    setSecim(null);
    setBaglanti(null);
    setSecenekMenu(null);
    setSablonAcik(false);
    setImlecNokta(null);
  };

  // Klavye kısayolları: Web'de tek effect'te kaydedilen handler, her render'da
  // güncel fonksiyonlara bu ref üzerinden erişir (eski kapama tuzağı yok).
  const kisaYolRef = useRef({});
  // Önemli: atama render'in sonunda (tüm fonksiyonlar tanımlandıktan sonra) yapılır.

  useEffect(() => {
    if (!baglanti) setImlecNokta(null);
  }, [baglanti]);

  useEffect(() => {
    if (!WEB) return;
    const imlecSurucu = { x: 0, y: 0 };
    const fare = (e) => {
      const d = durumRef.current;
      if (!d.baglanti) return;
      const r = kapRef.current?.getBoundingClientRect?.();
      if (!r) return;
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const p = { x: Math.max(0, Math.min(r.width, x)), y: Math.max(0, Math.min(r.height, y)) };
      // 3px'ten küçük hamleleri atla (re-render yağmuru olmasın)
      if (Math.abs(p.x - imlecSurucu.x) < 3 && Math.abs(p.y - imlecSurucu.y) < 3) return;
      imlecSurucu.x = p.x;
      imlecSurucu.y = p.y;
      setImlecNokta(dunyaya(p, vpRef.current));
    };
    window.addEventListener("mousemove", fare);
    return () => window.removeEventListener("mousemove", fare);
  }, []);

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

    // Kısayollar: N (yeni kutu), Delete/Backspace (seçimi sil),
    // Ctrl/Cmd+Z geri al, Ctrl/Cmd+Y (veya Ctrl+Shift+Z) ileri, Esc vazgeç.
    const kisa = (e) => {
      if (metinAlaninda(e)) return; // yazarken tarayıcın kendi kısayolları çalışsın
      const h = kisaYolRef.current;
      const kumanda = e.ctrlKey || e.metaKey;
      if (kumanda && e.key.toLowerCase() === "z") {
        e.preventDefault();
        (e.shiftKey ? h.ilerle : h.geriAl)();
        return;
      }
      if (kumanda && e.key.toLowerCase() === "y") {
        e.preventDefault();
        h.ilerle();
        return;
      }
      if (kumanda) return;
      if (e.key === "n" || e.key === "N") h.kutuEkle();
      else if (e.key === "Delete" || e.key === "Backspace") h.secimiSil();
      else if (e.key === "Escape") h.vazgec();
    };

    window.addEventListener("keydown", bas);
    window.addEventListener("keyup", birak);
    window.addEventListener("blur", sifirla);
    window.addEventListener("keydown", kisa);
    return () => {
      window.removeEventListener("keydown", bas);
      window.removeEventListener("keyup", birak);
      window.removeEventListener("blur", sifirla);
      window.removeEventListener("keydown", kisa);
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
    setSecenekMenu(null);
  };

  const duzenlemeKapat = () => {
    setDuzenle(null);
    setTaslak("");
  };

  const kutuSil = (id) => {
    tarih();
    setKutular((o) => o.filter((k) => k.id !== id));
    setOklar((o) => o.filter((x) => x.from !== id && x.to !== id));
    setSecim(null);
    setSecenekMenu(null);
    if (durumRef.current.duzenle?.id === id) duzenlemeKapat();
  };

  const okSil = (id) => {
    tarih();
    setOklar((o) => o.filter((x) => x.id !== id));
    setSecim(null);
    setSecenekMenu(null);
    if (durumRef.current.duzenle?.id === id) duzenlemeKapat();
  };

  const kabul = () => {
    if (!duzenle) return;
    const t = taslak.trim();
    tarih();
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
      // Boş kutuyu sessizce kaldır (tarih yazma: oluştur+iptal çifti geçmişi kirletmesin)
      if (k && !k.metin) {
        setKutular((o) => o.filter((x) => x.id !== k.id));
        setOklar((o) => o.filter((x) => x.from !== k.id && x.to !== k.id));
      }
    }
    duzenlemeKapat();
  };

  const kutuHareket = (id, x, y) =>
    setKutular((o) => o.map((k) => (k.id === id ? { ...k, x, y } : k)));

  const kutuDokun = (id) => {
    if (degisiklikVar()) return;
    const { baglanti: bk, duzenle: d } = durumRef.current;

    // 1. Eğer bağlantı modundaysak, hedefi seç
    if (bk) {
      if (bk !== id) {
        const zatenVar = durumRef.current.oklar.some((o) => o.from === bk && o.to === id);
        if (!zatenVar) {
          tarih();
          setOklar((o) => [...o, { id: uid(), from: bk, to: id, soru: "" }]);
        }
      }
      setBaglanti(null);
      setSecim({ tip: "kutu", id });
      return;
    }

    // 2. Eğer zaten seçiliyse ve düzenlemede değilsek → Seçenek Menüsünü aç
    if (secim?.tip === "kutu" && secim.id === id && !d) {
      const k = kutular.find((kk) => kk.id === id);
      if (k) {
        const r = kutuEkranRect(k, vpRef.current);
        setSecenekMenu({ id, x: r.x, y: r.y - r.h / 2 - 10 });
      }
      return;
    }

    // 3. Normal seçim
    setSecim({ tip: "kutu", id });
    setSecenekMenu(null);
  };

  const kutuCiftDokun = (id) => {
    duzenlemeyeAc("kutu", id);
    setSecenekMenu(null);
  };

  const okDokun = (id) => {
    if (degisiklikVar()) return;
    if (durumRef.current.baglanti) {
      setBaglanti(null);
      setSecenekMenu(null);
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
      setSecenekMenu(null);
      return;
    }
    if (d) {
      duzenlemeKapat();
      setSecenekMenu(null);
      return;
    }
    if (s) {
      setSecim(null);
      setSecenekMenu(null);
      return;
    }
    const dn = dunyaya(p, vpRef.current);
    const id = uid();
    tarih();
    setKutular((o) => [...o, { id, x: Math.round(dn.x), y: Math.round(dn.y), metin: "" }]);
    duzenlemeyeAc("kutu", id);
  };

  // FAB / "Kutu ekle": görünür alanın ortasına kutu koy.
  const kutuEkle = () => {
    tuvalDokun({ x: boyutRef.current.w / 2, y: boyutRef.current.h / 2 });
  };

  // Seçim (kutu veya ok) Delete ile silinir; kutu için bağlı oklar da gider.
  const secimiSil = () => {
    if (!secim) return;
    if (secim.tip === "kutu") kutuSil(secim.id);
    else okSil(secim.id);
  };

  // Şablon uygulaması: yeni uid'ler ile kutu/ok yerleştirir.
  const sablonUygula = (s) => {
    tarih();
    const esleme = {};
    const yeniKutular = s.kutular.map((k) => {
      const id = uid();
      esleme[k.id] = id;
      return { ...k, id, metin: k.metin ?? "", renk: k.renk ?? "bej" };
    });
    const yeniOklar = s.oklar.map((o) => ({
      id: uid(),
      from: esleme[o.from],
      to: esleme[o.to],
      soru: o.soru ?? "",
    }));
    setKutular(yeniKutular);
    setOklar(yeniOklar);
    setSecim(null);
    setSablonAcik(false);
    // Kutular dünya orijini etrafında dizilir → görünür alana merkezele
    setVp({ s: 1, x: boyutRef.current.w / 2, y: boyutRef.current.h / 2 });
    toast(`"${s.ad}" şablonu eklendi`);
  };

  // Çoğalt: seçili kutuyu +60/+40 kaydırarak kopyala.
  const cogalt = () => {
    if (!secenekMenu) return;
    const kaynak = durumRef.current.kutular.find((k) => k.id === secenekMenu.id);
    if (!kaynak) return;
    tarih();
    const id = uid();
    setKutular((o) => [...o, { ...kaynak, id, x: kaynak.x + 60, y: kaynak.y + 40 }]);
    setSecim({ tip: "kutu", id });
    setSecenekMenu(null);
  };

  // Renk değiştir: seçili kutuya yeni renk şeridi verir.
  const renkDegistir = (renk) => {
    if (!secenekMenu) return;
    tarih();
    setKutular((o) => o.map((k) => (k.id === secenekMenu.id ? { ...k, renk } : k)));
    setSecenekMenu(null);
  };

  // Seçenek menüsü aksiyonları
  const secenekDuzenle = () => {
    if (!secenekMenu) return;
    duzenlemeyeAc("kutu", secenekMenu.id);
    setSecenekMenu(null);
  };

  const secenekBaglanti = () => {
    if (!secenekMenu) return;
    setBaglanti(secenekMenu.id);
    setSecim({ tip: "kutu", id: secenekMenu.id });
    setSecenekMenu(null);
  };

  const secenekVazgec = () => {
    setSecim(null);
    setSecenekMenu(null);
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
      // Önce seçenek menüsü açıksa, menü dışına tıklanırsa kapat
      if (secenekMenu) {
        const menuRect = {
          x: secenekMenu.x,
          y: secenekMenu.y - 80,
          w: 200,
          h: 100,
        };
        const menuCenterX = secenekMenu.x;
        const menuTopY = secenekMenu.y - 80;
        // Basit kontrol: menü alanının dışına tıklandıysa kapat
        // (Gerçek kontrol render zamanında yapılır)
      }

      // Önce ok etiketlerine bak (daha üstte)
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

    jest.current = {
      hedef,
      bas: p,
      vp0: V,
      moved: false,
      pinch: null,
      modKaydir,
      modYakinlas,
      // Sürükleme geri alınsın diye: hedef kutunun konumları başlangıç anında fotoğraf
      foto: hedef.tip === "kutu" ? anlik() : null,
    };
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
    if (!j) return;
    // Sürüklenen kutunun başlangıç konumunu geri almaya yaz (yalnızca gerçekten taşındıysa)
    if (j.moved && !j.pinch && j.foto) gecmiseYaz(j.foto);
    if (j.moved || j.pinch) return;
    const h = j.hedef;
    // Çift tıklama tespiti: aynı kutuya 320ms içinde ikinci tık → düzenle
    const simdi = Date.now();
    const st = gesturRef.current.sonTik;
    let ciftMi = false;
    if (h.tip === "kutu" && st?.tip === "kutu" && st.id === h.id && simdi - st.zaman < CIFT_TIK_MS) ciftMi = true;
    gesturRef.current.sonTik = h.tip === "tuval" ? null : { tip: h.tip, id: h.id, zaman: simdi };
    if (h.tip === "kutu") {
      if (ciftMi) kutuCiftDokun(h.id);
      else kutuDokun(h.id);
    } else if (h.tip === "ok") okDokun(h.id);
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
    altBarIcerik = <Text style={[styles.ipucu, { color: colors.ikincilSolgun }]}>{IPUCU}</Text>;
  } else if (baglanti) {
    altBarIcerik = <Text style={[styles.ipucu, { color: colors.vurguAmber }]}>Bağlamak istediğin kutuya dokun</Text>;
  } else if (secKutu) {
    altBarIcerik = (
      <View style={styles.barSatir}>
        <Pressable onPress={() => setBaglanti(secKutu.id)} style={[styles.barButon, { backgroundColor: colors.vurguYumusak }]}>
          <Text style={[styles.barButonYazi, { color: colors.vurgu }]}>Ok bağla</Text>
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
    altBarIcerik = <Text style={[styles.ipucu, { color: colors.ikincilSolgun }]}>{IPUCU}</Text>;
  }

  // Dışa aktarım (yalnızca web): tuvali PNG olarak indirir.
  // Kutu, ok ve etiketler offscreen canvas'a çizilir; react-native-svg çıktı vermediği
  // için rasterizasyon manuel ama aynı geometri (ekranHarita, okYolu) kullanılır.
  const pngIndir = async () => {
    if (!WEB) {
      toast("PNG indirme masaüstünde (web) kullanılabilir", "uyari");
      return;
    }
    try {
      const V = vpRef.current;
      const kutuListe = kutular.map((k) => ({ k, r: kutuEkranRect(k, V) }));
      if (kutuListe.length === 0 && oklar.length === 0) {
        toast("İndirilecek içerik yok", "uyari");
        return;
      }
      const P = 40;
      let x0 = Infinity,
        y0 = Infinity,
        x1 = -Infinity,
        y1 = -Infinity;
      for (const { r } of kutuListe) {
        x0 = Math.min(x0, r.x - r.w / 2 - P);
        y0 = Math.min(y0, r.y - r.h / 2 - P);
        x1 = Math.max(x1, r.x + r.w / 2 + P);
        y1 = Math.max(y1, r.y + r.h / 2 + P + 30); // etiket alanı
      }
      const w = Math.ceil(x1 - x0);
      const h = Math.ceil(y1 - y0);
      const cv = document.createElement("canvas");
      cv.width = w;
      cv.height = h;
      const ctx = cv.getContext("2d");
      ctx.fillStyle = colors.tuvalZemin;
      ctx.fillRect(0, 0, w, h);
      const ofX = -x0,
        ofY = -y0;

      const ucgenNoktalar = (g) => g.ucgen.split(" ").map((p) => p.split(",").map(Number));

      // Oklar altta, kutular üstte
      for (const ok of oklar) {
        const a = ekranHarita[ok.from];
        const b = ekranHarita[ok.to];
        if (!a || !b) continue;
        const g = okYolu(a, b);
        const { x1: A, y1: B, cx1, cy1, cx2, cy2, x2, y2 } = g.k;
        ctx.strokeStyle = ok.id === secim?.id ? colors.tuvalVurgu : colors.tuvalKenar;
        ctx.lineWidth = ok.id === secim?.id ? 2.5 : 1.5;
        ctx.setLineDash(ok.id === secim?.id ? [] : [4, 4]);
        ctx.beginPath();
        ctx.moveTo(A + ofX, B + ofY);
        ctx.bezierCurveTo(cx1 + ofX, cy1 + ofY, cx2 + ofX, cy2 + ofY, x2 + ofX, y2 + ofY);
        ctx.stroke();
        ctx.setLineDash([]);
        // Ok ucu
        const [n1, n2, n3] = ucgenNoktalar(g);
        ctx.fillStyle = ok.id === secim?.id ? colors.tuvalVurgu : colors.tuvalKenar;
        ctx.beginPath();
        ctx.moveTo(n1[0] + ofX, n1[1] + ofY);
        ctx.lineTo(n2[0] + ofX, n2[1] + ofY);
        ctx.lineTo(n3[0] + ofX, n3[1] + ofY);
        ctx.closePath();
        ctx.fill();
        // Etiket
        const et = ok.soru || "soru ekle";
        ctx.font = `500 ${Math.round(13 * V.s)}px system-ui, sans-serif`;
        const tw = ctx.measureText(et).width;
        ctx.fillStyle = colors.tuvalVurguYumusak;
        const lx = g.orta.x + ofX - tw / 2 - 8;
        const ly = g.orta.y + ofY - 12;
        ctx.fillRect(lx, ly, tw + 16, 22);
        ctx.fillStyle = colors.tuvalMetin;
        ctx.fillText(et, lx + 8, ly + 15);
      }

      const yaziBoyut = sinirla(16 * V.s, 11, 22);
      for (const { k, r } of kutuListe) {
        const lx = r.x + ofX - r.w / 2;
        const ly = r.y + ofY - r.h / 2;
        const radius = Math.min(theme.radius.tuvalKutu * V.s, r.h / 2);
        // Gövde
        ctx.beginPath();
        ctx.roundRect(lx, ly, r.w, r.h, radius);
        ctx.fillStyle = colors.tuvalKutu;
        ctx.fill();
        ctx.strokeStyle = secim?.id === k.id ? colors.tuvalKenarSecili : colors.tuvalKenar;
        ctx.lineWidth = secim?.id === k.id ? 2 : 1;
        ctx.stroke();
        // Üst renk şeridi
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(lx, ly, r.w, r.h, radius);
        ctx.clip();
        ctx.fillStyle = RENG_CUBUK[k.renk] || RENG_CUBUK.bej;
        ctx.fillRect(lx, ly, r.w, 5);
        ctx.restore();
        // Metin (canlı render'daki kutuYuk mantığı: KARAKTER_SATIR karakter/satır, SATIR_YUK yükseklik)
        const satirlar = k.metin ? k.metin.match(new RegExp(`.{1,${KARAKTER_SATIR}}`, "g")) || [k.metin] : [];
        ctx.fillStyle = colors.tuvalMetin;
        ctx.font = `${Math.round(yaziBoyut)}px system-ui, sans-serif`;
        const satirYukseklik = SATIR_YUK * V.s;
        const metinYuk = satirlar.length * satirYukseklik;
        if (satirlar.length > 0) {
          let ty = ly + (r.h - metinYukseklik) / 2 + 4;
          for (const s of satirlar) {
            ctx.fillText(s, lx + 10, ty + yaziBoyut);
            ty += satirYukseklik;
          }
        } else {
          ctx.fillStyle = colors.tuvalMetinSoluk;
          ctx.font = `500 ${Math.round(13 * V.s)}px system-ui, sans-serif`;
          ctx.fillText("Yazmak için dokun", lx + 10, ly + r.h / 2);
        }
      }

      const blob = await new Promise((resolve) => cv.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("PNG oluşturulamadı");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "tuval.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast("Tuval PNG olarak indirildi");
    } catch (e) {
      toast("PNG indirilemedi", "hata");
    }
  };

  // Seçenek menüsü render
  let secenekMenuJSX = null;
  if (secenekMenu) {
    const menuX = secenekMenu.x - 100; // Menü genişliği 200, merkezle
    const menuY = secenekMenu.y - 220; // Kutunun üstüne; renk satırı eklendi, biraz yukarı
    const menüKutu = kutular.find((k) => k.id === secenekMenu.id);
    secenekMenuJSX = (
      <View
        pointerEvents="box-none"
        style={[styles.secenekMenu, { left: menuX, top: menuY }]}
      >
        <Pressable onPress={secenekDuzenle} style={styles.secenekButon}>
          <Text style={styles.secenekButonYazi}>Düzenle</Text>
        </Pressable>
        <Pressable onPress={secenekBaglanti} style={styles.secenekButon}>
          <Text style={styles.secenekButonYazi}>Ok Bağla</Text>
        </Pressable>
        <Pressable onPress={cogalt} style={styles.secenekButon}>
          <Text style={styles.secenekButonYazi}>Çoğalt</Text>
        </Pressable>
        {/* Renk değiştir satırı */}
        <View style={styles.renkSatir}>
          <View style={styles.renkNoktaKutu}>
            {Object.entries(RENG_CUBUK).map(([ad, renk]) => (
              <Pressable
                key={ad}
                onPress={() => renkDegistir(ad)}
                accessibilityLabel={`Renk: ${RENG_AD[ad]}`}
                hitSlop={8}
                style={[
                  styles.renkNokta,
                  { backgroundColor: renk },
                  menüKutu?.renk === ad && { borderWidth: 3, borderColor: colors.ikincil },
                ]}
              />
            ))}
          </View>
          <Text style={styles.renkEtiket}>
            {RENG_AD[menüKutu?.renk] || RENG_AD.bej}
          </Text>
        </View>
        {/* Geri al / ileri al (boşsa gri görünür) */}
        <View style={styles.kisaYolSatir}>
          <Pressable
            onPress={geriAl}
            disabled={gelmisRef.current.length === 0}
            hitSlop={6}
            style={styles.kisaYolButon}
          >
            <Text
              style={[
                styles.kisaYolYazi,
                gelmisRef.current.length === 0 && { color: colors.ikincilSolgun },
              ]}
            >
              ↶ Geri al
            </Text>
          </Pressable>
          <Pressable
            onPress={ilerle}
            disabled={gitmisRef.current.length === 0}
            hitSlop={6}
            style={styles.kisaYolButon}
          >
            <Text
              style={[
                styles.kisaYolYazi,
                gitmisRef.current.length === 0 && { color: colors.ikincilSolgun },
              ]}
            >
              ↷ İleri al
            </Text>
          </Pressable>
        </View>
        <Pressable onPress={secenekVazgec} style={[styles.secenekButon, styles.secenekButonSon]}>
          <Text style={styles.secenekButonYaziVazgec}>Vazgeç</Text>
        </Pressable>
        <View style={styles.secenekOk} />
      </View>
    );
  }

  useEffect(() => {
    kisaYolRef.current = { geriAl, ilerle, secimiSil, kutuEkle, vazgec };
  }, [geriAl, ilerle, secimiSil, kutuEkle, vazgec]);

  // Boş durum + şablon seçici
  let bosDurumJSX = null;
  if (bosMu) {
    bosDurumJSX = sablonAcik ? (
      <View pointerEvents="box-none" style={styles.sablonPanel}>
        {SABLOTLAR.map((s) => (
          <Pressable key={s.id} onPress={() => sablonUygula(s)} style={styles.sablonKart}>
            <Text style={styles.sablonAd}>{s.ad}</Text>
            <Text style={styles.sablonAciklama}>{s.aciklama}</Text>
          </Pressable>
        ))}
      </View>
    ) : (
      <View pointerEvents="box-none" style={styles.bosDurumKart}>
        <Text style={styles.bosBaslik}>İlk kutunu ekle</Text>
        <Text style={styles.bosMetin}>Boş alana dokun ya da şablonla başla</Text>
        <View style={styles.bosButonlar}>
          <Pressable onPress={() => setSablonAcik(true)} style={styles.bosButon}>
            <Text style={styles.bosButonYazi}>Şablon seç</Text>
          </Pressable>
          <Pressable
            onPress={kutuEkle}
            style={[styles.bosButon, { backgroundColor: colors.tuvalVurgu }]}
          >
            <Text style={[styles.bosButonYazi, { color: "#FFFFFF" }]}>Kutu ekle</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.kok, { backgroundColor: colors.zemin }]}>
      <View
        ref={kapRef}
        onLayout={onLayout}
        {...alan.panHandlers}
        style={[
          styles.tuvalKapsayici,
          { backgroundColor: colors.tuvalZemin, borderColor: colors.tuvalIzgara },
          WEB && { cursor: imlec },
        ]}
      >
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width={boyut.w} height={boyut.h}>
            {oklar.map((ok) => {
              const a = ekranHarita[ok.from];
              const b = ekranHarita[ok.to];
              if (!a || !b) return null;
              const seciliMi = secim?.id === ok.id;
              const g = okYolu(a, b, seciliMi ? 12 : 9);
              const renk = seciliMi ? colors.tuvalVurgu : colors.tuvalKenar;
              const kalinlik = seciliMi ? 2.5 : 1.5;
              return (
                <Svg key={ok.id}>
                  {/* Yumuşak bezier eğri */}
                  <Path
                    d={g.yol}
                    stroke={renk}
                    strokeWidth={kalinlik}
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={seciliMi ? undefined : "4,4"}
                  />
                  {/* Ok ucu - yumuşak üçgen */}
                  <Polygon
                    points={g.ucgen}
                    fill={renk}
                  />
                </Svg>
              );
            })}
            {/* Bağlantı modunda: kaynak kutudan imlece kesikli önizleme */}
            {baglanti && imlecNokta && (() => {
              const a = ekranHarita[baglanti];
              if (!a) return null;
              const imlecEkran = { x: imlecNokta.x * vp.s + vp.x, y: imlecNokta.y * vp.s + vp.y };
              // Kaynak kutunun imlece bakan kenarından basit düz kesikli çizgi
              const dx = imlecEkran.x - a.x;
              const dy = imlecEkran.y - a.y;
              let cx, cy;
              if (Math.abs(dx) >= Math.abs(dy)) {
                cx = dx > 0 ? a.x + a.w / 2 : a.x - a.w / 2;
                cy = a.y;
              } else {
                cx = a.x;
                cy = dy > 0 ? a.y + a.h / 2 : a.y - a.h / 2;
              }
              return (
                <Svg>
                  <Path
                    d={`M ${cx} ${cy} L ${imlecEkran.x} ${imlecEkran.y}`}
                    stroke={colors.tuvalBaglantiKenar}
                    strokeWidth={2}
                    strokeDasharray="6,5"
                    fill="none"
                    opacity={0.85}
                  />
                </Svg>
              );
            })()}
          </Svg>
        </View>

        {oklar.map((ok) => {
          const a = ekranHarita[ok.from];
          const b = ekranHarita[ok.to];
          if (!a || !b) return null;
          const g = okYolu(a, b);
          const orta = g.orta;
          const duzenleniyor = duzenle?.tip === "ok" && duzenle.id === ok.id;
          const seciliMi = secim?.id === ok.id;
          const kaynakMetin = kutular.find((k) => k.id === ok.from)?.metin?.trim() || "boş kutu";
          const hedefMetin = kutular.find((k) => k.id === ok.to)?.metin?.trim() || "boş kutu";
          return (
            <View
              key={ok.id}
              pointerEvents={duzenleniyor ? "auto" : "none"}
              accessibilityRole="img"
              accessibilityLabel={`${kaynakMetin} → ${hedefMetin} bağlantısı${ok.soru ? `: ${ok.soru}` : ""}`}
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
                  style={[
                    styles.okGirdi,
                    GIRDI_TEMIZ,
                    {
                      backgroundColor: colors.tuvalKutu,
                      borderColor: colors.tuvalKenar,
                      color: colors.tuvalMetin,
                      borderWidth: 1,
                    },
                  ]}
                />
              ) : (
                <Text
                  numberOfLines={2}
                  style={[
                    styles.okEtiketYazi,
                    !ok.soru && { color: colors.tuvalMetinSoluk },
                    seciliMi && { color: colors.tuvalVurgu, fontWeight: "700" },
                    {
                      color: colors.tuvalMetin,
                      backgroundColor: colors.tuvalVurguYumusak,
                    },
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

        {secenekMenuJSX}

        {bosDurumJSX}

        {WEB && (
          <Pressable
            onPress={pngIndir}
            accessibilityLabel="Tuvali PNG olarak indir"
            hitSlop={8}
            style={[
              styles.disaAktarButon,
              { backgroundColor: colors.tuvalKutu, borderColor: colors.tuvalKenar, borderWidth: 1 },
            ]}
          >
            <Text style={[styles.disaAktarYazi, { color: colors.tuvalMetin }]}>PNG</Text>
          </Pressable>
        )}

        <Pressable
          onPress={kutuEkle}
          accessibilityLabel="Yeni kutu ekle"
          accessibilityHint="Tuvalin ortasına yeni bir kutu ekler"
          hitSlop={8}
          style={[styles.fab, { backgroundColor: colors.tuvalVurgu, ...theme.shadows.orta }]}
        >
          <Text style={styles.fabYazi}>+</Text>
        </Pressable>

        <View style={styles.olcekKontrol}>
          <Pressable
            onPress={() => yakinlastir(0.8)}
            hitSlop={6}
            style={[
              styles.olcekButon,
              { backgroundColor: colors.tuvalKutu, borderColor: colors.tuvalKenar, borderWidth: 1 },
            ]}
          >
            <Text style={[styles.olcekYazi, { color: colors.tuvalMetin }]}>−</Text>
          </Pressable>
          <Pressable
            onPress={() => setVp(BASLANGIC_VP)}
            hitSlop={6}
            style={[
              styles.olcekButon,
              { backgroundColor: colors.tuvalKutu, borderColor: colors.tuvalKenar, borderWidth: 1 },
            ]}
          >
            <Text style={[styles.olcekYaziKucuk, { color: colors.tuvalMetin }]}>{Math.round(vp.s * 100)}%</Text>
          </Pressable>
          <Pressable
            onPress={() => yakinlastir(1.25)}
            hitSlop={6}
            style={[
              styles.olcekButon,
              { backgroundColor: colors.tuvalKutu, borderColor: colors.tuvalKenar, borderWidth: 1 },
            ]}
          >
            <Text style={[styles.olcekYazi, { color: colors.tuvalMetin }]}>+</Text>
          </Pressable>
        </View>

        <TuvalPomodoro baslangic={aktifBaslangic} />
      </View>

      <View style={[styles.altBar, { backgroundColor: colors.tuvalKutu, borderColor: colors.tuvalKenar, borderWidth: 1 }]}>{altBarIcerik}</View>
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
    // Renkler inline style'da veriliyor (colors.tuvalKutu, colors.tuvalKenar vb.)
  },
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

  okEtiket: {
    position: "absolute",
    width: OK_ETIKET_W,
    alignItems: "center",
    justifyContent: "center",
  },
  okEtiketYazi: {
    fontFamily: theme.fonts.yari,
    fontSize: 13,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: "hidden",
    textAlign: "center",
    borderWidth: 1,
  },
  okGirdi: {
    fontFamily: theme.fonts.yari,
    fontSize: 13,
    textAlign: "center",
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
    borderRadius: theme.radius.yuvarlak,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  kabulYazi: { fontFamily: theme.fonts.kalin, fontSize: 13, color: "#FFFFFF" },
  reddetButon: {
    borderRadius: theme.radius.yuvarlak,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
  },
  reddetYazi: { fontFamily: theme.fonts.yari, fontSize: 13 },

  olcekKontrol: {
    position: "absolute",
    right: theme.spacing.md,
    bottom: theme.spacing.md,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: theme.radius.yuvarlak,
    overflow: "hidden",
    zIndex: 40,
  },
  olcekButon: { paddingVertical: 8, paddingHorizontal: 14, minWidth: 44 },
  olcekYazi: { fontFamily: theme.fonts.kalin, fontSize: 18, textAlign: "center" },
  olcekYaziKucuk: { fontFamily: theme.fonts.yari, fontSize: 12, textAlign: "center" },

  altBar: {
    marginTop: theme.spacing.md,
    height: 56,
    borderRadius: theme.radius.yuvarlak,
    paddingHorizontal: theme.spacing.md,
    justifyContent: "center",
    borderWidth: 1,
  },
  barSatir: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  barButon: {
    borderRadius: theme.radius.yuvarlak,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  barButonYazi: { fontFamily: theme.fonts.yari, fontSize: 13 },
  barSilAlan: { paddingHorizontal: 8, paddingVertical: 6 },
  barSil: { fontFamily: theme.fonts.yari, fontSize: 14, color: theme.colors.vurguCoral },
  ipucu: {
    fontFamily: theme.fonts.normal,
    fontSize: 13,
    textAlign: "center",
  },

  // Menü içi yardımcı satırlar
  renkSatir: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    paddingHorizontal: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.sinir,
  },
  renkNoktaKutu: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  renkNokta: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  renkEtiket: {
    fontFamily: theme.fonts.normal,
    fontSize: 12,
    color: theme.colors.ikincilSolgun,
  },
  kisaYolSatir: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    paddingHorizontal: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.sinir,
  },
  kisaYolButon: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: theme.radius.kucuk,
  },
  kisaYolYazi: {
    fontFamily: theme.fonts.yari,
    fontSize: 13,
    color: theme.colors.ikincil,
  },

  // Boş durum + şablon paneli
  bosDurumKart: {
    position: "absolute",
    alignSelf: "center",
    left: 0,
    right: 0,
    top: "42%",
    alignItems: "center",
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    paddingVertical: theme.spacing.xl,
    paddingHorizontal: theme.spacing.xl,
    gap: 6,
    ...theme.shadows.orta,
    zIndex: 10,
  },
  bosBaslik: {
    fontFamily: theme.fonts.kalin,
    fontSize: 18,
    color: theme.colors.ikincil,
    textAlign: "center",
  },
  bosMetin: {
    fontFamily: theme.fonts.normal,
    fontSize: 14,
    color: theme.colors.ikincilYumusak,
    textAlign: "center",
    marginBottom: theme.spacing.sm,
  },
  bosButonlar: {
    flexDirection: "row",
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  bosButon: {
    borderRadius: theme.radius.yuvarlak,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    backgroundColor: theme.colors.kart,
  },
  bosButonYazi: { fontFamily: theme.fonts.yari, fontSize: 13 },

  sablonPanel: {
    position: "absolute",
    left: "50%",
    top: "36%",
    width: 320,
    marginLeft: -160,
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
    ...theme.shadows.buyuk,
    zIndex: 10,
  },
  sablonKart: {
    borderRadius: theme.radius.buton,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    padding: theme.spacing.md,
    gap: 4,
  },
  sablonAd: { fontFamily: theme.fonts.kalin, fontSize: 14, color: theme.colors.ikincil },
  sablonAciklama: { fontFamily: theme.fonts.normal, fontSize: 12, color: theme.colors.ikincilYumusak },

  // FAB + PNG indirme
  fab: {
    position: "absolute",
    right: theme.spacing.md,
    bottom: 76,
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 40,
  },
  fabYazi: { fontFamily: theme.fonts.kalin, fontSize: 28, color: "#FFFFFF", lineHeight: 28 },
  disaAktarButon: {
    position: "absolute",
    right: theme.spacing.md,
    bottom: 140,
    borderRadius: theme.radius.yuvarlak,
    paddingVertical: 8,
    paddingHorizontal: 14,
    zIndex: 40,
  },
  disaAktarYazi: { fontFamily: theme.fonts.kalin, fontSize: 13, letterSpacing: 0.5 },

  // Seçenek menüsü stilleri
  secenekMenu: {
    position: "absolute",
    width: 200,
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.kart,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    ...theme.shadows.buyuk,
    zIndex: 50,
    overflow: "hidden",
  },
  secenekButon: {
    paddingVertical: 12,
    paddingHorizontal: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.sinir,
  },
  secenekButonSon: {
    borderBottomWidth: 0,
  },
  secenekButonYazi: {
    fontFamily: theme.fonts.yari,
    fontSize: 14,
    color: theme.colors.ikincil,
  },
  secenekButonYaziVazgec: {
    fontFamily: theme.fonts.yari,
    fontSize: 14,
    color: theme.colors.hata,
  },
  secenekOk: {
    position: "absolute",
    bottom: -6,
    left: "50%",
    marginLeft: -6,
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 6,
    borderStyle: "solid",
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: theme.colors.kart,
    borderBottomWidth: 0,
  },
});