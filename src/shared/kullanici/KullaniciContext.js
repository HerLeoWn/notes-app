import { createContext, useCallback, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { api, oturumAyarla, oturumSuzDinle } from "@/services/api";

const KullaniciContext = createContext(null);
const ANAHTAR = "notes.oturum";

export function KullaniciProvider({ children }) {
  const [kullanici, setKullanici] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(true);

  // Sadece cihazdaki oturumu temizler, sunucuya istek atmaz
  const oturumuTemizle = useCallback(async () => {
    oturumAyarla(null);
    await AsyncStorage.removeItem(ANAHTAR);
    setKullanici(null);
  }, []);

  const oturumuKaydet = useCallback(async ({ token, kullanici: k }) => {
    oturumAyarla(token);
    await AsyncStorage.setItem(ANAHTAR, JSON.stringify({ token }));
    setKullanici(k);
  }, []);

  // Açılışta kayıtlı token sunucuda doğrulanır
  useEffect(() => {
    (async () => {
      try {
        const veri = await AsyncStorage.getItem(ANAHTAR);
        if (veri) {
          const { token } = JSON.parse(veri);
          oturumAyarla(token);
          const k = await api.ben();
          setKullanici(k);
        }
      } catch {
        await oturumuTemizle();
      } finally {
        setYukleniyor(false);
      }
    })();
  }, [oturumuTemizle]);

  // Sunucu oturumu geçersiz bulursa cihazdan da çıkar
  useEffect(() => {
    oturumSuzDinle(() => oturumuTemizle());
  }, [oturumuTemizle]);

  const girisYap = useCallback(
    async (ad, sifre) => oturumuKaydet(await api.giris(ad, sifre)),
    [oturumuKaydet]
  );

  const kayitOl = useCallback(
    async (ad, sifre) => oturumuKaydet(await api.kayit(ad, sifre)),
    [oturumuKaydet]
  );

  // Şifre yenilendiğinde cihazdaki gecici işareti de düşer, karşılama ekranı kapanır
  const sifreDegistir = useCallback(
    async (eskisifre, yenisifre) => {
      await api.sifreDegistir(eskisifre, yenisifre);
      setKullanici((k) => (k ? { ...k, gecici: false } : k));
    },
    []
  );

  // Önce sunucudaki oturumu kapatır, sonra cihazdan siler
  const cikisYap = useCallback(async () => {
    await api.cikis().catch(() => {});
    await oturumuTemizle();
  }, [oturumuTemizle]);

  return (
    <KullaniciContext.Provider value={{ kullanici, yukleniyor, girisYap, kayitOl, sifreDegistir, cikisYap }}>
      {children}
    </KullaniciContext.Provider>
  );
}

export function useKullanici() {
  const baglam = useContext(KullaniciContext);
  if (!baglam) {
    throw new Error("useKullanici, KullaniciProvider dışında kullanıldı. app/_layout.js dosyasını kontrol et.");
  }
  return baglam;
}