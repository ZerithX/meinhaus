// Kartu produk grid 2 kolom (Figma: Jelajahi · Katalog, "Kartu · Meja Samping Nara").
import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useFavorites } from "@/features/favorites/useFavorites";
import { formatRupiahCompact } from "@/lib/format";
import { fonts, palette, radius } from "@/theme";
import type { Product } from "@/types/domain";
import { categoryIllustration, productImage } from "./images";

const favorit = require("../../../assets/katalog/favorit.svg");

export function ProductThumb({ product, height, variant = "card" }: {
  product: Product; height: number; variant?: "card" | "gallery";
}) {
  const photo = productImage(product);
  const illustration = photo ? null : categoryIllustration(product.category);
  return (
    <View style={[styles.photo, { height }, variant === "gallery" && { borderRadius: 0 }]}>
      {photo && (
        // Foto produk: 95,42% kotak, offset 2,77% / 2,51% (sesuai desain)
        <Image source={photo.source} contentFit="contain"
               style={[variant === "gallery" ? styles.galleryImage : styles.photoImage,
                       photo.flip && { transform: [{ scaleX: -1 }] }]} />
      )}
      {illustration && (
        <Image source={illustration.image} style={{ width: illustration.width, height: illustration.height }} />
      )}
    </View>
  );
}

export function ProductCard({ product, onPress }: { product: Product; onPress: () => void }) {
  const { isFavorite, toggle } = useFavorites();
  const saved = isFavorite(product.id);
  const material = product.materials?.[0]?.name;
  const maker = product.artisans?.workshop_name;
  return (
    <Pressable style={styles.card} onPress={onPress} accessibilityLabel={product.name}>
      <View>
        <ProductThumb product={product} height={150} />
        <Pressable
          style={[styles.save, saved && { backgroundColor: palette.primary }]}
          accessibilityLabel={saved ? "Hapus dari favorit" : "Simpan ke favorit"}
          accessibilityState={{ selected: saved }}
          onPress={(e) => { e.stopPropagation?.(); toggle(product.id); }}
        >
          <Image source={favorit} style={{ width: 16, height: 16 }} tintColor="#FFFFFF" />
        </Pressable>
      </View>
      <Text style={styles.name} numberOfLines={1}>{product.name}</Text>
      <Text style={styles.meta} numberOfLines={1}>{[material, maker].filter(Boolean).join(" · ")}</Text>
      <Text style={styles.price}>{formatRupiahCompact(product.base_price)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, gap: 6 },
  photo: {
    borderRadius: radius.md, backgroundColor: "#F6F1EA", overflow: "hidden",
    alignItems: "center", justifyContent: "center",
  },
  // Galeri detail: foto 69,91% × 76,32%, offset 15,24% / 18,73% (Figma 642:1821)
  galleryImage: { position: "absolute", left: "15.24%", top: "12%", width: "69.91%", height: "82%" },
  photoImage: { position: "absolute", left: "2.77%", top: "2.51%", width: "95.42%", height: "95.42%" },
  save: {
    position: "absolute", top: 8, right: 8, width: 32, height: 32, borderRadius: 16,
    backgroundColor: palette.accentGreen, alignItems: "center", justifyContent: "center",
  },
  name: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 20, color: palette.ink },
  meta: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: palette.inkMuted },
  price: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 20, color: palette.primary },
});

/** Thumbnail kecil (56–64 px) untuk ringkasan pesanan, sheet, dsb. */
export function ProductMiniThumb({ product, size = 56 }: {
  product: { id: string; category?: string; thumbnail_path?: string | null }; size?: number;
}) {
  const photo = productImage({ id: product.id, thumbnail_path: product.thumbnail_path ?? null });
  const illustration = photo ? null : categoryIllustration(product.category ?? "");
  return (
    <View style={{ width: size, height: size, borderRadius: 8, backgroundColor: "#F6F1EA", overflow: "hidden",
                   alignItems: "center", justifyContent: "center" }}>
      {photo && <Image source={photo.source} contentFit="contain"
                       style={[{ width: size, height: size }, photo.flip && { transform: [{ scaleX: -1 }] }]} />}
      {illustration && <Image source={illustration.image} contentFit="contain"
                              style={{ width: size * 0.7, height: size * 0.7 }} />}
    </View>
  );
}
