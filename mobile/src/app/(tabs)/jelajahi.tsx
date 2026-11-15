// Jelajahi · Katalog (Figma 642:1739).
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TAB_BAR_HEIGHT } from "@/components/TabBar";
import { ErrorText, Loading } from "@/components/ui";
import { useProducts } from "@/features/catalog/api";
import { ProductCard } from "@/features/catalog/ProductCard";
import { fonts, palette, radius } from "@/theme";

const cari = require("../../../assets/katalog/cari.svg");

const FILTERS = [
  { key: undefined, label: "Semua" },
  { key: "meja", label: "Meja" },
  { key: "kursi", label: "Kursi" },
  { key: "lemari", label: "Lemari" },
  { key: "sofa", label: "Sofa" },
  { key: "rak", label: "Rak" },
  { key: "tempat_tidur", label: "Tempat tidur" },
] as const;

export default function JelajahiScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ category?: string; q?: string }>();
  const [category, setCategory] = useState<string | undefined>(params.category);
  const [query, setQuery] = useState(params.q ?? "");

  // Parameter dari Beranda (kategori / pencarian) memperbarui filter
  useEffect(() => { setCategory(params.category); }, [params.category]);
  useEffect(() => { setQuery(params.q ?? ""); }, [params.q]);

  const { data, isLoading, error } = useProducts(category);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data;
    return data?.filter((p) => `${p.name} ${p.category} ${p.materials?.[0]?.name ?? ""}`.toLowerCase().includes(q));
  }, [data, query]);

  const rows: (typeof list)[] = [];
  list?.forEach((p, i) => (i % 2 === 0 ? rows.push([p]) : rows[rows.length - 1]!.push(p)));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={{
        paddingTop: insets.top + 8, paddingHorizontal: 16, gap: 14,
        paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 40,
      }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>Jelajahi</Text>

      <View style={styles.search}>
        <Image source={cari} style={{ width: 18, height: 18 }} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Cari meja, kursi, lemari…"
          placeholderTextColor={palette.placeholder}
          style={styles.searchInput}
          returnKeyType="search"
          accessibilityLabel="Cari furnitur"
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }}
                  contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        {FILTERS.map((f) => {
          const active = f.key === category;
          return (
            <Pressable key={f.label} onPress={() => setCategory(f.key)}
                       style={[styles.chip, active && styles.chipActive]}
                       accessibilityRole="button" accessibilityState={{ selected: active }}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {list && <Text style={styles.count}>{list.length} furnitur · dari pengrajin lokal</Text>}
      {isLoading && <Loading />}
      {error && <ErrorText>Gagal memuat katalog.</ErrorText>}
      {list?.length === 0 && <Text style={styles.count}>Belum ada furnitur yang cocok.</Text>}

      <View style={{ gap: 12 }}>
        {rows.map((row, i) => (
          <View key={i} style={{ flexDirection: "row", gap: 12 }}>
            {row!.map((p) => (
              <ProductCard key={p.id} product={p} onPress={() => router.push(`/product/${p.id}`)} />
            ))}
            {row!.length === 1 && <View style={{ flex: 1 }} />}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 35, color: palette.ink },
  search: {
    flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 12,
    borderRadius: radius.md, borderWidth: 1, borderColor: palette.border, backgroundColor: "#FFFFFF",
  },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: palette.ink, paddingVertical: 0 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18,
    backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: palette.border,
  },
  chipActive: { backgroundColor: palette.primary, borderColor: palette.primary },
  chipText: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 19, color: palette.ink },
  chipTextActive: { fontFamily: fonts.bold, color: palette.onPrimary },
  count: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: palette.inkMuted },
});
