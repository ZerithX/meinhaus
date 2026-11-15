// Pesanan Berhasil Dibuat (Figma B5 · 642:4871).
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomActions, Btn, Card, Row } from "@/components/kit";
import { Loading } from "@/components/ui";
import { useOrder } from "@/features/orders/api";
import { orderNumber } from "@/features/orders/draft";
import { compareQuote, formatDate } from "@/features/orders/quote";
import { useOrderCosts } from "@/features/payment/api";
import { formatRupiahCompact } from "@/lib/format";
import { fonts, palette } from "@/theme";

const centang = require("../../../../assets/auth/centang.svg");

export default function PaymentSuccessScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { data: order } = useOrder(id);
  const costs = useOrderCosts(id);
  if (!order) return <Loading />;

  const q = compareQuote(order);
  const mitra = order.artisans?.workshop_name ?? "Pengrajin";

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: insets.top + 116, paddingBottom: 170, gap: 16 }}>
        <View style={{ alignItems: "center", gap: 8 }}>
          <View style={styles.icon}><Image source={centang} style={{ width: 40, height: 40 }} /></View>
          <Text style={styles.title}>Pesanan berhasil dibuat</Text>
          <Text style={styles.body}>
            DP {formatRupiahCompact(order.dp_amount)} diterima dan ditahan aman. {mitra} akan mulai menyiapkan bahan.
          </Text>
        </View>
        <Card>
          <Row label="Nomor pesanan" value={orderNumber(order.id)} />
          <Row label="Perkiraan selesai" value={`±${formatDate(q.dueAfter ?? q.dueBefore)}`} />
          <Row label="Pelunasan" value={`${costs.data ? formatRupiahCompact(costs.data.remaining) : "…"} · saat produksi selesai`} />
        </Card>
      </ScrollView>
      <BottomActions>
        <Btn title="Lacak pesanan" onPress={() => router.replace(`/order/${id}`)} />
        <Btn title="Kembali ke Beranda" variant="text" onPress={() => router.dismissTo("/")} />
      </BottomActions>
    </View>
  );
}

const styles = StyleSheet.create({
  icon: { width: 80, height: 80, borderRadius: 40, backgroundColor: "#F2F9F2", alignItems: "center", justifyContent: "center" },
  title: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 32, color: palette.ink, textAlign: "center" },
  body: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: palette.inkMuted, textAlign: "center" },
});
