// KENALIN · Panduan Material & Legalitas Kayu (SVLK).
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { AppBar, BottomActions, Btn, Card, Divider, kitStyles } from "@/components/kit";
import { ErrorText, Loading } from "@/components/ui";
import { useMaterials } from "@/features/catalog/api";
import { formatRupiahCompact } from "@/lib/format";
import { fonts, palette, radius } from "@/theme";
import type { Material } from "@/types/domain";

function shade(hex: string, f: number) {
  const n = parseInt(hex.replace("#", ""), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, "0");
  return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`;
}

const COMPARE = [
  { label: "Ketahanan", solid: "10–25+ tahun, tahan beban berat", engineered: "5–10 tahun, stabil untuk ruang kering" },
  { label: "Serat & tampilan", solid: "Serat kayu alami unik tiap papan", engineered: "Seragam & rapi, pilihan warna luas" },
  { label: "Perawatan", solid: "Bisa diamplas & finishing ulang", engineered: "Cukup lap kering, hindari genangan air" },
  { label: "Kisaran biaya", solid: "Menengah – premium", engineered: "Lebih hemat & ringan dipindah" },
];

export default function KenalinScreen() {
  const { material: highlightId } = useLocalSearchParams<{ material?: string }>();
  const { data: materials, isLoading, error } = useMaterials();

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <AppBar title="KENALIN · Panduan Material" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.badge}><Text style={styles.badgeText}>KENALIN</Text></View>
          <Text style={styles.heroTitle}>Kenali kayu sebelum memesan</Text>
          <Text style={styles.heroBody}>
            Setiap jenis kayu punya karakter serat, ketahanan, dan biaya yang berbeda. Bandingkan material dari mitra pengrajin meinhaus sebelum menentukan desainmu.
          </Text>
        </View>

        <Card>
          <Text style={styles.sectionTitle}>Kayu Solid vs Kayu Olahan</Text>
          <View style={styles.compareHeader}>
            <Text style={[styles.compareCol, { flex: 0.9, color: palette.inkMuted }]}>Aspek</Text>
            <Text style={[styles.compareCol, { color: palette.primary }]}>Kayu Solid</Text>
            <Text style={[styles.compareCol, { color: palette.accentGreen }]}>Kayu Olahan</Text>
          </View>
          <Divider />
          {COMPARE.map((row) => (
            <View key={row.label} style={styles.compareRow}>
              <Text style={[styles.compareCell, { flex: 0.9, fontFamily: fonts.semibold }]}>{row.label}</Text>
              <Text style={styles.compareCell}>{row.solid}</Text>
              <Text style={styles.compareCell}>{row.engineered}</Text>
            </View>
          ))}
        </Card>

        <View style={{ gap: 10 }}>
          <Text style={styles.sectionTitle}>Pilihan Material di meinhaus</Text>
          {isLoading && <Loading />}
          {error && <ErrorText>Gagal memuat daftar material.</ErrorText>}
          {(materials ?? []).map((m) => (
            <MaterialGuideCard key={m.id} material={m} highlighted={m.id === highlightId} />
          ))}
        </View>

        <Card style={{ backgroundColor: "#F2F9F2", borderColor: "#C7E2C9" }}>
          <Text style={[styles.sectionTitle, { color: "#1D672F" }]}>Legalitas Kayu · SVLK</Text>
          <Text style={kitStyles.body}>
            Mitra pengrajin meinhaus mengutamakan pasokan kayu rakyat yang terverifikasi Sistem Verifikasi Legalitas Kayu (SVLK) atau Deklarasi Mandiri pemasok legal, sehingga asal kayu jelas dan ramah lingkungan.
          </Text>
        </Card>

        <Card style={{ backgroundColor: palette.surface }}>
          <Text style={styles.sectionTitle}>Tips perawatan furnitur kayu</Text>
          <Text style={kitStyles.body}>• Hindari paparan sinar matahari langsung terus-menerus agar warna finishing tetap awet.</Text>
          <Text style={kitStyles.body}>• Lap tumpahan air segera dengan kain lembut yang sedikit lembap, lalu keringkan.</Text>
          <Text style={kitStyles.body}>• Gunakan tatakan untuk gelas atau benda panas di atas permukaan meja kayu.</Text>
        </Card>
      </ScrollView>

      <BottomActions>
        <Btn title="Jelajahi katalog furnitur" onPress={() => router.push("/jelajahi")} />
      </BottomActions>
    </View>
  );
}

function MaterialGuideCard({ material: m, highlighted }: { material: Material; highlighted?: boolean }) {
  const base = m.color_hex ?? "#C48C55";
  const tags = [
    m.is_solid == null ? m.category : m.is_solid ? "Kayu solid" : "Kayu olahan",
    ...(m.tags ?? []),
  ].filter(Boolean);

  return (
    <Card style={highlighted ? { borderColor: palette.primary, borderWidth: 2 } : undefined}>
      <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
        <LinearGradient
          colors={[shade(base, 1.15), base, shade(base, 0.85)]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.swatch}
        />
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <Text style={styles.matName}>{m.name}</Text>
            {highlighted && (
              <View style={styles.highlightBadge}><Text style={styles.highlightText}>Dipilih</Text></View>
            )}
          </View>
          <Text style={styles.matPrice}>Mulai {formatRupiahCompact(m.price_per_m2)} / m²</Text>
          {m.description ? <Text style={kitStyles.muted}>{m.description}</Text> : null}
        </View>
      </View>
      {tags.length > 0 && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {tags.map((t) => (
            <View key={t} style={styles.tag}><Text style={styles.tagText}>{t}</Text></View>
          ))}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 112, gap: 16 },
  hero: { backgroundColor: palette.primary, borderRadius: radius.lg, padding: 18, gap: 8 },
  badge: { alignSelf: "flex-start", backgroundColor: palette.surface, borderRadius: 5, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.66, color: palette.primary },
  heroTitle: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 28, color: palette.onPrimary },
  heroBody: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: palette.onPrimaryMuted },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: palette.ink },
  compareHeader: { flexDirection: "row", gap: 8 },
  compareCol: { flex: 1, fontFamily: fonts.bold, fontSize: 12 },
  compareRow: { flexDirection: "row", gap: 8, paddingVertical: 4 },
  compareCell: { flex: 1, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: palette.ink },
  swatch: { width: 58, height: 58, borderRadius: radius.sm },
  matName: { fontFamily: fonts.bold, fontSize: 15, color: palette.ink, flexShrink: 1 },
  matPrice: { fontFamily: fonts.semibold, fontSize: 12, color: palette.primary },
  highlightBadge: { backgroundColor: "#FEF5ED", borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  highlightText: { fontFamily: fonts.bold, fontSize: 10, color: palette.primary },
  tag: {
    backgroundColor: palette.surface, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4,
  },
  tagText: { fontFamily: fonts.semibold, fontSize: 11, color: palette.inkMuted },
});
