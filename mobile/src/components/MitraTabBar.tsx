import type { BottomTabBarProps } from "expo-router/tabs";
import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fonts, palette } from "@/theme";

// Mode Mitra: 3 menu (Pesanan, Chat, Akun) sesuai Figma C1 — navigasi pil cokelat yang sama.
const ICONS: Record<string, number> = {
  index: require("../../assets/beranda/icons/nav-pesanan.svg"),
  chat: require("../../assets/beranda/icons/nav-profil.svg"),
  akun: require("../../assets/beranda/icons/nav-profil.svg"),
};
const FALLBACK_ICON = require("../../assets/beranda/icons/nav-pesanan.svg");

export const MITRA_TAB_BAR_HEIGHT = 64;

export function MitraTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { bottom: Math.max(insets.bottom, 12) + 12 }]}>
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const { options } = descriptors[route.key];
        const label = typeof options.title === "string" ? options.title : route.name;
        const color = focused ? palette.primary : palette.onPrimaryMuted;

        const onPress = () => {
          const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        };

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            style={[styles.item, focused && styles.itemActive]}
          >
            <Image source={ICONS[route.name] ?? FALLBACK_ICON} style={styles.icon} contentFit="contain" tintColor={color} />
            <Text style={[styles.label, { color, fontFamily: focused ? fonts.semibold : fonts.regular }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 16,
    right: 16,
    height: MITRA_TAB_BAR_HEIGHT,
    borderRadius: 32,
    paddingHorizontal: 8,
    backgroundColor: palette.primary,
    flexDirection: "row",
    alignItems: "center",
  },
  item: { flex: 1, minHeight: 44, paddingHorizontal: 6, paddingVertical: 3, gap: 2, alignItems: "center", justifyContent: "center", borderRadius: 999 },
  itemActive: { backgroundColor: palette.onPrimary },
  icon: { width: 22, height: 22 },
  label: { fontSize: 11 },
});
