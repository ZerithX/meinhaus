// Tab Pesanan (IA: "Pesanan — status produksi dan chat bantuan").
// Tidak ada frame Figma khusus → mengikuti design system (chip Jelajahi, kartu & progres Beranda).
import { Image } from "expo-image";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LoginPrompt } from "@/components/LoginPrompt";
import { TAB_BAR_HEIGHT } from "@/components/TabBar";
import { ErrorText, Loading } from "@/components/ui";
import { useSession } from "@/features/auth/useSession";
import { ProductMiniThumb } from "@/features/catalog/ProductCard";
import { useMyOrders } from "@/features/orders/api";
import { orderNumber } from "@/features/orders/draft";
import { presentOrder, TONE_COLORS } from "@/features/orders/presentation";
import { formatDate } from "@/features/orders/quote";
import { formatRupiahCompact } from "@/lib/format";
import { fonts, palette, radius } from "@/theme";
import type { Order } from "@/types/domain";

const chevron = require("../../../assets/beranda/icons/chevron-kanan.svg");

const FILTERS = [
  { key: "all", label: "Semua" },
  { key: "action", label: "Perlu tindakan" },
  { key: "active", label: "Berjalan" },
  { key: "done", label: "Selesai" },
  { key: "closed", label: "Dibatalkan" },
] as const;
type FilterKey = (typeof FILTERS)[number]["key"];

export default function OrdersScreen() {
  const session = useSession();
  if (session === undefined) return null;
  if (!session) return <LoginPrompt title="Pesanan" message="Masuk untuk melihat status pesanan dan chat dengan pengrajin." />;
  return <OrdersList />;
}

function OrdersList() {
  const insets = useSafeAreaInsets();
  const { data, isLoading, error, refetch, isRefetching } = useMyOrders();
  const [filter, setFilter] = useState<FilterKey>("all");

  const counts = useMemo(() => {
    const c: Record<FilterKey, number> = { all: 0, action: 0, active: 0, done: 0, closed: 0 };
    data?.forEach((o) => { c.all++; c[presentOrder(o).group]++; });
    return c;
  }, [data]);
  const list = (data ?? []).filter((o) => filter === "all" || presentOrder(o).group === filter);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, gap: 14, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 40 }}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { refetch(); }} tintColor={palette.primary} />}
    >
      <Text style={styles.title}>Pesanan</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }}
                  contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        {FILTERS.map((f) => {
          const active = f.key === filter;
          const n = counts[f.key];
          return (
            <Pressable key={f.key} onPress={() => setFilter(f.key)} style={[styles.chip, active && styles.chipActive]}
                       accessibilityRole="button" accessibilityState={{ selected: active }}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {f.label}{n > 0 && f.key !== "all" ? ` (${n})` : ""}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {isLoading && <Loading />}
      {error && <ErrorText>Gagal memuat pesanan. Tarik ke bawah untuk coba lagi.</ErrorText>}

      {data && list.length === 0 && (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>{filter === "all" ? "Belum ada pesanan" : "Tidak ada pesanan di sini"}</Text>
          <Text style={styles.emptyBody}>
            {filter === "all" ? "Pilih furnitur, cek ukurannya di ruanganmu, lalu kirim spesifikasi ke pengrajin." : "Coba filter lain."}
          </Text>
          {filter === "all" && (
            <Pressable style={styles.emptyBtn} onPress={() => router.push("/jelajahi")}>
              <Text style={styles.emptyBtnText}>Jelajahi furnitur</Text>
            </Pressable>
          )}
        </View>
      )}

      {list.map((o) => <OrderCard key={o.id} order={o} />)}

      {/* Chat bantuan (IA) */}
      <Pressable style={styles.help} accessibilityRole="button"
                 onPress={() => Alert.alert("Bantuan meinhaus", "Chat dengan Tim meinhaus segera hadir. Untuk pertanyaan pesanan, gunakan chat pengrajin di halaman pesanan.")}>
        <View style={styles.helpIcon}><Text style={{ fontSize: 18 }}>💬</Text></View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.helpTitle}>Butuh bantuan?</Text>
          <Text style={styles.helpBody}>Tanya Tim meinhaus soal pembayaran, pengiriman, atau kendala pesanan.</Text>
        </View>
        <Image source={chevron} style={{ width: 20, height: 20 }} />
      </Pressable>
    </ScrollView>
  );
}

function OrderCard({ order: o }: { order: Order }) {
  const p = presentOrder(o);
  const tone = TONE_COLORS[p.tone];
  const showProgress = p.group === "active" || p.group === "action";
  return (
    <Pressable style={styles.card} onPress={() => router.push(`/order/${o.id}`)} accessibilityRole="button"
               accessibilityLabel={`${o.products?.name}, ${p.label}`}>
      <View style={{ flexDirection: "row", gap: 12 }}>
        {o.products?.id && <ProductMiniThumb size={64} product={{ id: o.products.id, category: o.products.category, thumbnail_path: o.products.thumbnail_path }} />}
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
            <Text style={styles.name} numberOfLines={1}>{o.products?.name}</Text>
            <Text style={styles.price}>{formatRupiahCompact(o.final_price ?? o.estimated_price)}</Text>
          </View>
          <Text style={styles.meta}>{orderNumber(o.id)} · {formatDate(o.created_at)}</Text>
          <View style={[styles.status, { backgroundColor: tone.bg }]}>
            <Text style={[styles.statusText, { color: tone.fg }]}>{p.label}</Text>
          </View>
        </View>
      </View>
      {showProgress && (
        <View style={styles.track}><View style={[styles.fill, { width: `${p.progress * 100}%` }]} /></View>
      )}
      {p.action && (
        <Pressable style={styles.action} onPress={() => router.push(p.action!.href)} accessibilityRole="button">
          <Text style={styles.actionText}>{p.action.label}</Text>
          <Image source={chevron} style={{ width: 18, height: 18 }} tintColor={palette.onPrimary} />
        </Pressable>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 35, color: palette.ink },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: palette.border },
  chipActive: { backgroundColor: palette.primary, borderColor: palette.primary },
  chipText: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 19, color: palette.ink },
  chipTextActive: { fontFamily: fonts.bold, color: palette.onPrimary },
  card: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, padding: 14, gap: 12 },
  name: { flex: 1, fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: palette.ink },
  price: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 20, color: palette.primary },
  meta: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: palette.inkMuted },
  status: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  statusText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 18 },
  track: { height: 4, borderRadius: 2, backgroundColor: palette.border, overflow: "hidden" },
  fill: { height: 4, borderRadius: 2, backgroundColor: "#1D672F" },
  action: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, height: 40,
    borderRadius: radius.sm, backgroundColor: palette.primary,
  },
  actionText: { fontFamily: fonts.semibold, fontSize: 14, color: palette.onPrimary },
  empty: { alignItems: "center", gap: 8, paddingVertical: 40, paddingHorizontal: 24 },
  emptyTitle: { fontFamily: fonts.bold, fontSize: 17, color: palette.ink },
  emptyBody: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: palette.inkMuted, textAlign: "center" },
  emptyBtn: { marginTop: 8, height: 44, paddingHorizontal: 20, borderRadius: radius.sm, backgroundColor: palette.primary, justifyContent: "center" },
  emptyBtnText: { fontFamily: fonts.semibold, fontSize: 15, color: palette.onPrimary },
  help: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: radius.md,
    backgroundColor: palette.surface, marginTop: 8,
  },
  helpIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  helpTitle: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 20, color: palette.ink },
  helpBody: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: palette.inkMuted },
});
