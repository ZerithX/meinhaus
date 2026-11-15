// Ubah kata sandi (pengguna yang sedang login).
import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { AppBar, BottomActions, Btn } from "@/components/kit";
import { showToast } from "@/components/Toast";
import { ErrorText } from "@/components/ui";
import { AuthInput } from "@/features/auth/components";
import { changePassword, passwordSchema } from "@/features/profile/api";
import { palette } from "@/theme";

export default function ChangePasswordScreen() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Partial<Record<"password" | "confirm" | "form", string>>>({});
  const [busy, setBusy] = useState(false);

  async function save() {
    const parsed = passwordSchema.safeParse({ password, confirm });
    if (!parsed.success) {
      const e: typeof errors = {};
      for (const i of parsed.error.issues) e[i.path[0] as "password" | "confirm"] ??= i.message;
      return setErrors(e);
    }
    setErrors({}); setBusy(true);
    try {
      await changePassword(parsed.data.password);
      router.back();
      showToast("Kata sandi diperbarui.");
    } catch (e) {
      setErrors({ form: e instanceof Error ? e.message : "Gagal. Coba lagi." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: palette.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <AppBar title="Ubah kata sandi" />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120, gap: 16 }} keyboardShouldPersistTaps="handled">
        <AuthInput label="Kata sandi baru" value={password} onChangeText={setPassword} secure autoComplete="new-password"
                   hint="Minimal 8 karakter." error={errors.password} />
        <AuthInput label="Ulangi kata sandi baru" value={confirm} onChangeText={setConfirm} secure autoComplete="new-password"
                   error={errors.confirm} onSubmitEditing={save} />
        {errors.form ? <ErrorText>{errors.form}</ErrorText> : null}
      </ScrollView>
      <BottomActions>
        <Btn title="Simpan kata sandi" onPress={save} loading={busy} />
      </BottomActions>
    </KeyboardAvoidingView>
  );
}
