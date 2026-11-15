// Konfirmasi Pesanan & Alamat (Figma B5 · 642:4780). Dibangun dari metadata Figma (teks & urutan).
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { AppBar, BottomActions, Btn, Card, Divider, Row, kitStyles } from "@/components/kit";
import { ErrorText, Loading, Screen } from "@/components/ui";
import { ProductMiniThumb } from "@/features/catalog/ProductCard";
import { useOrder } from "@/features/orders/api";
import { formatDate } from "@/features/orders/quote";
import { formatAddress, useDefaultAddress, useOrderCosts } from "@/features/payment/api";
import { formatRupiahCompact } from "@/lib/format";
import { fonts, palette } from "@/theme";

export default function ConfirmOrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: order, isLoading } = useOrder(id);
  const address = useDefaultAddress();
  const costs = useOrderCosts(id);

  if (isLoading || address.isLoading) return <Loading />;
  if (!order) return <Screen><ErrorText>Pesanan tidak ditemukan.</ErrorText></Screen>;
  if (order.status !== "accepted" || order.dp_paid_at) {
    return <Screen><ErrorText>Pesanan ini tidak sedang menunggu pembayaran DP.</ErrorText></Screen>;
  }

  const a = address.data;
  const c = costs.data;
  const spec = [`${order.width_cm} × ${order.depth_cm} × ${order.height_cm} cm`, order.materials?.name].filter(Boolean).join(" · ");

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <AppBar title="Konfirmasi Pesanan" />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 130, gap: 16 }}>
        {/* Alamat pengiriman */}
        <Card>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ fontSize: 14 }}>📍</Text>
              <Text style={kitStyles.cardTitle}>Alamat pengiriman</Text>
            </View>
            <Pressable onPress={() => router.push({ pathname: "/address", params: a ? { id: a.id } : {} })}
                       hitSlop={12} accessibilityRole="button">
              <Text style={kitStyles.link}>{a ? "Ubah" : "Tambah"}</Text>
            </Pressable>
          </View>
          {a ? (
            <>
              <Text style={kitStyles.body}>{a.recipient_name} · {a.phone}</Text>
              <Text style={kitStyles.body}>{formatAddress(a)}</Text>
            </>
          ) : (
            <Text style={kitStyles.muted}>Belum ada alamat. Tambahkan alamat agar pengrajin tahu ke mana furnitur dikirim.</Text>
          )}
        </Card>

        {/* Pesanan */}
        <Card>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            {order.products?.id && <ProductMiniThumb product={{ id: order.products.id, category: order.products.category, thumbnail_path: order.products.thumbnail_path }} />}
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: fonts.bold, fontSize: 15, lineHeight: 22, color: palette.ink }}>{order.products?.name}</Text>
              <Text style={kitStyles.muted}>{spec}</Text>
            </View>
          </View>
          <Row label="Pengrajin" value={order.artisans?.workshop_name ?? "-"} />
          <Row label="Tenggat pengerjaan" value={order.due_date ? formatDate(order.due_date) : "Mengikuti pengrajin"} />
          <Row icon={<Text style={{ fontSize: 13 }}>🚚</Text>} label="Ongkir dihitung dari dimensi & berat"
               value={c ? formatRupiahCompact(c.shipping) : "…"} />
        </Card>

        {/* Rincian biaya */}
        <Card>
          <Row label="Harga furnitur" value={c ? formatRupiahCompact(c.furniture) : "…"} />
          <Row label="Ongkir" value={c ? formatRupiahCompact(c.shipping) : "…"} />
          <Divider />
          <Row label="Total" value={c ? formatRupiahCompact(c.total) : "…"} strong />
          <Row label="Bayar sekarang (DP)" value={c ? formatRupiahCompact(c.dp) : "…"} accent />
          <Row label="Pelunasan saat produksi selesai" value={c ? formatRupiahCompact(c.remaining) : "…"} />
        </Card>
        {costs.error && <ErrorText>Gagal menghitung biaya. Tarik untuk coba lagi.</ErrorText>}
      </ScrollView>

      <BottomActions>
        <Btn title={c ? `Lanjut bayar DP ${formatRupiahCompact(c.dp)}` : "Lanjut bayar DP"} disabled={!a || !c}
             onPress={() => router.push({ pathname: "/payment/[id]/dp", params: { id, addressId: a!.id } })} />
      </BottomActions>
    </View>
  );
}
