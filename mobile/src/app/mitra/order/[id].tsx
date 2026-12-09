// Mode Mitra · Detail Pesanan (Figma C1 `642:4999`): spesifikasi, harga, aksi sesuai status.
import { router, useLocalSearchParams } from "expo-router";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppBar, BottomActions, Btn, Card, Divider, Row } from "@/components/kit";
import { ProductMiniThumb } from "@/features/catalog/ProductCard";
import { orderNumber } from "@/features/orders/draft";
import {
  artisanErrorText, useAcceptOrder, useArtisanOrder, useArtisanSetStatus, useArtisanOrderEvents,
} from "@/features/mitra/api";
import { formatDateTime, formatRupiah, formatRupiahCompact } from "@/lib/format";
import { fonts, palette, radius } from "@/theme";
import type { OrderStatus } from "@/types/domain";

const STATUS_LABEL: Partial<Record<OrderStatus, string>> = {
  submitted: "Pesanan Baru",
  quoted: "Menunggu persetujuan",
  accepted: "Disetujui · menunggu DP",
  in_production: "Dikerjakan",
  finishing: "Finishing",
  shipped: "Dikirim",
  completed: "Selesai",
  rejected: "Ditolak",
  cancelled: "Dibatalkan",
};

export default function MitraOrderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: order, isLoading, error } = useArtisanOrder(id);
  const { data: events } = useArtisanOrderEvents(id);
  const setStatus = useArtisanSetStatus(id);
  const acceptOrder = useAcceptOrder(id);

  if (isLoading) return <Screen><AppBar title="Detail Pesanan" /><Text style={styles.muted}>Memuat…</Text></Screen>;
  if (error || !order) return <Screen><AppBar title="Detail Pesanan" /><Text style={styles.err}>Pesanan tidak ditemukan.</Text></Screen>;

  const price = Number(order.final_price ?? order.estimated_price);

  function update(status: OrderStatus, note: string, confirmText?: string) {
    const run = () =>
      setStatus.mutate({ status, note }, {
        onError: (e) => Alert.alert("Gagal", artisanErrorText(e instanceof Error ? e.message : "")),
      });
    if (!confirmText) return run();
    Alert.alert(status === "rejected" ? "Tolak Pesanan" : "Konfirmasi", confirmText, [
      { text: "Batal" }, { text: "Ya, lanjutkan", onPress: run },
    ]);
  }

  const photo = order.dp_paid_at;

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <AppBar title="Detail Pesanan" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 210, gap: 14 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View style={[styles.tag, order.status === "submitted" && styles.tagNew]}>
            <Text style={[styles.tagText, order.status === "submitted" && styles.tagTextNew]}>
              {STATUS_LABEL[order.status] ?? order.status}
            </Text>
          </View>
          <Text style={styles.muted}>Masuk {formatDateTime(order.created_at)}</Text>
        </View>

        <Card>
          <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
            <ProductMiniThumb
              product={{ id: order.product_id, category: order.products?.category, thumbnail_path: order.products?.thumbnail_path }}
              size={72}
            />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.name}>{order.products?.name ?? "Produk"}</Text>
              <Text style={styles.muted}>{orderNumber(order.id)}</Text>
              <Text style={styles.price}>{formatRupiah(price)}</Text>
            </View>
          </View>
          <Divider />
          <Row label="Ukuran" value={`${order.width_cm} × ${order.depth_cm} × ${order.height_cm} cm`} />
          <Row label="Material" value={order.materials?.name ?? "-"} />
          {order.notes ? <Row label="Catatan pembeli" value={order.notes} /> : null}
          <Row label="DP dibayar" value={photo ? "Sudah" : "Belum"} accent={!!photo} />
        </Card>

        {events && events.length > 0 && (
          <Card>
            <Text style={styles.section}>Riwayat</Text>
            {events.map((ev) => (
              <View key={ev.id} style={{ gap: 2, paddingVertical: 4 }}>
                <Text style={styles.evTitle}>{STATUS_LABEL[ev.status] ?? ev.status}</Text>
                <Text style={styles.muted}>{formatDateTime(ev.created_at)}{ev.note ? ` · ${ev.note}` : ""}</Text>
              </View>
            ))}
          </Card>
        )}
      </ScrollView>

      <BottomActions>
        {order.status === "submitted" && (
          <>
            <Btn
              title="Terima Pesanan"
              loading={acceptOrder.isPending}
              onPress={() => Alert.alert(
                "Terima Pesanan",
                `Terima pesanan pada harga sistem ${formatRupiah(price)}? Pembeli lalu diminta membayar DP.`,
                [
                  { text: "Batal" },
                  {
                    text: "Ya, terima",
                    onPress: () => acceptOrder.mutate(undefined, {
                      onError: (e) => Alert.alert("Gagal", artisanErrorText(e instanceof Error ? e.message : "")),
                    }),
                  },
                ],
              )}
            />
            <Btn
              title="Ajukan Perubahan Harga"
              variant="outline"
              onPress={() => router.push(`/mitra/order/${order.id}/harga`)}
            />
            <Btn
              title="Tolak Pesanan"
              variant="text"
              onPress={() => update("rejected", "Ditolak pengrajin", "Pesanan akan ditolak. Pembeli akan mendapat pemberitahuan.")}
            />
          </>
        )}

        {order.status === "quoted" && (
          <>
            <Text style={styles.waiting}>Usulan harga terkirim. Menunggu keputusan pembeli.</Text>
            <Btn
              title="Ubah Usulan"
              variant="outline"
              onPress={() => router.push(`/mitra/order/${order.id}/harga`)}
            />
          </>
        )}

        {(order.status === "accepted" || order.status === "in_production" || order.status === "finishing") && (
          <>
            {order.status === "accepted" && !photo && (
              <Text style={styles.waiting}>Menunggu pembeli membayar DP sebelum produksi bisa dimulai.</Text>
            )}
            <Btn
              title={order.status === "accepted" ? "Mulai Produksi" : "Update Progres"}
              onPress={() => router.push(`/mitra/order/${order.id}/progres`)}
            />
          </>
        )}

        {(order.status === "completed" || order.status === "rejected" || order.status === "cancelled") && (
          <Text style={styles.waiting}>
            {order.status === "completed" ? "Pesanan selesai." : STATUS_LABEL[order.status]}
          </Text>
        )}

        <Btn title="Chat pembeli" variant="outline" onPress={() => router.push(`/mitra/chat/${order.id}`)} />
      </BottomActions>
    </View>
  );
}

function Screen({ children }: { children: React.ReactNode }) {
  return <View style={{ flex: 1, backgroundColor: palette.bg }}>{children}</View>;
}

const styles = StyleSheet.create({
  tag: { backgroundColor: "#E7EFEA", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  tagNew: { backgroundColor: "#EAF1FF" },
  tagText: { fontFamily: fonts.semibold, fontSize: 11, color: "#2F5D50" },
  tagTextNew: { color: "#2D5AA8" },
  name: { fontFamily: fonts.bold, fontSize: 16, color: palette.ink },
  price: { fontFamily: fonts.bold, fontSize: 16, color: palette.primary, marginTop: 2 },
  section: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink },
  evTitle: { fontFamily: fonts.semibold, fontSize: 13, color: palette.ink },
  muted: { fontFamily: fonts.regular, fontSize: 12, color: palette.inkMuted },
  err: { fontFamily: fonts.medium, fontSize: 13, color: palette.danger, padding: 16 },
  waiting: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: palette.inkMuted, textAlign: "center", paddingVertical: 6 },
});
