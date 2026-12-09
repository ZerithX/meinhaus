// Mode Mitra · Update Progres (Figma C1 `642:5253`): ubah tahap produksi.
import { useLocalSearchParams } from "expo-router";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { AppBar, BottomActions, Btn, Card, Divider, Row } from "@/components/kit";
import { artisanErrorText, useArtisanOrder, useArtisanSetStatus } from "@/features/mitra/api";
import { orderNumber } from "@/features/orders/draft";
import { formatRupiah } from "@/lib/format";
import { fonts, palette } from "@/theme";
import type { OrderStatus } from "@/types/domain";

/** Tahapan produksi pengrajin (urutan sesuai UI pelacakan pembeli). */
const STEPS: { status: OrderStatus; label: string }[] = [
  { status: "in_production", label: "Persiapan Bahan / Produksi" },
  { status: "finishing", label: "Finishing" },
  { status: "shipped", label: "Siap Dikirim" },
];

/** Tahap yang sedang berjalan (indeks di STEPS), -1 bila produksi belum mulai. */
const ORDER_OF: Record<string, number> = {
  accepted: -1, in_production: 0, finishing: 1, shipped: 2, completed: 3,
};

export default function UpdateProgres() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: order, isLoading } = useArtisanOrder(id);
  const setStatus = useArtisanSetStatus(id);
  const [note, setNote] = useState("");

  if (isLoading) return <Screen><AppBar title="Update Progres" /><Text style={styles.muted}>Memuat…</Text></Screen>;
  if (!order) return <Screen><AppBar title="Update Progres" /><Text style={styles.err}>Pesanan tidak ditemukan.</Text></Screen>;

  const currentIdx = ORDER_OF[order.status] ?? 0;

  /**
   * Langkah berikutnya hanya dihitung dari status yang SUDAH dikerjakan.
   * Sebelumnya array STEPS diindeks dengan currentIdx + 1, padahal currentIdx
   * adalah nomor TAHAP saat ini — hasilnya melewati satu tahap dan meminta
   * transisi yang tidak valid (mis. `finishing` dari `accepted`).
   */
  function nextStepFor(status: OrderStatus): { status: OrderStatus; label: string } | null {
    if (status === "accepted") return STEPS[0];
    if (status === "in_production") return STEPS[1];
    if (status === "finishing") return STEPS[2];
    return null;
  }
  const next = nextStepFor(order.status);

  function save(target: OrderStatus, label: string) {
    setStatus.mutate(
      { status: target, note: note.trim() || label },
      {
        onSuccess: () => (router.canGoBack() ? router.back() : router.replace(`/mitra/order/${id}`)),
        onError: (e) => Alert.alert("Gagal", artisanErrorText(e instanceof Error ? e.message : "")),
      },
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <AppBar title="Update Progres" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 190, gap: 14 }}>
        <Card>
          <Text style={styles.name}>{order.products?.name ?? "Produk"}</Text>
          <Text style={styles.muted}>{orderNumber(order.id)}</Text>
          <Divider />
          <Row label="Harga disepakati" value={formatRupiah(order.final_price ?? order.estimated_price)} />
          {order.due_date ? <Row label="Estimasi selesai" value={order.due_date} /> : null}
        </Card>

        <Card>
          <Text style={styles.section}>Tahapan pengerjaan</Text>
          {STEPS.map((s, i) => {
            const done = i < currentIdx;
            const active = i === currentIdx;
            return (
              <View key={s.status} style={styles.step}>
                <View style={[styles.dot, done && styles.dotDone, active && styles.dotActive]}>
                  <Text style={[styles.dotText, (done || active) && styles.dotTextOn]}>{i + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.stepLabel, active && { color: palette.primary, fontFamily: fonts.bold }]}>{s.label}</Text>
                  <Text style={styles.muted}>{done ? "Selesai" : active ? "Sedang berjalan" : "Belum dimulai"}</Text>
                </View>
              </View>
            );
          })}
        </Card>

        <Text style={styles.label}>Catatan untuk pembeli (opsional)</Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          multiline
          maxLength={500}
          placeholder="mis. Potong & rakit selesai, lanjut finishing"
          placeholderTextColor={palette.placeholder}
          style={styles.input}
        />

        <Text style={styles.label}>Tahap berikutnya</Text>
        <View style={styles.chips}>
          {next ? (
            <Pressable onPress={() => save(next.status, next.label)}
                       style={styles.chip} accessibilityRole="button">
              <Text style={styles.chipText}>{next.label}</Text>
            </Pressable>
          ) : (
            <Text style={styles.muted}>Pesanan sudah berada di tahap akhir.</Text>
          )}
        </View>
      </ScrollView>

      <BottomActions>
        <Btn
          title={next ? `Simpan: ${next.label}` : "Semua tahap selesai"}
          loading={setStatus.isPending}
          disabled={!next}
          onPress={() => next && save(next.status, next.label)}
        />
        <Btn title="Batalkan" variant="outline" onPress={() => router.back()} />
      </BottomActions>
    </View>
  );
}

function Screen({ children }: { children: React.ReactNode }) {
  return <View style={{ flex: 1, backgroundColor: palette.bg }}>{children}</View>;
}

const styles = StyleSheet.create({
  name: { fontFamily: fonts.bold, fontSize: 15, color: palette.ink },
  section: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink, marginBottom: 4 },
  label: { fontFamily: fonts.semibold, fontSize: 13, color: palette.ink },
  step: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  dot: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: palette.border, alignItems: "center", justifyContent: "center" },
  dotDone: { backgroundColor: "#2F5D50", borderColor: "#2F5D50" },
  dotActive: { backgroundColor: palette.primary, borderColor: palette.primary },
  dotText: { fontFamily: fonts.bold, fontSize: 12, color: palette.inkMuted },
  dotTextOn: { color: "#FFFFFF" },
  stepLabel: { fontFamily: fonts.semibold, fontSize: 13, color: palette.ink },
  input: { borderWidth: 1, borderColor: palette.border, borderRadius: 8, backgroundColor: "#FFFFFF", minHeight: 74, paddingHorizontal: 12, paddingTop: 10, textAlignVertical: "top", fontFamily: fonts.regular, fontSize: 14, color: palette.ink },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: palette.border, backgroundColor: "#FFFFFF" },
  chipText: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink },
  muted: { fontFamily: fonts.regular, fontSize: 12, color: palette.inkMuted },
  err: { fontFamily: fonts.medium, fontSize: 13, color: palette.danger, padding: 16 },
});
