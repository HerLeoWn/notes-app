import { Pressable, Text, StyleSheet } from "react-native";
import { theme } from "@/theme";

export default function NotEkleButonu({ onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.buton, pressed && styles.basili]}
    >
      <Text style={styles.yazi}>Notlarıma git →</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  buton: {
    marginTop: theme.spacing.lg,
    backgroundColor: theme.colors.vurgu,
    borderRadius: theme.radius.buton,
    paddingVertical: 16,
    alignItems: "center",
    shadowColor: theme.colors.vurgu,
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  basili: { transform: [{ scale: 0.98 }] },
  yazi: {
    fontFamily: theme.fonts.kalin,
    fontSize: 16,
    color: "#FFFFFF",
  },
});