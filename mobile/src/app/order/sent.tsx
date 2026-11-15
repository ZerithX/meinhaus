// Spesifikasi Terkirim · Menunggu harga (Figma B3 · 642:2625) + state toast akun dibuat (642:2668).
// Dibangun dari metadata Figma; label tombol bawah mengikuti asumsi — cek ulang ke Figma.
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Loading } from "@/components/ui";
import { orderNumber } from "@/features/orders/draft";
import { useOrder } from "@/features/orders/api";
import { fonts, palette, radius } from "@/theme";
import type { OrderStatus } from "@/types/domain";

const centang = require("../../../assets/auth/centang.svg");

const STEPS = [
  "Spesifikasi terkirim",
  "Menunggu harga & tenggat dari pengrajin",
  "Setujui harga",
  "Bayar DP",
  "Pengerjaan",
];

/** Indeks tahap aktif (0-based) dari status pesanan. */
function activeStep(status: OrderStatus): number {
  switch (status) {
    case "submitted": return 1;
    case "quoted": return 2;
    case "accepted": return 3; // DP belum ada di DB → setelah setuju dianggap tahap bayar DP
    case "in_production": case "finishing": case "shipped": case "completed": return 4;
    default: return 1;
  }
}

export default function OrderSentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { data: order, isLoading } = useOrder(id);
  if (isLoading || !order) return <Loading />;

  const active = activeStep(order.status);
  const artisan = order.artisans?.workshop_name ?? "pengrajin";
  const close = () => router.dismissTo("/");

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <View style={[styles.appBar, { paddingTop: insets.top }]}>
        <Pressable style={styles.iconBtn} onPress={close} accessibilityLabel="Tutup">
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 20, paddingBottom: 160, gap: 16 }}>
        <View style={{ alignItems: "center", gap: 8 }}>
          <View style={styles.successIcon}>
            <Image source={centang} style={{ width: 36, height: 36 }} />
          </View>
          <Text style={styles.title}>Spesifikasi terkirim ke {artisan}</Text>
          <Text style={styles.subtitle}>
            Pengrajin akan mengajukan harga dan tenggat pengerjaan. Kamu akan dapat notifikasi saat usulannya masuk.
          </Text>
        </View>

        <View style={styles.card} accessibilityLabel="Tahapan pesanan">
          <Text style={styles.cardTitle}>Pesanan {orderNumber(order.id)}</Text>
          {STEPS.map((label, i) => {
            const done = i < active;
            const current = i === active;
            return (
              <View key={label} style={styles.step} accessibilityState={{ selected: current }}>
                <View style={[styles.stepDot, done && styles.stepDone, current && styles.stepCurrent]}>
                  {done ? <Image source={centang} style={{ width: 16, height: 16 }} tintColor="#FFFFFF" />
                        : <Text style={[styles.stepNum, current && { color: palette.onPrimary }]}>{i + 1}</Text>}
                </View>
                <Text style={[styles.stepLabel, (done || current) && { color: palette.ink, fontFamily: fonts.semibold }]}>
                  {label}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <Pressable style={styles.primaryBtn} accessibilityRole="button"
                   onPress={() => router.replace(`/order/${order.id}`)}>
          <Text style={styles.primaryText}>Lihat status pesanan</Text>
        </Pressable>
        <Pressable style={styles.textBtn} onPress={close} accessibilityRole="button">
          <Text style={styles.textBtnText}>Kembali ke Beranda</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  appBar: { flexDirection: "row", paddingHorizontal: 8, backgroundColor: palette.bg },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginVertical: 6 },
  closeText: { fontSize: 20, color: palette.ink },
  successIcon: {
    width: 72, height: 72, borderRadius: 36, backgroundColor: "#F2F9F2", alignItems: "center", justifyContent: "center",
  },
  title: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 29, color: palette.ink, textAlign: "center" },
  subtitle: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: palette.inkMuted, textAlign: "center" },
  card: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, padding: 16 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 19, color: palette.ink },
  step: { flexDirection: "row", alignItems: "center", gap: 12, height: 40 },
  stepDot: {
    width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: "#C5BA9E",
    alignItems: "center", justifyContent: "center", backgroundColor: palette.bg,
  },
  stepDone: { backgroundColor: "#1D672F", borderColor: "#1D672F" },
  stepCurrent: { backgroundColor: palette.primary, borderColor: palette.primary },
  stepNum: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, color: palette.inkMuted },
  stepLabel: { flex: 1, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: palette.inkMuted },
  actions: {
    position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: palette.bg,
    borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 13, paddingHorizontal: 16, gap: 8,
  },
  primaryBtn: { height: 48, borderRadius: radius.sm, backgroundColor: palette.primary, alignItems: "center", justifyContent: "center" },
  primaryText: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24, color: palette.onPrimary },
  textBtn: { height: 44, alignItems: "center", justifyContent: "center" },
  textBtnText: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22, color: palette.ink },
});
