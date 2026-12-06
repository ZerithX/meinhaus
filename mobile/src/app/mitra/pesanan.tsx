// Mode Mitra · Daftar seluruh pesanan (dibuka dari "Lihat semua"/"Lihat Pesanan Baru").
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppBar } from "@/components/kit";
import { ProductMiniThumb } from "@/features/catalog/ProductCard";
import { orderNumber } from "@/features/orders/draft";
import { useArtisanDashboard } from "@/features/mitra/api";
import { formatDateTime, formatRupiahCompact } from "@/lib/format";
import { fonts, palette, radius } from "@/theme";
import type { OrderStatus } from "@/types/domain";

const FILTERS: { key: string; label: string; statuses: OrderStatus[] }[] = [
  { key: "new", label: "Perlu tindakan", statuses: ["submitted"] },
  { key: "quoted", label: "Menunggu pembeli", statuses: ["quoted"] },
  { key: "active", label: "Dikerjakan", statuses: ["accepted", "in_production", "finishing"] },
  { key: "done", label: "Selesai / Batal", statuses: ["shipped", "completed", "rejected", "cancelled"] },
];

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

export default function MitraPesananList() {
  const { data, isLoading, error } = useArtisanDashboard();
  const [filter, setFilter] = useState("new");
  const active = FILTERS.find((f) => f.key === filter)!;
  const all = data?.orders ?? [];
  const list = all.filter((o) => active.statuses.includes(o.status));

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <AppBar title="Pesanan" />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40, gap: 14 }}
        showsVerticalScrollIndicator={false}
      >
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }}
                    contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
          {FILTERS.map((f) => {
            const on = f.key === filter;
            const count = all.filter((o) => f.statuses.includes(o.status)).length;
            return (
              <Pressable key={f.key} onPress={() => setFilter(f.key)}
                         style={[styles.chip, on && styles.chipActive]}
                         accessibilityRole="button" accessibilityState={{ selected: on }}>
                <Text style={[styles.chipText, on && styles.chipTextActive]}>{f.label} ({count})</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {isLoading && <Text style={styles.muted}>Memuat…</Text>}
        {error && <Text style={styles.err}>Gagal memuat pesanan.</Text>}
        {!isLoading && list.length === 0 && <Text style={styles.muted}>Tidak ada pesanan di bagian ini.</Text>}

        <View style={{ gap: 10 }}>
          {list.map((o) => (
            <Pressable key={o.id} onPress={() => router.push(`/mitra/order/${o.id}`)}
                       style={styles.card} accessibilityRole="button">
              <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
                <ProductMiniThumb
                  product={{ id: o.product_id, category: o.products?.category, thumbnail_path: o.products?.thumbnail_path }}
                  size={60}
                />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.name} numberOfLines={1}>{o.products?.name ?? "Produk"}</Text>
                  <Text style={styles.meta}>{orderNumber(o.id)} · {formatDateTime(o.created_at)}</Text>
                </View>
                <Text style={styles.price}>{formatRupiahCompact(o.final_price ?? o.estimated_price)}</Text>
              </View>
              <View style={[styles.statusTag, o.status === "submitted" && styles.statusTagNew]}>
                <Text style={[styles.statusText, o.status === "submitted" && styles.statusTextNew]}>
                  {STATUS_LABEL[o.status] ?? o.status}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: palette.border },
  chipActive: { backgroundColor: palette.primary, borderColor: palette.primary },
  chipText: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink },
  chipTextActive: { fontFamily: fonts.bold, color: palette.onPrimary },
  card: { backgroundColor: "#F8EFE0", borderRadius: radius.md, padding: 12, gap: 8 },
  name: { fontFamily: fonts.bold, fontSize: 15, color: palette.ink },
  meta: { fontFamily: fonts.regular, fontSize: 11, color: palette.inkMuted },
  price: { fontFamily: fonts.bold, fontSize: 14, color: palette.primary },
  statusTag: { alignSelf: "flex-start", backgroundColor: "#E7EFEA", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  statusTagNew: { backgroundColor: "#EAF1FF" },
  statusText: { fontFamily: fonts.semibold, fontSize: 11, color: "#2F5D50" },
  statusTextNew: { color: "#2D5AA8" },
  muted: { fontFamily: fonts.regular, fontSize: 13, color: palette.inkMuted },
  err: { fontFamily: fonts.medium, fontSize: 13, color: palette.danger },
});
