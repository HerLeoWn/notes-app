import { useCallback, useEffect, useRef, useState } from "react";

// Tuval ve başlık kayıtları bu tek mekanizmayı kullanır, durum da tek yerden gelir
export function useKaydet(kaydetFn, gecikme = 700) {
  const [durum, setDurum] = useState("hazir");
  const zamanlayici = useRef(null);
  const fnRef = useRef(kaydetFn);

  useEffect(() => {
    fnRef.current = kaydetFn;
  }, [kaydetFn]);

  useEffect(() => () => clearTimeout(zamanlayici.current), []);

  // Asıl kayıt işi. Başarı ya da hata durumunu günceller.
  const islem = useCallback(async (fn) => {
    setDurum("kaydediliyor");
    try {
      await fn();
      setDurum("kaydedildi");
      return true;
    } catch {
      setDurum("hata");
      return false;
    }
  }, []);

  // Otomatik kayıt: değişiklikten sonra gecikme kadar bekler
  const planla = useCallback(
    (veri) => {
      setDurum("bekliyor");
      clearTimeout(zamanlayici.current);
      zamanlayici.current = setTimeout(() => {
        islem(() => fnRef.current(veri));
      }, gecikme);
    },
    [gecikme, islem]
  );

  // Elle kayıt: bekleyen otomatik kaydı iptal eder
  const elle = useCallback(
    (veri) => {
      clearTimeout(zamanlayici.current);
      return islem(() => fnRef.current(veri));
    },
    [islem]
  );

  return { durum, planla, elle, islem };
}