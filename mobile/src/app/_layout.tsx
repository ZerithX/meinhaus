import {
  Mulish_400Regular, Mulish_500Medium, Mulish_600SemiBold, Mulish_700Bold, useFonts,
} from "@expo-google-fonts/mulish";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ToastHost } from "@/components/Toast";
import { useSession } from "@/features/auth/useSession";
import { useMyRole } from "@/features/mitra/useArtisanProfile";
import { AnimatedSplash } from "@/features/onboarding/AnimatedSplash";
import { hasSeenOnboarding } from "@/features/onboarding/storage";
import { queryClient } from "@/lib/queryClient";
import { fonts, palette } from "@/theme";

// Tahan splash native sampai font siap; lalu diganti splash beranimasi (JS).
SplashScreen.preventAutoHideAsync().catch(() => {});

/** Route yang wajib login. Selain ini bisa dibuka sebagai tamu (sesuai flow: login diminta saat memesan). */
const PROTECTED = new Set(["order", "mitra"]);

function AppNavigator() {
  const session = useSession();
  const { data: role, isLoading: roleLoading } = useMyRole(!!session);
  const segments = useSegments();
  const router = useRouter();
  const [onboardingChecked, setOnboardingChecked] = useState(false);
  const [splashDone, setSplashDone] = useState(false);

  // Pengguna baru (belum login & belum pernah lewat Get Started) → arahkan ke /welcome
  // selagi splash masih menutupi layar.
  useEffect(() => {
    if (session === undefined || onboardingChecked) return;
    hasSeenOnboarding().then((seen) => {
      if (!seen && !session) router.replace("/welcome");
      setOnboardingChecked(true);
    });
  }, [session, onboardingChecked, router]);

  useEffect(() => {
    if (session === undefined) return;
    // Layar auth menavigasi sendiri setelah berhasil (mis. login Mitra perlu cek peran dulu).
    if (!session && PROTECTED.has(segments[0] ?? "")) router.replace("/sign-in");
  }, [session, segments, router]);

  useEffect(() => {
    if (!session || roleLoading || !role) return;
    const inMitra = segments[0] === "mitra";
    const inAuth = segments[0] === "(auth)" || segments[0] === "welcome";
    if (role === "artisan" && !inMitra && !inAuth) {
      router.replace("/mitra");
    } else if (role !== "artisan" && inMitra) {
      router.replace("/");
    }
  }, [session, role, roleLoading, segments, router]);

  const finishSplash = useCallback(() => setSplashDone(true), []);
  const ready = session !== undefined && onboardingChecked && (!session || !roleLoading);

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <Stack
        screenOptions={{
          headerTintColor: palette.ink,
          headerTitleStyle: { fontFamily: fonts.semibold },
          headerStyle: { backgroundColor: palette.bg },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: palette.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="mitra" options={{ headerShown: false }} />
        <Stack.Screen name="welcome" options={{ headerShown: false, animation: "fade" }} />
        <Stack.Screen name="(auth)/sign-in" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)/sign-up" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)/forgot-password" options={{ headerShown: false }} />
        <Stack.Screen name="product/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="customize/[id]" options={{ title: "Atur ukuran & material" }} />
        <Stack.Screen name="size-check/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="order/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="order/chat/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="payment/[id]/index" options={{ headerShown: false }} />
        <Stack.Screen name="payment/[id]/dp" options={{ headerShown: false }} />
        <Stack.Screen name="payment/[id]/success" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="address" options={{ headerShown: false }} />
        <Stack.Screen name="profile-edit" options={{ headerShown: false }} />
        <Stack.Screen name="change-password" options={{ headerShown: false }} />
        <Stack.Screen name="legal" options={{ headerShown: false }} />
        <Stack.Screen name="kenalin" options={{ headerShown: false }} />
        <Stack.Screen name="inspirasi" options={{ headerShown: false }} />
        <Stack.Screen name="favorites" options={{ headerShown: false }} />
        <Stack.Screen name="help" options={{ headerShown: false }} />
        <Stack.Screen name="checkout" options={{ headerShown: false }} />
        <Stack.Screen name="quote/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="order/sent" options={{ headerShown: false, gestureEnabled: false }} />
      </Stack>
      {/* Splash tetap tampil minimal sampai animasinya selesai DAN tujuan awal sudah ditentukan */}
      <ToastHost />
      {!(splashDone && ready) && <AnimatedSplash onFinish={finishSplash} />}
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Mulish_400Regular, Mulish_500Medium, Mulish_600SemiBold, Mulish_700Bold });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded]);

  if (!fontsLoaded) return null; // splash native masih tampil

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        <AppNavigator />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
