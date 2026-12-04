import { createContext, useContext } from "react";
import { useKullanici } from "@/shared/kullanici/KullaniciContext";
import { useCalisma } from "@/features/calisma/useCalisma";

const CalismaCtx = createContext(null);

export function CalismaProvider({ children }) {
  const { kullanici } = useKullanici();
  const calisma = useCalisma(kullanici?.id);
  return <CalismaCtx.Provider value={calisma}>{children}</CalismaCtx.Provider>;
}

export function useCalismaCtx() {
  return useContext(CalismaCtx);
}