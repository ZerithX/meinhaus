import { Tabs } from "expo-router";
import { TabBar } from "@/components/TabBar";
import { fonts, palette } from "@/theme";

// 5 menu pembeli sesuai IA: Beranda, Jelajahi, Desainin, Pesanan, Profil.
export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: palette.bg },
        headerTitleStyle: { fontFamily: fonts.semibold, color: palette.ink },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: palette.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Beranda", headerShown: false }} />
      <Tabs.Screen name="jelajahi" options={{ title: "Jelajahi", headerShown: false }} />
      <Tabs.Screen name="desainin" options={{ title: "Desainin" }} />
      <Tabs.Screen name="orders" options={{ title: "Pesanan", headerShown: false }} />
      <Tabs.Screen name="profile" options={{ title: "Profil", headerShown: false }} />
    </Tabs>
  );
}
