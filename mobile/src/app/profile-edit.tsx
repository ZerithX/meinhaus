// Ubah profil (nama & nomor HP).
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text } from "react-native";
import { AppBar, BottomActions, Btn, kitStyles } from "@/components/kit";
import { showToast } from "@/components/Toast";
import { ErrorText } from "@/components/ui";
import { AuthInput } from "@/features/auth/components";
import { profileSchema, useMyProfile, useUpdateProfile } from "@/features/profile/api";
import { palette } from "@/theme";

export default function ProfileEditScreen() {
  const profile = useMyProfile();
  const update = useUpdateProfile();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<Partial<Record<"full_name" | "phone" | "form", string>>>({});

  useEffect(() => {
    if (profile.data) { setName(profile.data.full_name ?? ""); setPhone(profile.data.phone ?? ""); }
  }, [profile.data]);

  async function save() {
    const parsed = profileSchema.safeParse({ full_name: name, phone });
    if (!parsed.success) {
      const e: typeof errors = {};
      for (const i of parsed.error.issues) e[i.path[0] as "full_name" | "phone"] ??= i.message;
      return setErrors(e);
    }
    setErrors({});
    try {
      await update.mutateAsync(parsed.data);
      router.back();
      showToast("Profil disimpan.");
    } catch {
      setErrors({ form: "Gagal menyimpan. Coba lagi." });
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: palette.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <AppBar title="Ubah profil" />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120, gap: 16 }} keyboardShouldPersistTaps="handled">
        <AuthInput label="Nama lengkap" value={name} onChangeText={setName} autoComplete="name" error={errors.full_name} />
        <AuthInput label="Nomor HP" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel"
                   placeholder="08xx-xxxx-xxxx" hint="Dipakai pengrajin & kurir untuk menghubungimu." error={errors.phone} />
        <Text style={kitStyles.muted}>Email: {profile.data?.email} (tidak bisa diubah di prototipe)</Text>
        {errors.form ? <ErrorText>{errors.form}</ErrorText> : null}
      </ScrollView>
      <BottomActions>
        <Btn title="Simpan" onPress={save} loading={update.isPending} />
      </BottomActions>
    </KeyboardAvoidingView>
  );
}
