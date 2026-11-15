// Pembeli · Tinjau Usulan Perubahan (Figma B4 · 642:4514).
// Dibangun dari metadata Figma (struktur, urutan, nama tombol); salin teks diusulkan — cek ulang ke Figma.
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { showToast } from "@/components/Toast";
import { ErrorText, Loading, Screen } from "@/components/ui";
import { ProductMiniThumb } from "@/features/catalog/ProductCard";
import { useOrder, useRejectQuote, useSetOrderStatus } from "@/features/orders/api";
import { orderNumber } from "@/features/orders/draft";
import { compareQuote, formatDate, formatDateTimeShort } from "@/features/orders/quote";
import { ApproveSheet, InfoNote, RejectSheet } from "@/features/orders/QuoteSheets";
import { formatRupiahCompact } from "@/lib/format";
import { fonts, palette, radius } from "@/theme";

export default function QuoteReviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { data: order, isLoading } = useOrder(id);
  const setStatus = useSetOrderStatus(id);
  const reject = useRejectQuote(id);
  const [sheet, setSheet] = useState<"approve" | "reject" | null>(null);

  if (isLoading) return <Loading />;
  if (!order) return <Screen><ErrorText>Pesanan tidak ditemukan.</ErrorText></Screen>;
  if (order.status !== "quoted" || order.final_price == null) {
    return (
      <Screen>
        <ErrorText>Tidak ada usulan yang menunggu persetujuan untuk pesanan ini.</ErrorText>
        <Pressable onPress={() => router.replace(`/order/${order.id}`)}><Text style={styles.link}>Lihat status pesanan</Text></Pressable>
      </Screen>
    );
  }

  const q = compareQuote(order);
  const mitra = order.artisans?.workshop_name ?? "Pengrajin";
  const initials = mitra.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

  async function approve() {
    try {
      await setStatus.mutateAsync({ status: "accepted", note: "Pembeli menyetujui harga & tenggat" });
      setSheet(null);
      // → Konfirmasi Pesanan & Alamat (B5 642:4780) → Bayar DP
      router.replace(`/payment/${id}`);
      showToast("Usulan disetujui. Lanjut bayar DP.");
    } catch (e) {
      Alert.alert("Gagal menyetujui", e instanceof Error ? e.message : "Coba lagi.");
    }
  }

  async function sendRejection(reason: Parameters<typeof reject.mutateAsync>[0]["reason"], note: string) {
    try {
      await reject.mutateAsync({ reason, note: note || undefined });
      setSheet(null);
      router.replace(`/order/${id}`);
      showToast("Penolakan terkirim ke pengrajin.");
    } catch (e) {
      Alert.alert("Gagal mengirim", e instanceof Error ? e.message : "Coba lagi.");
    }
  }

  function cancelOrder() {
    Alert.alert("Batalkan pesanan?", "Pesanan dibatalkan dan pengrajin akan diberi tahu. Belum ada biaya yang ditagihkan.", [
      { text: "Tidak" },
      {
        text: "Batalkan", style: "destructive", onPress: async () => {
          await setStatus.mutateAsync({ status: "cancelled", note: "Dibatalkan pembeli saat meninjau usulan" });
          setSheet(null);
          router.replace(`/order/${id}`);
        },
      },
    ]);
  }

  const up = q.diff > 0;

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <View style={[styles.topBar, { paddingTop: insets.top }]}>
        <Pressable style={styles.iconBtn} onPress={() => router.back()} accessibilityLabel="Kembali">
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.topTitle}>Tinjau usulan</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 8, paddingBottom: 220 + insets.bottom, gap: 16 }}>
        <View style={styles.status}><Text style={styles.statusText}>Menunggu persetujuanmu</Text></View>

        {/* Kartu · Pesanan & mitra */}
        <View style={styles.card}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            {order.products?.id && <ProductMiniThumb product={{ id: order.products.id, category: order.products.category, thumbnail_path: order.products.thumbnail_path }} />}
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.name}>{order.products?.name}</Text>
              <Text style={styles.caption}>Pesanan {orderNumber(order.id)}</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.nameSmall}>{mitra}</Text>
              <Text style={styles.caption}>Mitra pengrajin</Text>
            </View>
          </View>
        </View>

        {/* Kartu · Ringkasan perubahan */}
        <View style={[styles.card, { gap: 8 }]}>
          <Text style={styles.cardTitle}>Usulan dari pengrajin</Text>
          <Text style={styles.caption}>Sebelumnya → usulan baru</Text>
          <Change label="Harga" before={formatRupiahCompact(q.priceBefore)} after={formatRupiahCompact(q.priceAfter)} big />
          {q.diff !== 0 && (
            <Text style={[styles.caption, { color: up ? "#9C1C3E" : "#1D672F" }]}>
              {up ? "Naik" : "Turun"} {formatRupiahCompact(Math.abs(q.diff))} ({up ? "+" : "−"}{Math.abs(q.diffPercent)}%) dari estimasi awal
            </Text>
          )}
          <Change label="Perkiraan selesai" before={formatDate(q.dueBefore)} after={q.dueAfter ? formatDate(q.dueAfter) : "Belum ditentukan"}
                  extra={q.dueDiffDays ? `${q.dueDiffDays > 0 ? "+" : "−"}${Math.abs(q.dueDiffDays)} hari` : undefined} />
          <Change label={`Uang muka (DP ${q.dpPercent}%)`} before={formatRupiahCompact(q.dpBefore)} after={formatRupiahCompact(q.dpAfter)} />
          <Change label="Pelunasan" before={formatRupiahCompact(q.restBefore)} after={formatRupiahCompact(q.restAfter)} />
        </View>

        {order.quote_note ? (
          <View style={[styles.card, { gap: 8 }]}>
            <Text style={styles.caption}>Alasan dari pengrajin</Text>
            <Text style={styles.body}>“{order.quote_note}”</Text>
          </View>
        ) : null}

        {order.quote_expires_at ? (
          <View style={[styles.card, styles.row]}>
            <Clock />
            <Text style={[styles.body, { flex: 1 }]}>
              Tanggapi sebelum <Text style={{ fontFamily: fonts.bold }}>{formatDateTimeShort(order.quote_expires_at)}</Text> agar slot pengerjaan tetap tersedia.
            </Text>
          </View>
        ) : null}

        <InfoNote>
          Belum ada pembayaran sampai kamu menyetujui. Setelah setuju, kamu membayar DP {q.dpPercent}% lalu pengrajin mulai bekerja. Pelunasan dibayar saat furnitur siap dikirim.
        </InfoNote>
      </ScrollView>

      {/* Panel aksi */}
      <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 16) + 4 }]}>
        <Pressable style={[styles.btn, styles.btnPrimary]} onPress={() => setSheet("approve")} accessibilityRole="button">
          <Text style={[styles.btnText, { color: palette.onPrimary }]}>Setujui & Bayar DP</Text>
        </Pressable>
        <Pressable style={[styles.btn, styles.btnOutline]} onPress={() => setSheet("reject")} accessibilityRole="button">
          <Text style={styles.btnText}>Tolak Usulan</Text>
        </Pressable>
        <Pressable style={styles.btn} onPress={() => router.push(`/order/${id}`)} accessibilityRole="button">
          <Text style={styles.btnText}>Tanya Pengrajin</Text>
        </Pressable>
      </View>

      <ApproveSheet visible={sheet === "approve"} q={q} onClose={() => setSheet(null)} onConfirm={approve}
                    loading={setStatus.isPending} />
      <RejectSheet visible={sheet === "reject"} onClose={() => setSheet(null)} onSubmit={sendRejection}
                   onCancelOrder={cancelOrder} loading={reject.isPending} />
    </View>
  );
}

function Change({ label, before, after, extra, big }: {
  label: string; before: string; after: string; extra?: string; big?: boolean;
}) {
  return (
    <View style={styles.change}>
      <Text style={styles.caption}>{label}</Text>
      <View style={{ flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", gap: 8 }}>
        <Text style={styles.before}>{before}</Text>
        <Text style={styles.caption}>→</Text>
        <Text style={[styles.after, big && { fontSize: 18, lineHeight: 24, color: palette.primary }]}>{after}</Text>
        {extra ? <Text style={styles.extra}>{extra}</Text> : null}
      </View>
    </View>
  );
}

/** Ikon jam sederhana (Figma: "Ikon jam"). */
function Clock() {
  return (
    <View style={styles.clock}>
      <View style={[styles.hand, { height: 7, top: 4 }]} />
      <View style={[styles.hand, { width: 6, height: 2, top: 10, left: 10 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, backgroundColor: palette.bg },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginVertical: 6 },
  backText: { fontFamily: fonts.semibold, fontSize: 28, lineHeight: 32, color: palette.ink },
  topTitle: { flex: 1, textAlign: "center", fontFamily: fonts.bold, fontSize: 17, lineHeight: 25, color: palette.ink },
  status: { alignSelf: "flex-start", backgroundColor: "#FEF5ED", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  statusText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 18, color: "#7C4902" },
  card: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, padding: 16, gap: 8 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  divider: { height: 1, backgroundColor: palette.border, marginVertical: 4 },
  name: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: palette.ink },
  nameSmall: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 20, color: palette.ink },
  caption: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: palette.inkMuted },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: palette.ink },
  cardTitle: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 24, color: palette.ink },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: palette.surface, alignItems: "center", justifyContent: "center" },
  avatarText: { fontFamily: fonts.bold, fontSize: 14, color: palette.primary },
  change: { gap: 2, paddingVertical: 2 },
  before: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: palette.inkMuted, textDecorationLine: "line-through" },
  after: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: palette.ink },
  extra: { fontFamily: fonts.semibold, fontSize: 12, color: "#7C4902" },
  clock: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: palette.inkMuted },
  hand: { position: "absolute", left: 9, width: 2, backgroundColor: palette.inkMuted, borderRadius: 1 },
  link: { fontFamily: fonts.bold, color: palette.primary, marginTop: 12 },
  actions: {
    position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: palette.bg,
    borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 17, paddingHorizontal: 24, gap: 8,
  },
  btn: { height: 48, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  btnPrimary: { backgroundColor: palette.primary },
  btnOutline: { borderWidth: 1, borderColor: "#7A7561" },
  btnText: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24, color: palette.ink },
});
