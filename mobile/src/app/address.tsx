// Form alamat pengiriman (dibuka dari "Ubah"/"Tambah" di Konfirmasi Pesanan). Belum ada desain Figma khusus.
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { AppBar, BottomActions, Btn } from "@/components/kit";
import { ErrorText } from "@/components/ui";
import { AuthInput } from "@/features/auth/components";
import { addressSchema, type AddressInput, useDefaultAddress, useSaveAddress } from "@/features/payment/api";
import { palette } from "@/theme";

type Errors = Partial<Record<keyof AddressInput | "form", string>>;
const EMPTY: AddressInput = { recipient_name: "", phone: "", street: "", district: "", city: "", province: "", postal_code: "" };

export default function AddressScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useDefaultAddress();
  const save = useSaveAddress();
  const [form, setForm] = useState<AddressInput>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    const a = existing.data;
    if (a) setForm({
      recipient_name: a.recipient_name, phone: a.phone, street: a.street, district: a.district ?? "",
      city: a.city, province: a.province ?? "", postal_code: a.postal_code ?? "",
    });
  }, [existing.data]);

  const set = (k: keyof AddressInput) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit() {
    const parsed = addressSchema.safeParse(form);
    if (!parsed.success) {
      const e: Errors = {};
      for (const i of parsed.error.issues) e[i.path[0] as keyof AddressInput] ??= i.message;
      return setErrors(e);
    }
    setErrors({});
    try {
      await save.mutateAsync({ ...parsed.data, id: id ?? existing.data?.id });
      router.back();
    } catch {
      setErrors({ form: "Gagal menyimpan alamat. Coba lagi." });
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: palette.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <AppBar title={existing.data ? "Ubah alamat" : "Tambah alamat"} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120, gap: 16 }} keyboardShouldPersistTaps="handled">
        <AuthInput label="Nama penerima" value={form.recipient_name} onChangeText={set("recipient_name")} autoComplete="name" error={errors.recipient_name} />
        <AuthInput label="Nomor HP" value={form.phone} onChangeText={set("phone")} keyboardType="phone-pad" autoComplete="tel"
                   placeholder="08xx-xxxx-xxxx" error={errors.phone} />
        <AuthInput label="Alamat lengkap" value={form.street} onChangeText={set("street")} placeholder="Jalan, nomor rumah, RT/RW"
                   autoComplete="street-address" error={errors.street} />
        <View style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ flex: 1, minWidth: 0 }}><AuthInput label="Kecamatan" value={form.district ?? ""} onChangeText={set("district")} error={errors.district} /></View>
          <View style={{ flex: 1, minWidth: 0 }}><AuthInput label="Kota/Kabupaten" value={form.city} onChangeText={set("city")} error={errors.city} /></View>
        </View>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ flex: 1, minWidth: 0 }}><AuthInput label="Provinsi" value={form.province ?? ""} onChangeText={set("province")} error={errors.province} /></View>
          <View style={{ flex: 1, minWidth: 0 }}><AuthInput label="Kode pos" value={form.postal_code ?? ""} onChangeText={set("postal_code")}
                                                keyboardType="number-pad" maxLength={5} error={errors.postal_code} /></View>
        </View>
        {errors.form ? <ErrorText>{errors.form}</ErrorText> : null}
      </ScrollView>
      <BottomActions>
        <Btn title="Simpan alamat" onPress={submit} loading={save.isPending} />
      </BottomActions>
    </KeyboardAvoidingView>
  );
}
