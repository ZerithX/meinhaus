// Lupa kata sandi (Figma 642:967) · Terkirim "Cek emailmu" (642:980).
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { emailSchema, FormError, requestPasswordReset } from "@/features/auth/api";
import { AuthInput, authStyles, BackButton, PrimaryButton, TextButton } from "@/features/auth/components";
import { palette } from "@/theme";

const check = require("../../../assets/auth/centang.svg");

export default function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? "");
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function send() {
    const parsed = emailSchema.safeParse({ email });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message);
    setError(undefined); setLoading(true);
    try {
      await requestPasswordReset(parsed.data.email);
      setSentTo(parsed.data.email.trim());
    } catch (err) {
      setError(err instanceof FormError ? err.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: palette.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 24, paddingBottom: insets.bottom + 16, gap: 20 }}
      keyboardShouldPersistTaps="handled"
    >
      <BackButton onPress={sentTo ? () => setSentTo(null) : undefined} />

      {sentTo ? (
        <>
          <View style={{ gap: 8 }}>
            <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: "#F2F9F2", alignItems: "center", justifyContent: "center" }}>
              <Image source={check} style={{ width: 28, height: 28 }} />
            </View>
            <Text style={authStyles.title}>Cek emailmu</Text>
            <Text style={authStyles.subtitle}>
              Tautan dikirim ke <Text style={{ color: palette.ink, fontWeight: "700" }}>{sentTo}</Text>. Tidak masuk? Cek folder spam.
            </Text>
          </View>
          <TextButton title={loading ? "Mengirim ulang…" : "Kirim ulang"} onPress={send} />
          <PrimaryButton title="Kembali ke Masuk" onPress={() => router.replace({ pathname: "/sign-in", params: { email: sentTo } })} />
        </>
      ) : (
        <>
          <View style={{ gap: 8 }}>
            <Text style={authStyles.title}>Atur ulang kata sandi</Text>
            <Text style={authStyles.subtitle}>Masukkan email akunmu. Kami kirim tautan untuk membuat kata sandi baru.</Text>
          </View>
          <AuthInput label="Email" value={email} onChangeText={setEmail} placeholder="nama@email.com"
                     autoCapitalize="none" keyboardType="email-address" autoComplete="email" error={error}
                     onSubmitEditing={send} />
          <PrimaryButton title="Kirim tautan" onPress={send} loading={loading} loadingTitle="Mengirim…" />
        </>
      )}
    </ScrollView>
  );
}
