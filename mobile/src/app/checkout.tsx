// Ringkasan Pesanan (Figma B3 · 642:2482). Dibangun dari metadata Figma (teks, urutan, ukuran);
// label tombol bawah & warna kartu mengikuti design system karena kuota Figma MCP habis — cek ulang ke Figma.
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { showToast } from "@/components/Toast";
import { ErrorText, Loading, Screen } from "@/components/ui";
import { useSession } from "@/features/auth/useSession";
import { useProduct } from "@/features/catalog/api";
import { categoryIllustration, productImage } from "@/features/catalog/images";
import { useQuote } from "@/features/customize/useQuote";
import { getDraft, updateDraft } from "@/features/orders/draft";
import { usePlaceOrder } from "@/features/orders/api";
import { formatRupiahCompact } from "@/lib/format";
import { fonts, palette, radius } from "@/theme";
import type { Product } from "@/types/domain";

const kembali = require("../../assets/detail/kembali.svg");

export default function CheckoutScreen() {
  const insets = useSafeAreaInsets();
  const session = useSession();
  const draft = getDraft();
  const { data: product, isLoading } = useProduct(draft?.productId ?? "");
  const dims = { width_cm: draft?.width_cm ?? 0, height_cm: draft?.height_cm ?? 0, depth_cm: draft?.depth_cm ?? 0 };
  const quote = useQuote(draft?.productId ?? "", draft?.materialId, dims);
  const placeOrder = usePlaceOrder();
  const [notes, setNotes] = useState(draft?.notes ?? "");

  const submit = useCallback(async () => {
    const d = getDraft();
    if (!d) return;
    updateDraft({ notes });
    if (!session) {
      // Login konteks pesanan (Figma 642:2536): login diminta saat akan memesan, bukan di awal.
      updateDraft({ pendingSubmit: true });
      router.push({ pathname: "/sign-in", params: { context: "order" } });
      return;
    }
    const orderId = await placeOrder.mutateAsync({
      requestId: d.requestId, productId: d.productId, materialId: d.materialId,
      width_cm: d.width_cm, height_cm: d.height_cm, depth_cm: d.depth_cm,
      notes: notes.trim() || undefined, aiBrief: d.aiBrief ?? null,
    });
    const created = d.createdAccount;
    updateDraft({ pendingSubmit: false });
    router.replace({ pathname: "/order/sent", params: { id: orderId } });
    if (created) showToast("Akun dibuat · pesananmu sudah terkirim");
  }, [notes, session, placeOrder]);

  // Kembali dari Masuk/Daftar dengan sesi baru → kirim otomatis spesifikasi yang tertunda.
  useFocusEffect(useCallback(() => {
    if (session && getDraft()?.pendingSubmit && !placeOrder.isPending) submit().catch(() => {});
  }, [session, submit, placeOrder.isPending]));

  if (!draft) {
    return <Screen><ErrorText>Tidak ada pesanan untuk ditinjau. Pilih furnitur dulu dari katalog.</ErrorText></Screen>;
  }
  if (isLoading || !product) return <Loading />;

  const material = product.materials?.find((m) => m.id === draft.materialId);
  const isStandard = draft.width_cm === product.default_width_cm && draft.height_cm === product.default_height_cm
    && draft.depth_cm === product.default_depth_cm;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: palette.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      {/* App bar */}
      <View style={[styles.appBar, { paddingTop: insets.top }]}>
        <Pressable style={styles.iconBtn} onPress={() => router.back()} accessibilityLabel="Kembali">
          <Image source={kembali} style={{ width: 24, height: 24 }} />
        </Pressable>
        <Text style={styles.appBarTitle}>Ringkasan pesanan</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 160 + insets.bottom, gap: 16 }}
                  keyboardShouldPersistTaps="handled">
        {/* Produk */}
        <View style={styles.card}>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <MiniThumb product={product} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.productName}>{product.name}</Text>
              <View style={[styles.badge, isStandard && styles.badgeStandard]}>
                <Text style={[styles.badgeText, isStandard && styles.badgeTextStandard]}>
                  {isStandard ? "Ukuran standar" : "Ukuran custom"}
                </Text>
              </View>
              {/* TODO: setelah AR hi-fi, tampilkan hasil cek muat, mis. "Dicek lewat AR · muat di celah ±80 cm" */}
            </View>
          </View>
        </View>

        {/* Spesifikasi */}
        <View style={[styles.card, { gap: 10 }]}>
          <Text style={styles.cardTitle}>Spesifikasi</Text>
          <Row label="Ukuran (P × L × T)" value={`${draft.width_cm} × ${draft.depth_cm} × ${draft.height_cm} cm`} />
          <Row label="Jenis kayu" value={material?.name ?? "-"} />
          <Row label="Finishing" value={material?.tags?.[0] ?? "Standar pengrajin"} />
          <Row label="Pengrajin" value={product.artisans?.workshop_name ?? "-"} />
          <Row label="Dikirim ke" value="Diisi saat bayar DP" />
        </View>

        {/* Estimasi harga */}
        <View style={[styles.card, { gap: 6 }]}>
          <Row label={isStandard ? "Estimasi harga standar" : "Estimasi harga"}
               value={quote.data != null ? formatRupiahCompact(quote.data) : "menghitung…"} strong />
          <Text style={styles.small}>
            Ukuran custom bisa mengubah harga. Harga & tenggat final diajukan pengrajin setelah spesifikasi dikirim.
          </Text>
        </View>

        {/* Catatan */}
        <View style={{ gap: 6 }}>
          <Text style={styles.label}>Catatan untuk pengrajin (opsional)</Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Contoh: laci tanpa handle, sudut membulat"
            placeholderTextColor={palette.placeholder}
            style={styles.input}
            multiline
            maxLength={2000}
            accessibilityLabel="Catatan untuk pengrajin"
          />
        </View>

        {/* Info pembayaran */}
        <View style={styles.info}>
          <View style={styles.infoIcon}><Text style={styles.infoIconText}>i</Text></View>
          <Text style={[styles.small, { flex: 1 }]}>
            Belum ada pembayaran di tahap ini. Kamu bayar DP setelah menyetujui harga dari pengrajin.
          </Text>
        </View>

        {placeOrder.error && <ErrorText>Gagal mengirim: {placeOrder.error.message}</ErrorText>}
      </ScrollView>

      {/* Aksi bawah */}
      <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <Pressable style={[styles.primaryBtn, placeOrder.isPending && { opacity: 0.85 }]} onPress={() => submit().catch(() => {})}
                   disabled={placeOrder.isPending || quote.data == null} accessibilityRole="button">
          <Text style={styles.primaryText}>{placeOrder.isPending ? "Mengirim…" : "Kirim spesifikasi"}</Text>
        </Pressable>
        <Pressable style={styles.textBtn} onPress={() => router.back()} accessibilityRole="button">
          <Text style={styles.textBtnText}>Ubah spesifikasi</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, strong && { color: palette.primary }]}>{value}</Text>
    </View>
  );
}

function MiniThumb({ product }: { product: Product }) {
  const photo = productImage(product);
  const illustration = photo ? null : categoryIllustration(product.category);
  return (
    <View style={styles.thumb}>
      {photo && <Image source={photo.source} contentFit="contain"
                       style={[{ width: 64, height: 64 }, photo.flip && { transform: [{ scaleX: -1 }] }]} />}
      {illustration && <Image source={illustration.image} contentFit="contain" style={{ width: 44, height: 44 }} />}
    </View>
  );
}

const styles = StyleSheet.create({
  appBar: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, backgroundColor: palette.bg },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginVertical: 6 },
  appBarTitle: { flex: 1, marginLeft: 8, fontFamily: fonts.bold, fontSize: 17, lineHeight: 25, color: palette.ink },
  card: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, padding: 16 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 20, color: palette.ink },
  productName: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 22, color: palette.ink },
  thumb: {
    width: 64, height: 64, borderRadius: 8, backgroundColor: "#F6F1EA", overflow: "hidden",
    alignItems: "center", justifyContent: "center", marginTop: 1.5,
  },
  badge: { alignSelf: "flex-start", backgroundColor: "#FEF5ED", borderRadius: 4, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 16, color: "#7C4902" },
  badgeStandard: { backgroundColor: palette.surface },
  badgeTextStandard: { color: palette.inkMuted },
  rowLabel: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: palette.inkMuted },
  rowValue: { flexShrink: 1, textAlign: "right", fontFamily: fonts.bold, fontSize: 13, lineHeight: 19, color: palette.ink },
  small: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: palette.inkMuted },
  label: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 19, color: palette.ink },
  input: {
    minHeight: 45, borderWidth: 1, borderColor: palette.border, borderRadius: radius.sm, backgroundColor: "#FFFFFF",
    paddingHorizontal: 13, paddingVertical: 12, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: palette.ink,
    textAlignVertical: "top",
  },
  info: {
    flexDirection: "row", gap: 8, backgroundColor: palette.surface, borderRadius: radius.sm,
    paddingHorizontal: 12, paddingVertical: 10,
  },
  infoIcon: {
    width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: palette.inkMuted,
    alignItems: "center", justifyContent: "center", marginTop: 0,
  },
  infoIconText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 13, color: palette.inkMuted },
  actions: {
    position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: palette.bg,
    borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 13, paddingHorizontal: 16, gap: 8,
  },
  primaryBtn: {
    height: 48, borderRadius: radius.sm, backgroundColor: palette.primary, alignItems: "center", justifyContent: "center",
  },
  primaryText: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24, color: palette.onPrimary },
  textBtn: { height: 44, alignItems: "center", justifyContent: "center" },
  textBtnText: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22, color: palette.ink },
});
