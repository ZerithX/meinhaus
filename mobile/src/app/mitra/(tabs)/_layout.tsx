import { Tabs } from "expo-router";
import { MitraTabBar } from "@/components/MitraTabBar";
import { fonts, palette } from "@/theme";

// Mode Mitra: 3 menu sesuai IA (Pesanan, Chat, Akun) — Figma C1.
export default function MitraTabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <MitraTabBar {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: palette.bg },
        headerTitleStyle: { fontFamily: fonts.semibold, color: palette.ink },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: palette.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Pesanan", headerShown: false }} />
      <Tabs.Screen name="chat" options={{ title: "Chat", headerShown: false }} />
      <Tabs.Screen name="akun" options={{ title: "Akun", headerShown: false }} />
    </Tabs>
  );
}
