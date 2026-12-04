import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/services/api";
import { useToast } from "@/shared/toast/ToastContext";
import { durumHesapla } from "./pomodoro";

const BOS = {
  oda: null,
  katilimcilar: [],
  benimKatildim: false,
  kisisel: null,
  bekleyenPanel: null,
};

export function useCalisma(benimId) {
  const toast = useToast();
  const [durum, setDurum] = useState(BOS);
  const [panelOdaId, setPanelOdaId] = useState(null);
  const [simdi, setSimdi] = useState(Date.now());
  const [molaKapali, setMolaKapali] = useState(null);
  const onceki = useRef(BOS);
  const ilk = useRef(true);
  const fazRef = useRef(null);

  const yenile = useCallback(async () => {
    if (!benimId) return;
    try {
      const yeni = await api.calismaAktif();
      const eski = onceki.current;

      if (!ilk.current && yeni.oda) {
        if (!eski.oda || eski.oda.id !== yeni.oda.id) {
          if (yeni.oda.baslatan_id !== benimId) {
            toast(`${yeni.oda.baslatan_ad} birlikte çalışmayı başlattı`);
          }
        } else {
          for (const k of yeni.katilimcilar) {
            if (k.kullanici_id === benimId) continue;
            const ex = eski.katilimcilar.find((x) => x.kullanici_id === k.kullanici_id);
            if (!ex) toast(`${k.ad} birlikte çalışmaya katıldı`);
            else if (!ex.bitirdi && k.bitirdi) toast(`${k.ad} çalışmasını tamamladı`);
          }
        }
      }

      ilk.current = false;
      onceki.current = yeni;
      setDurum(yeni);
      if (yeni.bekleyenPanel) setPanelOdaId((p) => p ?? yeni.bekleyenPanel);
    } catch {
      // Bağlantı yoksa bir sonraki yoklamada tekrar denenir
    }
  }, [benimId, toast]);

  useEffect(() => {
    yenile();
    const t = setInterval(yenile, 15000);
    return () => clearInterval(t);
  }, [yenile]);

  useEffect(() => {
    const t = setInterval(() => setSimdi(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const benimBitirdi = !!durum.katilimcilar.find((k) => k.kullanici_id === benimId)?.bitirdi;

  // Hangi zamanlayıcının takip edileceği. Ortak odada katılıp bitirmediysen ya da kişisel çalışmadaysan.
  let kaynak = null;
  if (durum.oda && durum.benimKatildim && !benimBitirdi) {
    kaynak = { anahtar: `oda:${durum.oda.id}`, baslangic: durum.oda.baslangic };
  } else if (durum.kisisel) {
    kaynak = { anahtar: `kisisel:${durum.kisisel.id}`, baslangic: durum.kisisel.baslangic };
  }
  const kaynakAnahtar = kaynak?.anahtar ?? null;
  const kaynakBaslangic = kaynak?.baslangic ?? null;

  // Ders ve mola geçişlerinde bildirim. Ortak odada herkes aynı başlangıçtan hesaplar, herkes aynı anda uyarılır.
  useEffect(() => {
    if (!kaynakAnahtar) {
      fazRef.current = null;
      return;
    }
    const f = durumHesapla(kaynakBaslangic, simdi);
    const anahtar = `${kaynakAnahtar}:${f.faz}`;
    if (fazRef.current === null) {
      fazRef.current = anahtar;
      return;
    }
    if (fazRef.current !== anahtar) {
      fazRef.current = anahtar;
      toast(f.mola ? "Ders bitti. 5 dakika mola zamanı." : "Mola bitti. 25 dakika ders zamanı.");
    }
  }, [simdi, kaynakAnahtar, kaynakBaslangic, toast]);

  // Mola/Çalışma perdesi: her fazda görünür (kullanıcı kapatmadıysa)
  let molaVeri = null;
  if (kaynakAnahtar) {
    const f = durumHesapla(kaynakBaslangic, simdi);
    const anahtar = `${kaynakAnahtar}:${f.faz}`;
    // Hem mola hem çalışma fazında perdesi göster (eğer kullanıcı kapatmadıysa)
    if (molaKapali !== anahtar) {
      molaVeri = { kalan: f.kalan, anahtar, faz: f.mola ? "mola" : "calisma" };
    }
  }
  const molaKapat = () => setMolaKapali(molaVeri?.anahtar ?? null);

  const baslat = async () => {
    try {
      await api.calismaBaslat();
      toast("Birlikte çalışma başladı");
    } catch (e) {
      toast(e.message, "hata");
    }
    yenile();
  };

  const katil = async () => {
    try {
      await api.calismaKatil();
      toast("Birlikte çalışmaya katıldın");
    } catch (e) {
      toast(e.message, "hata");
    }
    yenile();
  };

  const kisiselBaslat = async () => {
    try {
      await api.calismaKisiselBaslat();
      toast("Kişisel çalışma başladı");
    } catch (e) {
      toast(e.message, "hata");
    }
    yenile();
  };

  const bitir = async () => {
    try {
      const sonuc = await api.calismaBitir();
      toast(sonuc.kisisel ? "Kişisel çalışman kaydedildi" : "Çalışman kaydedildi");
      if (!sonuc.kisisel) setPanelOdaId(sonuc.odaId);
    } catch (e) {
      toast(e.message, "hata");
    }
    yenile();
  };

  const panelKapat = async (hazir) => {
    if (hazir && panelOdaId) await api.calismaPanelGordu(panelOdaId).catch(() => {});
    setPanelOdaId(null);
    yenile();
  };

  return {
    durum,
    benimBitirdi,
    panelOdaId,
    molaVeri,
    molaKapat,
    baslat,
    katil,
    bitir,
    kisiselBaslat,
    panelKapat,
  };
}