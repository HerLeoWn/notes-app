import { useEffect } from "react";
import { Slot, router, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View, ActivityIndicator } from "react-native";
import {
  useFonts,
  Nunito_400Regular,
  Nunito_700Bold,
  Nunito_800ExtraBold,
} from "@expo-google-fonts/nunito";
import { ArchivoBlack_400Regular } from "@expo-google-fonts/archivo-black";
import { theme } from "@/theme";
import { KullaniciProvider, useKullanici } from "@/shared/kullanici/KullaniciContext";
import { ToastProvider } from "@/shared/toast/ToastContext";
import OnayModal from "@/shared/components/OnayModal";
import OdakEriti from "@/shared/eri/OdakEriti";
import { CalismaProvider, useCalismaCtx } from "@/features/calisma/CalismaContext";
import UstMenu from "@/shared/components/UstMenu";
import OzetPaneli from "@/features/calisma/components/OzetPaneli";
import MolaPerdesi from "@/features/calisma/components/MolaPerdesi";
import { pushKaydet } from "@/shared/push/pushKaydet";
import GeciciKarsilama from "@/shared/components/GeciciKarsilama";

function Yukleniyor() {
  return (
    <View style={{ flex: 1, justifyContent: "center", backgroundColor: theme.colors.zemin }}>
      <ActivityIndicator color={theme.colors.vurgu} />
    </View>
  );
}

function Kabuk() {
  const { kullanici, yukleniyor } = useKullanici();
  const calisma = useCalismaCtx();
  const ilkSegment = useSegments()[0];

  useEffect(() => {
    if (yukleniyor) return;
    const girisEkrani = ilkSegment === "giris";
    if (!kullanici && !girisEkrani) router.replace("/giris");
    if (kullanici && girisEkrani) router.replace("/");
  }, [kullanici, yukleniyor, ilkSegment]);

  useEffect(() => {
    if (kullanici) pushKaydet().catch(() => {});
  }, [kullanici?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (yukleniyor) return <Yukleniyor />;

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.zemin }} className="rnw-focus-eri">
      <UstMenu />
      <View style={{ flex: 1 }}>
        <Slot />
      </View>
      <OnayModal />
      {kullanici && calisma?.panelOdaId && (
        <OzetPaneli odaId={calisma.panelOdaId} onKapat={calisma.panelKapat} />
      )}
      {kullanici && calisma?.molaVeri && (
        <MolaPerdesi kalan={calisma.molaVeri.kalan} onKapat={calisma.molaKapat} />
      )}
      {/* Geçici şifreyle oturulan hesaplarda bir kez gösterilen karşılama ekranı */}
      {kullanici?.gecici === true && <GeciciKarsilama />}
    </View>
  );
}

export default function RootLayout() {
  const [fontlarHazir] = useFonts({
    Nunito_400Regular,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    ArchivoBlack_400Regular,
  });

  if (!fontlarHazir) return <Yukleniyor />;

  return (
    <KullaniciProvider>
      <ToastProvider>
        <CalismaProvider>
          <StatusBar style="dark" />
          <OdakEriti />
          <Kabuk />
        </CalismaProvider>
      </ToastProvider>
    </KullaniciProvider>
  );
}