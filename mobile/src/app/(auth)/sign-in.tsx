// Login (Figma section 642:648): 642:649 Login · 642:673 Memproses · 642:697 Error sandi salah · 642:721 Pilih peran (Mitra).
import { Image } from "expo-image";
import * as Linking from "expo-linking";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FormError, signIn, signInSchema, signOut } from "@/features/auth/api";
import {
  AuthInput, authStyles, OrDivider, OutlineButton, PrimaryButton, RoleOption, SwitchFooter, TextButton,
} from "@/features/auth/components";
import { env } from "@/lib/env";
import { fonts, palette } from "@/theme";

const logo = require("../../../assets/brand/mark-meinhaus.png");
const icons = {
  pembeli: require("../../../assets/auth/tas-belanja.svg"),
  mitra: require("../../../assets/auth/kunci-pas.svg"),
};

type Errors = Partial<Record<"email" | "password" | "form", string>>;

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ role?: string; email?: string; info?: string; context?: string }>();
  const orderContext = params.context === "order";
  // Pemilih peran hanya muncul saat datang dari "Gabung jadi Mitra" (state 642:721).
  const showRolePicker = params.role === "mitra";
  const [role, setRole] = useState<"pembeli" | "mitra">(showRolePicker ? "mitra" : "pembeli");
  const [email, setEmail] = useState(params.email ?? "");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const isMitra = role === "mitra";

  async function submit() {
    const parsed = signInSchema.safeParse({ email, password });
    if (!parsed.success) {
      const e: Errors = {};
      for (const issue of parsed.error.issues) e[issue.path[0] as "email" | "password"] ??= issue.message;
      return setErrors(e);
    }
    setErrors({});
    setLoading(true);
    try {
      const userRole = await signIn(parsed.data);
      if (isMitra) return await handleMitra(userRole);
      if (router.canGoBack()) router.back();
      else router.replace("/");
    } catch (err) {
      if (err instanceof FormError) setErrors({ [err.field]: err.message });
      else setErrors({ form: "Terjadi kesalahan. Coba lagi." });
    } finally {
      setLoading(false);
    }
  }

  async function handleMitra(userRole: string | null) {
    if (userRole !== "artisan") {
      await signOut();
      return setErrors({ email: "Akun ini belum terdaftar sebagai Mitra Pengrajin." });
    }
    // Mode Mitra di app belum dibuat (Figma C1) → arahkan ke Dashboard Mitra (web).
    await signOut();
    const dashboardUrl = new URL(env.viewerUrl).origin;
    Alert.alert(
      "Halo, Mitra!",
      "Mode Mitra di aplikasi segera hadir. Untuk sekarang, kelola pesanan lewat Dashboard Mitra di browser.",
      [{ text: "Nanti" }, { text: "Buka dashboard", onPress: () => Linking.openURL(dashboardUrl) }],
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: palette.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 32, paddingHorizontal: 24, paddingBottom: insets.bottom + 16, gap: 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ gap: 8 }}>
          {orderContext && (
            // Figma 642:2536 · Login · State · Konteks pesanan
            <View style={styles.contextBanner} accessibilityRole="text">
              <Text style={styles.contextIcon}>📋</Text>
              <Text style={styles.contextText}>Masuk untuk melanjutkan pesanan</Text>
            </View>
          )}
          <Image source={logo} style={{ width: 44, height: 44 }} contentFit="contain" accessibilityLabel="meinhaus" />
          <Text style={authStyles.title}>Masuk ke meinhaus</Text>
          <Text style={authStyles.subtitle}>
            {isMitra ? "Kelola pesanan dan kabari progres ke pembeli." : "Pantau pesanan dan simpan furnitur yang kamu sukai."}
          </Text>
          {params.info ? <Text style={[authStyles.subtitle, { color: palette.primary }]}>{params.info}</Text> : null}
        </View>

        {showRolePicker && (
          <View style={{ gap: 8 }}>
            <Text style={authStyles.body}>Masuk sebagai</Text>
            <View style={{ flexDirection: "row", gap: 12 }} accessibilityRole="radiogroup">
              <RoleOption label="Pembeli" icon={icons.pembeli} selected={!isMitra} onPress={() => setRole("pembeli")} />
              <RoleOption label="Mitra Pengrajin" icon={icons.mitra} selected={isMitra} onPress={() => setRole("mitra")} />
            </View>
          </View>
        )}

        <View style={{ gap: 16 }}>
          <AuthInput label="Email" value={email} onChangeText={setEmail} placeholder="nama@email.com"
                     autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress"
                     error={errors.email} />
          <AuthInput label="Kata sandi" value={password} onChangeText={setPassword} placeholder="Masukkan kata sandi"
                     secure autoComplete="current-password" textContentType="password"
                     error={errors.password} onSubmitEditing={submit} />
          <TextButton title="Lupa kata sandi?" align="flex-end"
                      onPress={() => router.push({ pathname: "/forgot-password", params: { email } })} />
        </View>

        {errors.form ? <Text style={{ color: "#9C1C3E", fontSize: 12 }}>{errors.form}</Text> : null}
        <PrimaryButton title={isMitra ? "Masuk sebagai Mitra" : "Masuk"} onPress={submit} loading={loading} />
        <OrDivider />
        <OutlineButton
          title="Masuk dengan Google"
          // TODO: aktifkan Google OAuth (Supabase Auth → Providers → Google + expo-web-browser)
          onPress={() => Alert.alert("Masuk dengan Google", "Belum diaktifkan. Untuk sekarang masuk dengan email.")}
        />
        {!isMitra && !orderContext && (
          <TextButton title="Lihat-lihat dulu tanpa akun" onPress={() => router.replace("/")} />
        )}

        <View style={{ flex: 1 }} />
        {isMitra ? (
          <SwitchFooter question="Belum jadi mitra?" action="Daftar"
                        onPress={() => Alert.alert("Daftar jadi Mitra", "Pendaftaran mitra dibuka segera. Hubungi tim meinhaus untuk bergabung.")} />
        ) : (
          <SwitchFooter question="Belum punya akun?" action="Daftar"
                        onPress={() => router.push({ pathname: "/sign-up", params: orderContext ? { context: "order" } : {} })} />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  contextBanner: {
    alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: palette.surface, borderRadius: 999, paddingLeft: 10, paddingRight: 14, paddingVertical: 6, marginBottom: 8,
  },
  contextIcon: { fontSize: 14 },
  contextText: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: palette.primary },
});
