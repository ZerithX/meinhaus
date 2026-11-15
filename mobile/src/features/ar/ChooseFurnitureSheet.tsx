// Beranda · Sheet · Pilih furnitur untuk AR (Figma 642:1555, bagian "Sheet · Pilih furnitur").
import { Image } from "expo-image";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { categoryIllustration, productImage } from "@/features/catalog/images";
import { formatRupiahCompact } from "@/lib/format";
import { fonts, palette, radius } from "@/theme";
import type { Product } from "@/types/domain";

const chevron = require("../../../assets/beranda/icons/chevron-kanan.svg");

interface Props {
  visible: boolean;
  products: Product[] | undefined;
  onClose: () => void;
  onPick: (product: Product) => void;
  onBrowse: () => void;
}

export function ChooseFurnitureSheet({ visible, products, onClose, onPick, onBrowse }: Props) {
  const insets = useSafeAreaInsets();
  // Utamakan produk yang punya foto (lebih mudah dikenali), maksimal 3 pilihan.
  const options = (products ?? [])
    .slice()
    .sort((a, b) => Number(!!productImage(b)) - Number(!!productImage(a)))
    .slice(0, 3);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Tutup" />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 18 }]}>
        <View style={styles.grabber} />
        <Text style={styles.title}>Mau coba furnitur apa di ruangmu?</Text>
        <Text style={styles.subtitle}>Pilih satu, lalu arahkan kamera ke lantai.</Text>

        {options.map((p) => (
          <Pressable key={p.id} style={styles.option} onPress={() => onPick(p)} accessibilityRole="button"
                     accessibilityLabel={`Coba ${p.name} di ruanganmu`}>
            <Thumb product={p} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.name} numberOfLines={1}>{p.name}</Text>
              <Text style={styles.meta} numberOfLines={1}>
                {[p.materials?.[0]?.name, formatRupiahCompact(p.base_price)].filter(Boolean).join(" · ")}
              </Text>
            </View>
            <Image source={chevron} style={{ width: 20, height: 20 }} />
          </Pressable>
        ))}

        <Pressable onPress={onBrowse} style={{ minHeight: 44, justifyContent: "center" }} accessibilityRole="link">
          <Text style={styles.browse}>Cari di katalog</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

function Thumb({ product }: { product: Product }) {
  const photo = productImage(product);
  const illustration = photo ? null : categoryIllustration(product.category);
  return (
    <View style={styles.thumb}>
      {photo && <Image source={photo.source} contentFit="contain"
                       style={[{ width: 56, height: 56 }, photo.flip && { transform: [{ scaleX: -1 }] }]} />}
      {illustration && <Image source={illustration.image} contentFit="contain" style={{ width: 40, height: 40 }} />}
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(31,31,17,0.45)" },
  sheet: {
    position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: palette.bg,
    borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 12, paddingHorizontal: 16,
    gap: 12, alignItems: "center",
  },
  grabber: { width: 36, height: 4, borderRadius: 2, backgroundColor: "#C5BA9E" },
  title: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 26, color: palette.ink, textAlign: "center" },
  subtitle: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: palette.inkMuted, textAlign: "center" },
  option: {
    alignSelf: "stretch", flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: palette.border, borderRadius: radius.md,
    paddingHorizontal: 12, paddingVertical: 10,
  },
  thumb: {
    width: 56, height: 56, borderRadius: 8, backgroundColor: "#F6F1EA", overflow: "hidden",
    alignItems: "center", justifyContent: "center",
  },
  name: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 20, color: palette.ink },
  meta: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: palette.inkMuted },
  browse: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 20, color: palette.primary, textAlign: "center" },
});
