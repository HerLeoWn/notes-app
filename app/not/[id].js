import { useEffect } from "react";
import { View, ActivityIndicator } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { theme } from "@/theme";

export default function NotDetay() {
  const { id } = useLocalSearchParams();

  useEffect(() => {
    router.replace(`/tuval/${id}`);
  }, [id]);

  return (
    <View style={{ flex: 1, justifyContent: "center", backgroundColor: theme.colors.zemin }}>
      <ActivityIndicator color={theme.colors.vurgu} />
    </View>
  );
}