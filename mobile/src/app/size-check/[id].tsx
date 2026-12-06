// AR · Lihat ukuran tanpa AR (Figma B2 · 642:2436). Dibangun dari metadata Figma (teks & urutan).
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from "react-native";
import { AppBar, BottomActions, Btn, Card, kitStyles } from "@/components/kit";
import { ErrorText, Loading, Screen } from "@/components/ui";
import { useProduct } from "@/features/catalog/api";
import { fitStatus, FIT_CLEARANCE_CM, heightComparison } from "@/features/customize/fit";
import { InfoNote } from "@/features/orders/QuoteSheets";
import { fonts, palette, radius } from "@/theme";

export default function SizeCheckScreen() {
  const { id, w, h, d, material, gap: gapParam } =
    useLocalSearchParams<{ id: string; w?: string; h?: string; d?: string; material?: string; gap?: string }>();
  const { data: product, isLoading } = useProduct(id);
  const { width: screenW } = useWindowDimensions();
  const [gap, setGap] = useState(gapParam ?? "");

  if (isLoading) return <Loading />;
  if (!product) return <Screen><ErrorText>Produk tidak ditemukan.</ErrorText></Screen>;

  const W = Number(w) || product.default_width_cm;
  const H = Number(h) || product.default_height_cm;
  const D = Number(d) || product.default_depth_cm;
  const gapCm = parseInt(gap, 10) > 0 ? parseInt(gap, 10) : null;
  const fit = gapCm ? fitStatus(W, gapCm) : null;

  // Diagram: tampak depan (P×T) & tampak atas (P×L) dengan skala sama
  // lebar per panel = (layar − padding layar 32 − padding kartu 32 − jarak 12) / 2; sisakan 20 padding + 48 label samping
  const area = (screenW - 32 - 32 - 12) / 2 - 20 - 48;
  const s = Math.min(area / W, 120 / Math.max(H, D));

  function apply() {
    router.navigate({
      pathname: "/customize/[id]",
      params: { id, w: String(W), h: String(H), d: String(D), ...(material ? { material } : {}),
                ...(gapCm ? { gap: String(gapCm), fit: "manual" } : {}) },
    });
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: palette.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <AppBar title="Lihat Ukuran Tanpa AR" />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120, gap: 16 }} keyboardShouldPersistTaps="handled">
        {/* Diagram ukuran */}
        <Card style={{ gap: 12 }}>
          <Text style={kitStyles.cardTitle}>{product.name}</Text>
          <View style={styles.diagrams}>
            <View style={styles.view}>
              <Text style={styles.viewLabel}>Tampak depan</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <View style={[styles.box, { width: W * s, height: H * s }]} />
                <Text style={styles.dimV}>Tinggi{"\n"}{H} cm</Text>
              </View>
              <Text style={styles.dim}>Panjang {W} cm</Text>
            </View>
            <View style={styles.view}>
              <Text style={styles.viewLabel}>Tampak atas</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <View style={[styles.box, styles.boxTop, { width: W * s, height: D * s }]} />
                <Text style={styles.dimV}>Lebar{"\n"}{D} cm</Text>
              </View>
              <Text style={styles.dim}>Panjang {W} cm</Text>
            </View>
          </View>
          <Text style={kitStyles.body}>{heightComparison(H, product.category)}</Text>
        </Card>

        {/* Ukur ruangmu */}
        <Card style={{ gap: 8 }}>
          <Text style={kitStyles.cardTitle}>Ukur ruangmu dengan meteran</Text>
          <Text style={kitStyles.muted}>
            Ukur lebar celah tempat furnitur akan diletakkan (mis. dari sisi lemari sampai tepi meja), lalu masukkan hasilnya.
          </Text>
          <Text style={styles.label}>Lebar ruang yang tersedia (cm)</Text>
          <TextInput value={gap} onChangeText={(t) => setGap(t.replace(/[^0-9]/g, ""))} keyboardType="number-pad" maxLength={4}
                     placeholder="mis. 80" placeholderTextColor={palette.placeholder} style={styles.input}
                     accessibilityLabel="Lebar ruang yang tersedia dalam sentimeter" />
          {fit && (
            <View style={[styles.fit, fit.fits ? styles.fitOk : styles.fitErr]} accessibilityLiveRegion="polite">
              <Text style={[styles.fitTitle, { color: fit.fits ? "#1D672F" : "#9C1C3E" }]}>
                {fit.fits ? "✓ Muat" : "⚠ Tidak muat"}
              </Text>
              <Text style={[kitStyles.body, { color: fit.fits ? "#1D672F" : "#9C1C3E" }]}>
                {fit.fits
                  ? `Panjang ${W} cm masuk ke celah ${gapCm} cm, sisa ±${fit.spare} cm.`
                  : `Celah ${gapCm} cm kurang ${W - gapCm! + FIT_CLEARANCE_CM} cm. Kurangi panjang di layar sebelumnya atau pilih tempat lain.`}
              </Text>
            </View>
          )}
        </Card>

        <InfoNote>Tampilan ini adalah perkiraan. Ukuran pasti dikonfirmasi pengrajin sebelum produksi.</InfoNote>
      </ScrollView>
      <BottomActions>
        <Btn title={gapCm ? "Pakai ukuran & hasil cek ini" : "Kembali ke atur ukuran"} onPress={apply} />
      </BottomActions>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  diagrams: { flexDirection: "row", gap: 12, justifyContent: "space-between" },
  view: { flex: 1, alignItems: "flex-start", gap: 6, padding: 10, borderRadius: radius.sm, backgroundColor: palette.surface, minHeight: 170 },
  viewLabel: { fontFamily: fonts.semibold, fontSize: 11, color: palette.inkMuted },
  box: { backgroundColor: "#C9A27A", borderWidth: 2, borderColor: "#8B5A2B", borderRadius: 2 },
  boxTop: { backgroundColor: "#DDBF9C" },
  dim: { fontFamily: fonts.bold, fontSize: 12, color: palette.ink },
  dimV: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, color: palette.ink },
  label: { fontFamily: fonts.semibold, fontSize: 13, color: palette.ink, marginTop: 4 },
  input: {
    height: 48, borderWidth: 1, borderColor: "#7A7561", borderRadius: radius.sm, paddingHorizontal: 14,
    fontFamily: fonts.bold, fontSize: 18, color: palette.ink, backgroundColor: palette.bg,
  },
  fit: { padding: 12, borderRadius: radius.sm, gap: 2 },
  fitOk: { backgroundColor: "#F2F9F2" },
  fitErr: { backgroundColor: "#FBE9EC" },
  fitTitle: { fontFamily: fonts.bold, fontSize: 15 },
});
