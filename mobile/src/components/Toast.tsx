// Toast sukses global (Figma: "Sign Up · State · Toast akun dibuat (di Beranda)").
// Pakai: showToast("Akun berhasil dibuat.") dari mana saja; <ToastHost /> dirender sekali di root layout.
import { Image } from "expo-image";
import { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fonts } from "@/theme";

const check = require("../../assets/auth/centang.svg");

type Listener = (message: string) => void;
const listeners = new Set<Listener>();

export function showToast(message: string) {
  listeners.forEach((l) => l(message));
}

export function ToastHost() {
  const insets = useSafeAreaInsets();
  const [message, setMessage] = useState<string | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const listener: Listener = (m) => {
      setMessage(m);
      clearTimeout(timer);
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
      timer = setTimeout(() => {
        Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => setMessage(null));
      }, 3000);
    };
    listeners.add(listener);
    return () => { listeners.delete(listener); clearTimeout(timer); };
  }, [opacity]);

  if (!message) return null;
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.toast, { top: insets.top + 8, opacity, transform: [{ translateY: opacity.interpolate({ inputRange: [0, 1], outputRange: [-12, 0] }) }] }]}
    >
      <Image source={check} style={{ width: 20, height: 20 }} />
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: "absolute", left: 16, right: 16, zIndex: 200, elevation: 8,
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: "#F2F9F2", borderWidth: 1, borderColor: "#A9CFAE", borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 14,
    shadowColor: "#291A0D", shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
  },
  text: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: "#1D672F" },
});
