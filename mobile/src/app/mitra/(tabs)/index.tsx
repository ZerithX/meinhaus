// Mode Mitra · Beranda (Figma C1 `642:4958`): sapaan, kartu "Perlu direspons", dua kartu statistik, pesanan terbaru.
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { ScrollView, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MITRA_TAB_BAR_HEIGHT } from "@/components/MitraTabBar";
import { ProductMiniThumb } from "@/features/catalog/ProductCard";
import { orderNumber } from "@/features/orders/draft";
import { useArtisanDashboard } from "@/features/mitra/api";
import { useArtisanProfile } from "@/features/mitra/useArtisanProfile";
import { formatRupiahCompact } from "@/lib/format";
import { fonts, palette, radius } from "@/theme";

const logo = require("../../../../assets/brand/mark-meinhaus.png");
const bell = require("../../../../assets/beranda/icons/notifikasi.svg");

export default function MitraBeranda() {
  const insets = useSafeAreaInsets();
  const { data, isLoading } = useArtisanDashboard();
  const { data: profile } = useArtisanProfile();

  const greetingName = profile?.workshopName ?? profile?.fullName ?? "Mitra";
  const pendingBadge = data?.newCount ?? 0;
  const latest = data?.orders.slice(0, 3) ?? [];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={{
        paddingTop: insets.top + 8,
        paddingHorizontal: 16,
        paddingBottom: MITRA_TAB_BAR_HEIGHT + insets.bottom + 40,
        gap: 18,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header: logo + pill Mode Mitra + lonceng */}
      <View style={styles.header}>
        <Image source={logo} style={{ width: 34, height: 34 }} contentFit="contain" accessibilityLabel="meinhaus" />
        <View style={styles.modePill}>
          <Text style={styles.modePillText}>Mode Mitra</Text>
        </View>
        <View style={{ flex: 1 }} />
        <View style={styles.bellWrap}>
          <Image source={bell} style={{ width: 22, height: 22 }} contentFit="contain" />
          {pendingBadge > 0 && (
            <View style={styles.badge}><Text style={styles.badgeText}>{pendingBadge}</Text></View>
          )}
        </View>
      </View>

      <View style={{ gap: 4 }}>
        <Text style={styles.hi}>Halo, {greetingName}!</Text>
        <Text style={styles.hiSub}>Yuk, kelola pesanan dan pantau pekerjaanmu.</Text>
      </View>

      <Text style={styles.sectionTitle}>Ringkasan pesanan</Text>

      {/* Kartu utama: pesanan baru */}
      <LinearGradient
        colors={["#963417", "#963417", "#CF893A"]}
        locations={[0, 0.35, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <Pressable onPress={() => router.push("/mitra/pesanan")} accessibilityRole="button">
          <View style={styles.heroBadge}><Text style={styles.heroBadgeText}>Perlu direspons</Text></View>
          <Text style={styles.heroCount}>{isLoading ? "…" : `${pendingBadge} Pesanan Baru`}</Text>
          <Text style={styles.heroDesc}>Pembeli menunggu jawabanmu. Terima atau ajukan harga sebelum tenggat.</Text>
          <View style={styles.heroBtn}>
            <Text style={styles.heroBtnText}>Lihat Pesanan Baru</Text>
          </View>
        </Pressable>
      </LinearGradient>
      {/* Dua kartu statistik */}
      <View style={styles.statRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{data?.inProductionCount ?? 0}</Text>
          <Text style={styles.statLabel}>Sedang Dikerjakan</Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.min(100, ((data?.finishingCount ?? 0) / Math.max(1, (data?.inProductionCount ?? 0) + (data?.finishingCount ?? 0))) * 100)}%` }]} />
          </View>
          <Text style={styles.statHint}>{data?.finishingCount ?? 0} hampir selesai</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{data?.awaitingDpCount ?? 0}</Text>
          <Text style={styles.statLabel}>Menunggu Pelunasan</Text>
          <Text style={styles.statTotal}>Total {formatRupiahCompact(data?.awaitingDpTotal ?? 0)}</Text>
        </View>
      </View>

      {/* Pesanan terbaru */}
      <View>
        <View style={styles.listHead}>
          <Text style={styles.sectionTitle}>Pesanan Terbaru</Text>
          <Pressable onPress={() => router.push("/mitra/pesanan")} accessibilityRole="button">
            <Text style={styles.seeAll}>Lihat semua</Text>
          </Pressable>
        </View>
        {latest.length === 0 && !isLoading && (
          <Text style={styles.empty}>Belum ada pesanan masuk.</Text>
        )}
        <View style={{ gap: 10 }}>
          {latest.map((o) => (
            <Pressable key={o.id} onPress={() => router.push(`/mitra/order/${o.id}`)}
                       style={styles.orderCard} accessibilityRole="button">
              <ProductMiniThumb
                product={{ id: o.product_id, category: o.products?.category, thumbnail_path: o.products?.thumbnail_path }}
                size={64}
              />
              <View style={{ flex: 1, gap: 2 }}>
                {o.status === "submitted" && <View style={styles.newTag}><Text style={styles.newTagText}>Baru</Text></View>}
                <Text style={styles.orderName} numberOfLines={1}>{o.products?.name ?? "Produk"}</Text>
                <Text style={styles.orderMeta}>
                  {orderNumber(o.id)} · {formatRupiahCompact(o.final_price ?? o.estimated_price)}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  modePill: { backgroundColor: "#E3EFE9", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  modePillText: { fontFamily: fonts.semibold, fontSize: 12, color: "#2F5D50" },
  bellWrap: { width: 44, height: 44, borderRadius: 999, backgroundColor: palette.surface, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", top: 2, right: 2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: "#2F5D50", alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  badgeText: { fontFamily: fonts.bold, fontSize: 10, color: "#FFFFFF" },
  hi: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 32, color: palette.ink },
  hiSub: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: palette.inkMuted },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 17, color: palette.ink },
  hero: { borderRadius: radius.lg, padding: 16, gap: 8 },
  heroBadge: { alignSelf: "flex-end", backgroundColor: "#EAF1FF", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  heroBadgeText: { fontFamily: fonts.semibold, fontSize: 11, color: "#2D5AA8" },
  heroCount: { fontFamily: fonts.bold, fontSize: 22, color: palette.onPrimary, textAlign: "right" },
  heroDesc: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: palette.onPrimaryMuted, textAlign: "right" },
  heroBtn: { marginTop: 4, alignSelf: "flex-end", backgroundColor: "#FFFFFF", borderRadius: radius.sm, paddingHorizontal: 20, paddingVertical: 12 },
  heroBtnText: { fontFamily: fonts.semibold, fontSize: 14, color: palette.primary },
  statRow: { flexDirection: "row", gap: 12 },
  statCard: { flex: 1, minWidth: 0, backgroundColor: "#F8EFE0", borderRadius: radius.md, padding: 14, gap: 6 },
  statValue: { fontFamily: fonts.bold, fontSize: 22, color: palette.ink },
  statLabel: { fontFamily: fonts.semibold, fontSize: 13, color: palette.ink },
  progressTrack: { height: 6, borderRadius: 3, backgroundColor: "#EAD2B0", overflow: "hidden", marginTop: 2 },
  progressFill: { height: 6, backgroundColor: "#2F5D50" },
  statHint: { fontFamily: fonts.regular, fontSize: 11, color: palette.inkMuted },
  statTotal: { fontFamily: fonts.regular, fontSize: 12, color: palette.inkMuted, marginTop: 2 },
  listHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  seeAll: { fontFamily: fonts.semibold, fontSize: 12, color: palette.inkMuted },
  empty: { fontFamily: fonts.regular, fontSize: 13, color: palette.inkMuted },
  orderCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#F8EFE0", borderRadius: radius.md, padding: 12 },
  newTag: { alignSelf: "flex-start", backgroundColor: "#EAF1FF", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 },
  newTagText: { fontFamily: fonts.semibold, fontSize: 10, color: "#2D5AA8" },
  orderName: { fontFamily: fonts.bold, fontSize: 15, color: palette.ink },
  orderMeta: { fontFamily: fonts.regular, fontSize: 12, color: palette.inkMuted },
});
