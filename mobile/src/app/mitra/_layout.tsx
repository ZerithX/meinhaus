import { Stack } from "expo-router";
import { palette } from "@/theme";

// Mode Mitra: tab (Pesanan/Chat/Akun) + layar detail di luar tab, seperti app pembeli.
export default function MitraLayout() {
  return (
    <Stack screenOptions={{ contentStyle: { backgroundColor: palette.bg } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="pesanan" options={{ headerShown: false }} />
      <Stack.Screen name="chat/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="order/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="order/[id]/harga" options={{ headerShown: false }} />
      <Stack.Screen name="order/[id]/progres" options={{ headerShown: false }} />
    </Stack>
  );
}
