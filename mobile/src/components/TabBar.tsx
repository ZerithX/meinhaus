import type { BottomTabBarProps } from "expo-router/tabs";
import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fonts, palette } from "@/theme";

// Ikon per tab. Beranda & Jelajahi punya varian aktif (terisi) dan tidak aktif (garis) di Figma.
const ICONS: Record<string, number> = {
  index: require("../../assets/beranda/icons/nav-beranda-outline.svg"),
  jelajahi: require("../../assets/beranda/icons/nav-jelajahi.svg"),
  desainin: require("../../assets/beranda/icons/nav-desainin.svg"),
  orders: require("../../assets/beranda/icons/nav-pesanan.svg"),
  profile: require("../../assets/beranda/icons/nav-profil.svg"),
};

const ACTIVE_ICONS: Record<string, number> = {
  index: require("../../assets/beranda/icons/nav-beranda.svg"),
  jelajahi: require("../../assets/beranda/icons/nav-jelajahi-aktif.svg"),
};

export const TAB_BAR_HEIGHT = 64;

/** Navigation bar melayang berbentuk pil (Figma: "Navigation Bar"). */
export function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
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
            <Image source={(focused && ACTIVE_ICONS[route.name]) || ICONS[route.name]} style={styles.icon} contentFit="contain" tintColor={color} />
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
    height: TAB_BAR_HEIGHT,
    borderRadius: 32,
    paddingHorizontal: 8,
    backgroundColor: palette.primary,
    flexDirection: "row",
    alignItems: "center",
  },
  item: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 6,
    paddingVertical: 3,
    gap: 2,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
  },
  itemActive: { backgroundColor: palette.onPrimary },
  icon: { width: 22, height: 22 },
  label: { fontSize: 11 },
});
