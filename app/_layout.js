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
import { theme } from "@/theme";
import { KullaniciProvider, useKullanici } from "@/shared/kullanici/KullaniciContext";

function Kabuk() {
  const { kullanici, yukleniyor } = useKullanici();
  const ilkSegment = useSegments()[0];

  // Giriş yoksa giriş ekranına, giriş varsa ana ekrana yönlendir
  useEffect(() => {
    if (yukleniyor) return;
    const girisEkrani = ilkSegment === "giris";
    if (!kullanici && !girisEkrani) router.replace("/giris");
    if (kullanici && girisEkrani) router.replace("/");
  }, [kullanici, yukleniyor, ilkSegment]);

  if (yukleniyor) {
    return (
      <View style={{ flex: 1, justifyContent: "center", backgroundColor: theme.colors.zemin }}>
        <ActivityIndicator color={theme.colors.vurgu} />
      </View>
    );
  }

  // Slot: eşleşen sayfayı provider'ın içinde çizer
  return <Slot />;
}

export default function RootLayout() {
  const [fontlarHazir] = useFonts({ Nunito_400Regular, Nunito_700Bold, Nunito_800ExtraBold });

  if (!fontlarHazir) {
    return (
      <View style={{ flex: 1, justifyContent: "center", backgroundColor: theme.colors.zemin }}>
        <ActivityIndicator color={theme.colors.vurgu} />
      </View>
    );
  }

  return (
    <KullaniciProvider>
      <StatusBar style="dark" />
      <Kabuk />
    </KullaniciProvider>
  );
}