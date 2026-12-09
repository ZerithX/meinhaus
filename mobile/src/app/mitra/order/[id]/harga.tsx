// Mode Mitra · Ajukan Perubahan Harga (Figma C1 `642:5059`): harga baru + alasan + tenggat.
import { useLocalSearchParams, router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { AppBar, BottomActions, Btn, Card, Row } from "@/components/kit";
import { artisanErrorText, useArtisanOrder, useSetFinalPrice } from "@/features/mitra/api";
import { orderNumber } from "@/features/orders/draft";
import { formatRupiah, formatRupiahCompact } from "@/lib/format";
import { fonts, palette, radius } from "@/theme";

const REASONS = ["Harga kayu naik", "Perubahan ukuran", "Perubahan finishing"];

/** "Rp2.700.000" → 2700000 */
function parseRupiah(raw: string): number | null {
  const digits = raw.replace(/[^0-9]/g, "");
  if (!digits) return null;
  const n = Number(digits);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** yyyy-mm-dd (WIB / UTC+7) untuk nilai input date. */
function wibDatePlusDays(days: number) {
  const wib = new Date(Date.now() + days * 86_400_000 + 7 * 3_600_000);
  return wib.toISOString().slice(0, 10);
}

function isValidIsoDate(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export default function AjukanHarga() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: order, isLoading } = useArtisanOrder(id);
  const setPrice = useSetFinalPrice(id);

  const firstPrice = Number(order?.final_price ?? order?.estimated_price ?? 0);
  const [priceText, setPriceText] = useState(order ? String(Math.round(firstPrice)) : "");
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [due, setDue] = useState(() => wibDatePlusDays(7));
  const priceInitialized = useRef(false);

  useEffect(() => {
    if (!order || priceInitialized.current) return;
    priceInitialized.current = true;
    const initial = Number(order.final_price ?? order.estimated_price ?? 0);
    if (initial > 0) setPriceText(String(Math.round(initial)));
  }, [order]);

  if (isLoading) return <Screen><AppBar title="Ajukan Perubahan Harga" /><Text style={styles.muted}>Memuat…</Text></Screen>;
  if (!order) return <Screen><AppBar title="Ajukan Perubahan Harga" /><Text style={styles.err}>Pesanan tidak ditemukan.</Text></Screen>;

  const price = parseRupiah(priceText);
  const diff = price != null ? price - firstPrice : 0;

  function submit() {
    if (price == null) return Alert.alert("Harga belum valid", "Isi harga baru dengan angka.");
    if (!reason && !note.trim()) return Alert.alert("Alasan belum diisi", "Pilih alasan atau tulis catatan untuk pembeli.");
    const trimmedDue = due.trim();
    if (!isValidIsoDate(trimmedDue)) {
      return Alert.alert("Tanggal belum valid", "Gunakan format yyyy-mm-dd yang benar (mis. 2026-12-15).");
    }
    const noteText = [reason, note.trim()].filter(Boolean).join(" · ").slice(0, 1000);
    setPrice.mutate(
      { price, note: noteText, dueDate: trimmedDue },
      {
        onSuccess: () => (router.canGoBack() ? router.back() : router.replace(`/mitra/order/${id}`)),
        onError: (e) => Alert.alert("Gagal", artisanErrorText(e instanceof Error ? e.message : "")),
      },
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <AppBar title="Ajukan Perubahan Harga" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 190, gap: 14 }}>
        <Card>
          <Text style={styles.name}>{order.products?.name ?? "Produk"}</Text>
          <Text style={styles.muted}>{orderNumber(order.id)}</Text>
          <Row label="Harga awal (sistem)" value={formatRupiah(firstPrice)} />
        </Card>

        <Text style={styles.label}>Harga Baru</Text>
        <View style={styles.input}>
          <TextInput
            value={priceText}
            onChangeText={setPriceText}
            keyboardType="number-pad"
            placeholder="mis. 2700000"
            placeholderTextColor={palette.placeholder}
            style={styles.inputText}
          />
        </View>
        {price != null && (
          <Text style={styles.hint}>
            Harga awal {formatRupiahCompact(firstPrice)} · {diff >= 0 ? "naik" : "turun"} {formatRupiahCompact(Math.abs(diff))}
          </Text>
        )}

        <Text style={styles.label}>Alasan perubahan</Text>
        <View style={styles.chips}>
          {REASONS.map((r) => (
            <Pressable key={r} onPress={() => setReason(reason === r ? null : r)}
                       style={[styles.chip, reason === r && styles.chipActive]}
                       accessibilityRole="button" accessibilityState={{ selected: reason === r }}>
              <Text style={[styles.chipText, reason === r && styles.chipTextActive]}>{r}</Text>
            </Pressable>
          ))}
        </View>
        <TextInput
          value={note}
          onChangeText={setNote}
          multiline
          maxLength={500}
          placeholder="Catatan untuk pembeli (opsional)"
          placeholderTextColor={palette.placeholder}
          style={[styles.input, { minHeight: 74, textAlignVertical: "top", paddingTop: 10 }]}
        />

        <Text style={styles.label}>Perkiraan Selesai (yyyy-mm-dd)</Text>
        <TextInput
          value={due}
          onChangeText={setDue}
          placeholder="2026-11-17"
          placeholderTextColor={palette.placeholder}
          style={styles.input}
        />
      </ScrollView>

      <BottomActions>
        <Btn title="Kirim Usulan Harga" loading={setPrice.isPending} onPress={submit} />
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
  label: { fontFamily: fonts.semibold, fontSize: 13, color: palette.ink },
  hint: { fontFamily: fonts.regular, fontSize: 12, color: palette.inkMuted },
  input: { borderWidth: 1, borderColor: palette.border, borderRadius: radius.sm, backgroundColor: "#FFFFFF", minHeight: 46, paddingHorizontal: 12, justifyContent: "center" },
  inputText: { fontFamily: fonts.regular, fontSize: 15, color: palette.ink, paddingVertical: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: palette.border, backgroundColor: "#FFFFFF" },
  chipActive: { backgroundColor: "#FBEDE8", borderColor: palette.primary },
  chipText: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink },
  chipTextActive: { fontFamily: fonts.bold, color: palette.primary },
  muted: { fontFamily: fonts.regular, fontSize: 12, color: palette.inkMuted },
  err: { fontFamily: fonts.medium, fontSize: 13, color: palette.danger, padding: 16 },
});
