// Sign Up (Figma 642:750) · Error email terdaftar (642:778) · Toast akun dibuat di Beranda (642:806).
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { showToast } from "@/components/Toast";
import { updateDraft } from "@/features/orders/draft";
import { FormError, signUp, signUpSchema } from "@/features/auth/api";
import {
  AuthInput, authColors, authStyles, BackButton, OrDivider, OutlineButton, PrimaryButton, SwitchFooter,
} from "@/features/auth/components";
import { fonts, palette } from "@/theme";

type Field = "fullName" | "email" | "password" | "agreed" | "form";
type Errors = Partial<Record<Field, string>>;

export default function SignUpScreen() {
  const insets = useSafeAreaInsets();
  const orderContext = useLocalSearchParams<{ context?: string }>().context === "order";
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [emailTaken, setEmailTaken] = useState(false);
  const [loading, setLoading] = useState(false);

  const goSignIn = () => router.replace({ pathname: "/sign-in", params: email ? { email } : {} });

  async function submit() {
    const parsed = signUpSchema.safeParse({ fullName, email, password, agreed });
    if (!parsed.success) {
      const e: Errors = {};
      for (const issue of parsed.error.issues) e[issue.path[0] as Field] ??= issue.message;
      return setErrors(e);
    }
    setErrors({}); setEmailTaken(false); setLoading(true);
    try {
      const { signedIn } = await signUp(parsed.data);
      if (signedIn && orderContext) {
        // Kembali ke Ringkasan → spesifikasi terkirim otomatis + toast "Akun dibuat · pesananmu sudah terkirim"
        updateDraft({ createdAccount: true });
        router.dismissTo("/checkout");
      } else if (signedIn) {
        if (router.canDismiss()) router.dismissAll();
        router.replace("/");
        showToast("Akun berhasil dibuat.");
      } else {
        // Konfirmasi email aktif di Supabase → belum ada sesi
        router.replace({ pathname: "/sign-in", params: { email, info: "Akun dibuat. Cek emailmu untuk konfirmasi, lalu masuk." } });
      }
    } catch (err) {
      if (err instanceof FormError) {
        if (err.field === "email" && /terdaftar/.test(err.message)) setEmailTaken(true);
        setErrors({ [err.field]: err.message });
      } else setErrors({ form: "Terjadi kesalahan. Coba lagi." });
    } finally {
      setLoading(false);
    }
  }

  const openLegal = (doc: "terms" | "privacy") => router.push({ pathname: "/legal", params: { doc } });

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: palette.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 8, paddingHorizontal: 24, paddingBottom: insets.bottom + 16, gap: 20 }}
        keyboardShouldPersistTaps="handled"
      >
        <BackButton />
        <View style={{ gap: 8 }}>
          <Text style={authStyles.title}>Buat akun</Text>
          <Text style={authStyles.subtitle}>Akun dibutuhkan untuk menyimpan furnitur dan memesan.</Text>
        </View>

        <View style={{ gap: 16 }}>
          <AuthInput label="Nama lengkap" value={fullName} onChangeText={setFullName} placeholder="Nama sesuai alamat pengiriman"
                     autoComplete="name" textContentType="name" error={errors.fullName} />
          <AuthInput
            label="Email" value={email} onChangeText={(t) => { setEmail(t); setEmailTaken(false); }} placeholder="nama@email.com"
            autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress"
            error={errors.email && (
              <Text>
                {errors.email}
                {emailTaken && <Text> <Text style={authStyles.link} onPress={goSignIn}>Masuk</Text></Text>}
              </Text>
            )}
          />
          <AuthInput label="Kata sandi" value={password} onChangeText={setPassword} placeholder="Buat kata sandi"
                     secure autoComplete="new-password" textContentType="newPassword"
                     hint="Minimal 8 karakter." error={errors.password} />
        </View>

        <View style={{ gap: 4 }}>
          <View style={{ flexDirection: "row", gap: 4, alignItems: "flex-start" }}>
            <Pressable style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
                       onPress={() => setAgreed((a) => !a)}
                       accessibilityRole="checkbox" accessibilityState={{ checked: agreed }}
                       accessibilityLabel="Setuju dengan Syarat & Ketentuan serta Kebijakan Privasi">
              <View style={{
                width: 22, height: 22, borderRadius: 4, borderWidth: 2,
                borderColor: errors.agreed ? authColors.borderError : agreed ? palette.primary : authColors.borderStrong,
                backgroundColor: agreed ? palette.primary : palette.bg, alignItems: "center", justifyContent: "center",
              }}>
                {agreed && <Text style={{ color: "#fff", fontFamily: fonts.bold, fontSize: 14, lineHeight: 16 }}>✓</Text>}
              </View>
            </Pressable>
            <Text style={[authStyles.subtitle, { flex: 1, paddingTop: 12 }]}>
              Saya setuju dengan <Text style={authStyles.link} onPress={() => openLegal("terms")}>Syarat & Ketentuan</Text> serta{" "}
              <Text style={authStyles.link} onPress={() => openLegal("privacy")}>Kebijakan Privasi</Text> meinhaus.
            </Text>
          </View>
          {errors.agreed ? <Text style={{ fontFamily: fonts.medium, fontSize: 12, color: authColors.textError, marginLeft: 48 }}>{errors.agreed}</Text> : null}
        </View>

        {errors.form ? <Text style={{ fontFamily: fonts.medium, fontSize: 12, color: authColors.textError }}>{errors.form}</Text> : null}
        <PrimaryButton title="Daftar" onPress={submit} loading={loading} />
        <OrDivider />
        <OutlineButton title="Daftar dengan Google"
                       onPress={() => Alert.alert("Daftar dengan Google", "Belum diaktifkan. Untuk sekarang daftar dengan email.")} />

        <View style={{ flex: 1 }} />
        <SwitchFooter question="Sudah punya akun?" action="Masuk" onPress={goSignIn} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
