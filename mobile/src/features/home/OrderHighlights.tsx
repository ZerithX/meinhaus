// Beranda (pengguna login): banner usulan harga (Figma 642:4345 "Banner · Usulan harga")
// & kartu "Pesanan aktif". Dibangun dari metadata Figma — salin teks diusulkan.
import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ProductMiniThumb } from "@/features/catalog/ProductCard";
import { compareQuote, formatDate } from "@/features/orders/quote";
import { formatRupiahCompact } from "@/lib/format";
import { fonts, palette, radius, type } from "@/theme";
import { ORDER_STATUS_LABEL, type Order, type OrderStatus } from "@/types/domain";

const icons = {
  notifikasi: require("../../../assets/beranda/icons/notifikasi.svg"),
  chevron: require("../../../assets/beranda/icons/chevron-kanan.svg"),
};

const ACTIVE: OrderStatus[] = ["submitted", "quoted", "accepted", "in_production", "finishing", "shipped"];
const PROGRESS: Record<OrderStatus, number> = {
  submitted: 0.15, quoted: 0.3, accepted: 0.45, in_production: 0.6, finishing: 0.8, shipped: 0.92,
  completed: 1, rejected: 0, cancelled: 0,
};

export function QuoteBanner({ order, onPress }: { order: Order; onPress: () => void }) {
  const q = compareQuote(order);
  const mitra = order.artisans?.workshop_name ?? "Pengrajin";
  return (
    <Pressable style={styles.banner} onPress={onPress} accessibilityRole="button"
               accessibilityLabel={`Usulan harga untuk ${order.products?.name}. Ketuk untuk meninjau.`}>
      <View style={styles.iconCircle}>
        <Image source={icons.notifikasi} style={{ width: 22, height: 22 }} tintColor={palette.onPrimary} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={styles.bannerTitle}>Usulan harga untuk {order.products?.name} sudah masuk</Text>
        <Text style={styles.bannerBody}>
          {mitra} mengusulkan {formatRupiahCompact(q.priceAfter)}
          {q.dueAfter ? `, selesai ${formatDate(q.dueAfter)}` : ""}. Tinjau dan beri jawabanmu.
        </Text>
      </View>
      <Image source={icons.chevron} style={{ width: 20, height: 20 }} />
    </Pressable>
  );
}

export function ActiveOrders({ orders, onOpen, onSeeAll }: {
  orders: Order[]; onOpen: (o: Order) => void; onSeeAll: () => void;
}) {
  const active = orders.filter((o) => ACTIVE.includes(o.status)).slice(0, 1);
  if (active.length === 0) return null;
  return (
    <View style={{ gap: 12 }}>
      <View style={styles.header}>
        <Text style={type.heading2}>Pesanan aktif</Text>
        <Pressable onPress={onSeeAll} style={{ minHeight: 44, justifyContent: "center" }}>
          <Text style={styles.seeAll}>Lihat semua</Text>
        </Pressable>
      </View>
      {active.map((o) => (
        <Pressable key={o.id} style={styles.orderCard} onPress={() => onOpen(o)} accessibilityRole="button">
          {o.products?.id && (
            <ProductMiniThumb size={72}
                              product={{ id: o.products.id, category: o.products.category, thumbnail_path: o.products.thumbnail_path }} />
          )}
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={styles.orderName} numberOfLines={1}>{o.products?.name}</Text>
            <Text style={styles.orderStage}>Tahap: {ORDER_STATUS_LABEL[o.status]}</Text>
            <View style={styles.track}><View style={[styles.fill, { width: `${PROGRESS[o.status] * 100}%` }]} /></View>
          </View>
          <Image source={icons.chevron} style={{ width: 20, height: 20 }} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: radius.lg,
    backgroundColor: "#FEE8DE", borderWidth: 1, borderColor: palette.primary,
  },
  iconCircle: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: palette.primary, alignItems: "center", justifyContent: "center",
  },
  bannerTitle: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 24, color: palette.ink },
  bannerBody: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, color: palette.inkMuted },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  seeAll: { fontFamily: fonts.regular, fontSize: 13, color: palette.inkMuted, textDecorationLine: "underline" },
  orderCard: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 13, borderRadius: radius.md,
    backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border,
  },
  orderName: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: palette.ink },
  orderStage: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: palette.inkMuted },
  track: { height: 4, borderRadius: 2, backgroundColor: palette.border, overflow: "hidden" },
  fill: { height: 4, borderRadius: 2, backgroundColor: "#1D672F" },
});
