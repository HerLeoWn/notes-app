import { createContext, useCallback, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { api, aktifKullaniciAyarla, oturumSuzDinle } from "@/services/api";

const KullaniciContext = createContext(null);
const ANAHTAR = "notes.kullanici";

export function KullaniciProvider({ children }) {
  const [kullanici, setKullanici] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(true);

  const cikisYap = useCallback(async () => {
    aktifKullaniciAyarla(null);
    await AsyncStorage.removeItem(ANAHTAR);
    setKullanici(null);
  }, []);

  // Cihazda kayıtlı giriş varsa hatırla
  useEffect(() => {
    AsyncStorage.getItem(ANAHTAR)
      .then((veri) => {
        if (veri) {
          const k = JSON.parse(veri);
          aktifKullaniciAyarla(k.id);
          setKullanici(k);
        }
      })
      .finally(() => setYukleniyor(false));
  }, []);

  // Sunucu oturumu geçersiz bulursa otomatik çıkış yap
  useEffect(() => {
    oturumSuzDinle(() => cikisYap());
  }, [cikisYap]);

  const girisYap = useCallback(async (ad) => {
    const k = await api.kullaniciGiris(ad);
    aktifKullaniciAyarla(k.id);
    await AsyncStorage.setItem(ANAHTAR, JSON.stringify(k));
    setKullanici(k);
    return k;
  }, []);

  return (
    <KullaniciContext.Provider value={{ kullanici, yukleniyor, girisYap, cikisYap }}>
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