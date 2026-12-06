// Detail Produk (Figma 642:1820 "Detail Produk · Meja Samping Nara").
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ErrorText, Loading, Screen } from "@/components/ui";
import { useProduct } from "@/features/catalog/api";
import { ProductThumb } from "@/features/catalog/ProductCard";
import { useQuote } from "@/features/customize/useQuote";
import { useFavorites } from "@/features/favorites/useFavorites";
import { startDraft } from "@/features/orders/draft";
import { formatRupiahCompact } from "@/lib/format";
import { fonts, palette, radius } from "@/theme";
import { WOOD_LEGALITY_LABEL, type Material } from "@/types/domain";

const icons = {
  kembali: require("../../../assets/detail/kembali.svg"),
  simpan: require("../../../assets/detail/simpan.svg"),
  legal: require("../../../assets/detail/legal.svg"),
  ar: require("../../../assets/detail/ar.svg"),
};

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { data: product, isLoading, error } = useProduct(id);
  const { isFavorite, toggle } = useFavorites();
  const material = product?.materials?.[0];
  const standard = {
    width_cm: product?.default_width_cm ?? 0,
    height_cm: product?.default_height_cm ?? 0,
    depth_cm: product?.default_depth_cm ?? 0,
  };
  // Harga estimasi untuk ukuran standar + material utama dihitung di server.
  const quote = useQuote(id, material?.id, standard);

  if (isLoading) return <Loading />;
  if (error || !product) return <Screen><ErrorText>Produk tidak ditemukan.</ErrorText></Screen>;

  const saved = isFavorite(product.id);
  const subtitle = [material?.name, ...(product.highlights ?? []),
    product.artisans?.workshop_name && `oleh ${product.artisans.workshop_name}`].filter(Boolean).join(" · ");
  const openCustomize = () => router.push(`/customize/${product.id}`);
  const orderStandard = () => {
    if (!material) return;
    startDraft({ productId: product.id, materialId: material.id, ...standard });
    router.push("/checkout");
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 + insets.bottom }} showsVerticalScrollIndicator={false}>
        {/* Galeri (1 foto untuk saat ini; indikator tampil bila foto > 1) */}
        <View style={{ paddingTop: insets.top }}>
          <ProductThumb product={product} height={360 - 54} variant="gallery" />
        </View>

        <View style={styles.content}>
          <View style={{ gap: 4 }}>
            <Text style={styles.title}>{product.name}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            <View style={styles.priceRow}>
              <Text style={styles.price}>{formatRupiahCompact(quote.data ?? product.base_price)}</Text>
              <View style={styles.estimate}><Text style={styles.estimateText}>Estimasi</Text></View>
            </View>
          </View>

          {product.wood_legality && (
            <View style={styles.legal}>
              <Image source={icons.legal} style={{ width: 16, height: 16 }} />
              <Text style={styles.legalText}>{WOOD_LEGALITY_LABEL[product.wood_legality]}</Text>
            </View>
          )}

          <View style={styles.sizeCard}>
            <Text style={styles.cardTitle}>Ukuran standar</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <SizeBox label="Panjang" value={product.default_width_cm} />
              <SizeBox label="Lebar" value={product.default_depth_cm} />
              <SizeBox label="Tinggi" value={product.default_height_cm} />
            </View>
            <Text style={styles.sizeNote}>Bisa diubah sesuai ruanganmu. Ukuran final dikonfirmasi pengrajin.</Text>
          </View>

          {material && (
            <KenalinMaterial
              material={material}
              onLearn={() => router.push({ pathname: "/kenalin", params: { material: material.id } })}
            />
          )}

          <Pressable style={styles.arCta} onPress={openCustomize} accessibilityRole="button">
            <View style={styles.arIcon}><Image source={icons.ar} style={{ width: 20, height: 20 }} /></View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.cardTitle}>Muat di ruanganmu?</Text>
              <Text style={styles.small}>Cek ukurannya langsung lewat kamera.</Text>
            </View>
          </Pressable>
        </View>
      </ScrollView>

      {/* Tombol mengambang di atas galeri */}
      <Pressable style={[styles.floatBtn, { top: insets.top + 6, left: 16 }]} onPress={() => router.back()}
                 accessibilityLabel="Kembali">
        <Image source={icons.kembali} style={{ width: 24, height: 24 }} />
      </Pressable>
      <Pressable
        style={[styles.floatBtn, { top: insets.top + 6, right: 16 }, saved && { backgroundColor: palette.primary }]}
        onPress={() => toggle(product.id)}
        accessibilityLabel={saved ? "Hapus dari favorit" : "Simpan ke favorit"}
        accessibilityState={{ selected: saved }}
      >
        <Image source={icons.simpan} style={{ width: 20, height: 20 }} tintColor={saved ? "#FFFFFF" : palette.ink} />
      </Pressable>

      {/* Aksi bawah */}
      <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <Pressable style={styles.primaryBtn} onPress={openCustomize} accessibilityRole="button">
          <Text style={styles.primaryText}>Lihat di Ruanganmu</Text>
        </Pressable>
        <Pressable style={styles.secondaryBtn} onPress={orderStandard} accessibilityRole="button" disabled={!material}>
          <Text style={styles.secondaryText}>Pesan dengan ukuran standar</Text>
        </Pressable>
      </View>
    </View>
  );
}

function SizeBox({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.sizeBox}>
      <Text style={styles.sizeLabel}>{label}</Text>
      <Text style={styles.sizeValue}>{value} cm</Text>
    </View>
  );
}

/** Kartu KENALIN · Kenali kayunya */
function KenalinMaterial({ material, onLearn }: { material: Material; onLearn: () => void }) {
  const base = material.color_hex ?? "#C48C55";
  const tags = [
    material.is_solid == null ? null : material.is_solid ? "Kayu solid" : "Kayu olahan",
    "Foto bahan dari pengrajin",
    ...(material.tags ?? []),
  ].filter((t): t is string => !!t);
  return (
    <View style={styles.kenalin}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={styles.kenalinBadge}><Text style={styles.kenalinBadgeText}>KENALIN</Text></View>
        <Text style={styles.kenalinTitle}>Kenali kayunya</Text>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        {/* Foto bahan: sementara gradien dari warna material (desain: gradien jati) */}
        <LinearGradient colors={[shade(base, 1.15), base, shade(base, 0.85)]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }}
                        style={styles.swatch} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.cardTitle}>{material.name}</Text>
          {material.description ? <Text style={styles.small}>{material.description}</Text> : null}
        </View>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {tags.map((t) => <View key={t} style={styles.tag}><Text style={styles.tagText}>{t}</Text></View>)}
      </View>
      <Text style={styles.learn} onPress={onLearn} accessibilityRole="link">
        Pelajari perbedaan kayu solid dan olahan →
      </Text>
    </View>
  );
}

/** Terangkan/gelapkan warna hex (faktor > 1 = lebih terang). */
function shade(hex: string, f: number) {
  const n = parseInt(hex.replace("#", ""), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, "0");
  return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 16, gap: 16 },
  title: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 32, color: palette.ink },
  subtitle: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: palette.inkMuted },
  priceRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  price: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 29, color: palette.primary },
  estimate: { backgroundColor: "#FEF5ED", borderRadius: 4, paddingHorizontal: 8, paddingVertical: 2 },
  estimateText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 16, color: "#7C4902" },
  legal: {
    alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "#F2F9F2", borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6,
  },
  legalText: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 17, color: "#1D672F" },
  sizeCard: {
    backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: palette.border, borderRadius: radius.md,
    padding: 16, gap: 10,
  },
  cardTitle: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 20, color: palette.ink },
  sizeBox: { flex: 1, backgroundColor: palette.surface, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, gap: 2 },
  sizeLabel: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 16, color: palette.inkMuted },
  sizeValue: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 22, color: palette.ink },
  sizeNote: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: palette.placeholder },
  small: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: palette.inkMuted },
  kenalin: { backgroundColor: palette.surface, borderRadius: radius.md, padding: 16, gap: 10 },
  kenalinBadge: { backgroundColor: palette.primary, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 2 },
  kenalinBadgeText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 16, color: palette.onPrimary },
  kenalinTitle: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 22, color: palette.ink },
  swatch: { width: 64, height: 64, borderRadius: 8 },
  tag: {
    backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: palette.border, borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  tagText: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 16, color: palette.inkMuted },
  learn: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 19, color: palette.primary },
  arCta: {
    flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#FBEFE4",
    borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12,
  },
  arIcon: {
    width: 40, height: 40, borderRadius: 10, backgroundColor: palette.primary,
    alignItems: "center", justifyContent: "center",
  },
  floatBtn: {
    position: "absolute", width: 44, height: 44, borderRadius: 22, backgroundColor: "#FFFFFF",
    alignItems: "center", justifyContent: "center",
    shadowColor: "#291A0D", shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 3,
  },
  actions: {
    position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: palette.bg,
    borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 12, paddingHorizontal: 16, gap: 8,
  },
  primaryBtn: {
    height: 48, borderRadius: radius.sm, backgroundColor: palette.primary,
    alignItems: "center", justifyContent: "center",
  },
  primaryText: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24, color: palette.onPrimaryMuted },
  secondaryBtn: {
    height: 48, borderRadius: radius.sm, borderWidth: 1, borderColor: "#7A7561",
    alignItems: "center", justifyContent: "center",
  },
  secondaryText: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24, color: palette.ink },
});
