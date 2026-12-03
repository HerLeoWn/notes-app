import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Animated, Platform, StyleSheet, Text, View } from "react-native";
import { theme } from "@/theme";

const ToastContext = createContext(null);
const surucu = Platform.OS !== "web";

export function ToastProvider({ children }) {
  const [mesaj, setMesaj] = useState(null);
  const opaklik = useRef(new Animated.Value(0)).current;
  const zamanlayici = useRef(null);

  const goster = useCallback(
    (metin, tip = "basari") => {
      clearTimeout(zamanlayici.current);
      setMesaj({ metin, tip });
      Animated.timing(opaklik, { toValue: 1, duration: 200, useNativeDriver: surucu }).start();
      zamanlayici.current = setTimeout(() => {
        Animated.timing(opaklik, { toValue: 0, duration: 250, useNativeDriver: surucu }).start(
          () => setMesaj(null)
        );
      }, 2400);
    },
    [opaklik]
  );

  return (
    <ToastContext.Provider value={goster}>
      {children}
      {mesaj && (
        <View pointerEvents="none" style={styles.kapsayici}>
          <Animated.View
            style={[
              styles.kutu,
              { opacity: opaklik, backgroundColor: mesaj.tip === "hata" ? "#D9423A" : theme.colors.ikincil },
            ]}
          >
            <Text style={styles.yazi}>{mesaj.metin}</Text>
          </Animated.View>
        </View>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

const styles = StyleSheet.create({
  kapsayici: { position: "absolute", left: 0, right: 0, bottom: 36, alignItems: "center" },
  kutu: {
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
    maxWidth: 420,
  },
  yazi: { fontFamily: theme.fonts.yari, fontSize: 15, color: "#FFFFFF", textAlign: "center" },
});