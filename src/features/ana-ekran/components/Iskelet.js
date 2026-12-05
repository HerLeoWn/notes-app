import { useEffect, useRef } from "react";
import { View, Animated, Easing, Platform, StyleSheet } from "react-native";
import { theme } from "@/theme";

const yerel = Platform.OS !== "web";

// Veri çekilirken gösterilen, hafifçe puls eden gri yer tutucu kartlar.
export default function Iskelet({ satirSayisi = 3 }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const sek = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, {
          toValue: 1,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: yerel,
        }),
        Animated.timing(anim, {
          toValue: 0,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: yerel,
        }),
      ])
    );
    sek.start();
    return () => sek.stop();
  }, [anim]);

  const opak = anim.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] });

  return (
    <Animated.View style={[styles.kapsayici, { opacity: opak }]}>
      {Array.from({ length: satirSayisi }).map((_, i) => (
        <View key={i} style={styles.kart}>
          <View style={styles.onay} />
          <View style={styles.cubuk} />
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  kapsayici: { gap: theme.spacing.sm, marginTop: theme.spacing.sm },
  kart: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.kart,
    borderRadius: theme.radius.buton,
    borderWidth: 1,
    borderColor: theme.colors.sinir,
    padding: theme.spacing.md,
  },
  onay: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: theme.colors.zeminAlt,
  },
  cubuk: {
    flex: 1,
    height: 14,
    borderRadius: theme.radius.kucuk,
    backgroundColor: theme.colors.zeminAlt,
  },
});
