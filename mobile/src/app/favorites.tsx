// Halaman daftar furnitur favorit (wishlist).
import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { AppBar, Btn } from "@/components/kit";
import { ErrorText, Loading } from "@/components/ui";
import { useProducts } from "@/features/catalog/api";
import { ProductCard } from "@/features/catalog/ProductCard";
import { useFavorites } from "@/features/favorites/useFavorites";
import { fonts, palette } from "@/theme";

export default function FavoritesScreen() {
  const { ids, isLoading: favLoading } = useFavorites();
  const { data: products, isLoading, error } = useProducts();

  const saved = (products ?? []).filter((p) => ids.includes(p.id));

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <AppBar title="Furnitur favorit" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {(isLoading || favLoading) && <Loading />}
        {error && <ErrorText>Gagal memuat daftar produk.</ErrorText>}

        {!isLoading && !favLoading && saved.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Belum ada furnitur favorit</Text>
            <Text style={styles.emptyBody}>
              Tekan ikon hati pada produk yang kamu suka untuk menyimpannya di sini sebelum memesan.
            </Text>
            <View style={{ width: "100%", marginTop: 8 }}>
              <Btn title="Jelajahi katalog" onPress={() => router.push("/jelajahi")} />
            </View>
          </View>
        )}

        {saved.length > 0 && (
          <>
            <Text style={styles.count}>{saved.length} furnitur tersimpan</Text>
            <View style={styles.grid}>
              {saved.map((p) => (
                <View key={p.id} style={styles.gridItem}>
                  <ProductCard product={p} onPress={() => router.push(`/product/${p.id}`)} />
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40, gap: 14 },
  count: { fontFamily: fonts.medium, fontSize: 13, color: palette.inkMuted },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  gridItem: { width: "48%" },
  empty: { alignItems: "center", gap: 10, paddingVertical: 56, paddingHorizontal: 20 },
  emptyTitle: { fontFamily: fonts.bold, fontSize: 17, color: palette.ink },
  emptyBody: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: palette.inkMuted, textAlign: "center" },
});
