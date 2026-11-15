// Pembayaran DP (Figma B5 · 642:4838). SIMULASI: belum terhubung payment gateway (Midtrans/Xendit).
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppBar, BottomActions, Btn, Card, kitStyles } from "@/components/kit";
import { ErrorText, Loading, Screen } from "@/components/ui";
import { useOrder } from "@/features/orders/api";
import { orderNumber } from "@/features/orders/draft";
import { InfoNote } from "@/features/orders/QuoteSheets";
import { PAYMENT_LABEL, type PaymentMethod, useOrderCosts, usePayDp } from "@/features/payment/api";
import { formatRupiahCompact } from "@/lib/format";
import { fonts, palette, radius } from "@/theme";

const METHODS: { key: PaymentMethod; hint: string }[] = [
  { key: "qris", hint: "Scan dari aplikasi bank atau e-wallet apa pun" },
  { key: "va", hint: "BCA, BNI, BRI, Mandiri" },
  { key: "ewallet", hint: "GoPay, OVO, DANA, ShopeePay" },
];

export default function PayDpScreen() {
  const { id, addressId } = useLocalSearchParams<{ id: string; addressId: string }>();
  const { data: order, isLoading } = useOrder(id);
  const costs = useOrderCosts(id);
  const pay = usePayDp(id);
  const [method, setMethod] = useState<PaymentMethod>("qris");

  if (isLoading) return <Loading />;
  if (!order) return <Screen><ErrorText>Pesanan tidak ditemukan.</ErrorText></Screen>;
  const dp = costs.data?.dp;

  async function doPay() {
    try {
      await pay.mutateAsync({ addressId, method });
      router.dismissTo("/");
      router.push({ pathname: "/payment/[id]/success", params: { id } });
    } catch (e) {
      Alert.alert("Pembayaran gagal", e instanceof Error ? e.message : "Coba lagi.");
    }
  }

  function confirm() {
    const msg = `Ini demo — tidak ada uang yang ditarik. Tandai DP ${formatRupiahCompact(dp)} via ${PAYMENT_LABEL[method]} sebagai dibayar?`;
    // Alert berisi tombol tidak didukung di web → pakai window.confirm
    if (Platform.OS === "web") { if (globalThis.confirm?.(msg)) doPay(); return; }
    // Demo: konfirmasi pembayaran tiruan sebelum memanggil server.
    Alert.alert(
      "Simulasi pembayaran",
      msg,
      [
        { text: "Batal" },
        {
          text: "Bayar", onPress: doPay,
        },
      ],
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <AppBar title="Bayar DP" />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 130, gap: 16 }}>
        <Card>
          <Text style={kitStyles.muted}>Bayar DP sekarang</Text>
          <Text style={styles.amount}>{dp != null ? formatRupiahCompact(dp) : "…"}</Text>
          <Text style={kitStyles.muted}>Pesanan {orderNumber(order.id)} · {order.products?.name}</Text>
        </Card>

        <InfoNote compact>
          Dana ditahan lewat mitra pembayaran berizin BI dan baru diteruskan ke pengrajin setelah tahap pengerjaan berjalan.
        </InfoNote>

        <View style={{ gap: 8 }} accessibilityRole="radiogroup">
          <Text style={kitStyles.cardTitle}>Metode pembayaran</Text>
          {METHODS.map((m) => {
            const selected = m.key === method;
            return (
              <Pressable key={m.key} onPress={() => setMethod(m.key)} accessibilityRole="radio" accessibilityState={{ selected }}
                         style={[styles.method, selected && styles.methodSelected]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.methodTitle, selected && { color: palette.primary }]}>{PAYMENT_LABEL[m.key]}</Text>
                  <Text style={kitStyles.muted}>{m.hint}</Text>
                </View>
                <View style={[styles.radio, selected && styles.radioOn]}>{selected && <View style={styles.radioDot} />}</View>
              </Pressable>
            );
          })}
        </View>
        <Text style={[kitStyles.muted, { textAlign: "center" }]}>Mode demo: pembayaran disimulasikan.</Text>
      </ScrollView>

      <BottomActions>
        <Btn title={dp != null ? `Bayar ${formatRupiahCompact(dp)}` : "Bayar"} onPress={confirm} disabled={dp == null || !addressId}
             loading={pay.isPending} />
      </BottomActions>
    </View>
  );
}

const styles = StyleSheet.create({
  amount: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 38, color: palette.primary },
  method: {
    flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48, paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: radius.md, borderWidth: 1, borderColor: palette.border, backgroundColor: "#FFFFFF",
  },
  methodSelected: { borderWidth: 2, borderColor: palette.primary, backgroundColor: "#FEE8DE" },
  methodTitle: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: palette.ink },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: "#7A7561", alignItems: "center", justifyContent: "center" },
  radioOn: { borderColor: palette.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: palette.primary },
});
