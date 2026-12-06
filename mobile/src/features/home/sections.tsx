// Bagian-bagian layar Beranda (Figma: "Beranda · State · Tamu", node 642:1391).
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { categoryIllustration } from "@/features/catalog/images";
import { useFavorites } from "@/features/favorites/useFavorites";
import { formatRupiahCompact } from "@/lib/format";
import { fonts, palette, radius, type } from "@/theme";
import type { RecommendedProduct } from "./api";

const icons = {
  tamu: require("../../../assets/beranda/icons/tamu.svg"),
  notifikasi: require("../../../assets/beranda/icons/notifikasi.svg"),
  cari: require("../../../assets/beranda/icons/cari.svg"),
  kubus: require("../../../assets/beranda/icons/kubus.svg"),
  favorit: require("../../../assets/beranda/icons/favorit.svg"),
};

const images = {
  ilustrasiDesainin: require("../../../assets/beranda/images/ilustrasi-desainin.png"),
  kenalinKayu: require("../../../assets/beranda/images/kenalin-kayu.png"),
};

// ---------- Header: sapaan + notifikasi + pencarian ----------
export function HomeHeader({ name, onNotifications, onSearch, notificationCount = 0 }: {
  name?: string | null;
  notificationCount?: number;
  onNotifications: () => void;
  onSearch: (q: string) => void;
}) {
  const [q, setQ] = useState("");
  return (
    <View style={{ gap: 16 }}>
      <View style={styles.headerRow}>
        <View style={styles.greeting}>
          <View style={styles.avatar}>
            <Image source={icons.tamu} style={{ width: 24, height: 24 }} />
          </View>
          <View style={{ flexShrink: 1 }}>
            <Text style={type.heading1} numberOfLines={1}>
              {name ? `Halo, ${name}!` : "Halo, selamat datang!"}
            </Text>
            <Text style={styles.subtitle}>Rumah impianmu dimulai dari sini.</Text>
          </View>
        </View>
        <Pressable style={styles.iconButton} onPress={onNotifications}
                   accessibilityLabel={notificationCount ? `Notifikasi, ${notificationCount} baru` : "Notifikasi"}>
          <Image source={icons.notifikasi} style={{ width: 22, height: 22 }} />
          {notificationCount > 0 && (
            <View style={styles.notifBadge}><Text style={styles.notifBadgeText}>{notificationCount}</Text></View>
          )}
        </Pressable>
      </View>

      <View style={styles.search}>
        <Image source={icons.cari} style={{ width: 18, height: 18 }} />
        <TextInput
          value={q}
          onChangeText={setQ}
          onSubmitEditing={() => onSearch(q.trim())}
          placeholder="Cari furnitur impianmu..."
          placeholderTextColor={palette.placeholder}
          returnKeyType="search"
          style={styles.searchInput}
          accessibilityLabel="Cari furnitur"
        />
      </View>
    </View>
  );
}

// ---------- Kartu fitur: Desainin (AI) & Coba AR ----------
export function FeatureCards({ onDesainin, onTryAR }: { onDesainin: () => void; onTryAR: () => void }) {
  return (
    <View style={{ gap: 12 }}>
      <LinearGradient
        colors={["#963417", "#963417", "#CF893A"]}
        locations={[0, 0.2, 1]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={styles.desaininCard}
      >
        <View style={{ flex: 1, gap: 8 }}>
          <Text style={styles.desaininTitle}>Punya ide? Yuk, wujudkan!</Text>
          <Text style={styles.desaininDesc}>
            Unggah foto ruanganmu dan temukan inspirasi desain furnitur dengan AI.
          </Text>
          <Pressable style={styles.whiteButton} onPress={onDesainin}>
            <Text style={styles.whiteButtonText}>Mulai Desainin</Text>
          </Pressable>
        </View>
        <View style={{ width: 104 }}>
          <Image source={images.ilustrasiDesainin} style={styles.illustration} contentFit="contain"
                 accessibilityLabel="Ilustrasi pengguna memotret ruangan dan AI memunculkan kursi" />
        </View>
      </LinearGradient>

      <View style={styles.arCard}>
        <View style={styles.arIcon}>
          <Image source={icons.kubus} style={{ width: 24, height: 24 }} />
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <Text style={styles.arTitle}>Coba dulu di{"\n"}ruangmu!</Text>
          <Text style={styles.arDesc}>Lihat furnitur skala 1:1 di ruangmu.</Text>
        </View>
        <Pressable style={styles.primaryButton} onPress={onTryAR}>
          <Text style={styles.primaryButtonText}>Coba AR</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ---------- Kategori ----------
export const CATEGORIES = [
  { key: "kursi", label: "Kursi", icon: require("../../../assets/beranda/icons/kursi.svg") },
  { key: "meja", label: "Meja", icon: require("../../../assets/beranda/icons/meja.svg") },
  { key: "lemari", label: "Lemari", icon: require("../../../assets/beranda/icons/lemari.svg") },
  { key: "sofa", label: "Sofa", icon: require("../../../assets/beranda/icons/sofa.svg") },
  { key: "tempat_tidur", label: "Tempat\ntidur", icon: require("../../../assets/beranda/icons/tempat-tidur.svg") },
] as const;

export function CategoryRow({ onSelect }: { onSelect: (key: string) => void }) {
  return (
    <View style={{ gap: 12 }}>
      <Text style={type.heading2}>Kategori furnitur</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}
                  style={styles.bleed}>
        {CATEGORIES.map((c) => (
          <Pressable key={c.key} style={styles.category} onPress={() => onSelect(c.key)}
                     accessibilityLabel={c.label.replace("\n", " ")}>
            <View style={styles.categoryCircle}>
              <Image source={c.icon} style={{ width: 32, height: 32 }} />
            </View>
            <Text style={styles.categoryLabel}>{c.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

// ---------- Rekomendasi ----------
export function Recommendations({ products, onSeeAll, onOpen }: {
  products: RecommendedProduct[] | undefined;
  onSeeAll: () => void;
  onOpen: (id: string) => void;
}) {
  const { isFavorite, toggle } = useFavorites();
  return (
    <View style={{ gap: 12 }}>
      <View style={styles.sectionHeader}>
        <Text style={type.heading2}>Rekomendasi untukmu</Text>
        <Pressable onPress={onSeeAll} style={{ minHeight: 44, justifyContent: "center" }}>
          <Text style={styles.seeAll}>Lihat semua</Text>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
                  contentContainerStyle={[styles.hList, { gap: 12, minHeight: 218 }]} style={styles.bleed}>
        {(products ?? []).map((p) => {
          const saved = isFavorite(p.id);
          return (
            <Pressable key={p.id} style={styles.productCard} onPress={() => onOpen(p.id)}>
              <View style={styles.productImageBox}>
                {p.image != null && (
                  <Image source={p.image.source} contentFit="contain"
                         style={[styles.productImage, p.image.flip && { transform: [{ scaleX: -1 }] }]} />
                )}
                {p.image == null && categoryIllustration(p.category) && (
                  <Image source={categoryIllustration(p.category)!.image} contentFit="contain"
                         style={{ width: categoryIllustration(p.category)!.width, height: categoryIllustration(p.category)!.height }} />
                )}
                <Pressable
                  style={[styles.favorite, saved && { backgroundColor: palette.primary }]}
                  accessibilityLabel={saved ? "Hapus dari favorit" : "Simpan ke favorit"}
                  accessibilityState={{ selected: saved }}
                  onPress={(e) => { e.stopPropagation?.(); toggle(p.id); }}
                >
                  <Image source={icons.favorit} style={{ width: 16, height: 16 }} tintColor="#FFFFFF" />
                </Pressable>
              </View>
              <Text style={styles.productName} numberOfLines={1}>{p.name}</Text>
              <Text style={styles.productMeta} numberOfLines={1}>
                {p.materialName ? `${p.materialName} · ` : ""}{formatRupiahCompact(p.base_price)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

// ---------- KENALIN: edukasi material ----------
export function KenalinCard({ onLearn }: { onLearn: () => void }) {
  return (
    <View style={styles.kenalin}>
      <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
        <View style={styles.kenalinImageBox}>
          {/* crop sesuai desain: gambar 139% × 135%, geser kiri 29% & atas 6% */}
          <Image source={images.kenalinKayu} style={styles.kenalinImage} contentFit="fill" />
        </View>
        <View style={{ flex: 1, gap: 5 }}>
          <View style={styles.badge}><Text style={styles.badgeText}>KENALIN</Text></View>
          <Text style={styles.kenalinTitle}>Kenali kayu sebelum{"\n"}memesan</Text>
          <Text style={styles.kenalinDesc}>
            Pahami perbedaan kayu solid dan olahan, serta kelebihannya.
          </Text>
        </View>
      </View>
      <Pressable style={[styles.whiteButton, { borderWidth: 0 }]} onPress={onLearn}>
        <Text style={styles.whiteButtonText}>Pelajari material</Text>
      </Pressable>
    </View>
  );
}

// ---------- Inspirasi ruangan (grid 2 kolom berselang tinggi) ----------
const ROOMS = {
  left: [
    { label: "Ruang tamu", image: require("../../../assets/beranda/images/ruang-tamu.jpg"), height: 160 },
    { label: "Ruang makan", image: require("../../../assets/beranda/images/ruang-makan.jpg"), height: 200 },
  ],
  right: [
    { label: "Kamar tidur", image: require("../../../assets/beranda/images/kamar-tidur.jpg"), height: 200 },
    { label: "Ruang kerja", image: require("../../../assets/beranda/images/ruang-kerja.jpg"), height: 160 },
  ],
};

export function RoomInspiration({ onOpen }: { onOpen: (room: string) => void }) {
  const column = (items: typeof ROOMS.left) => (
    <View style={{ flex: 1, gap: 12 }}>
      {items.map((r) => (
        <Pressable key={r.label} style={{ gap: 6 }} onPress={() => onOpen(r.label)}>
          <Image source={r.image} style={[styles.roomImage, { height: r.height }]} contentFit="cover"
                 accessibilityLabel={`Inspirasi ${r.label}`} />
          <Text style={styles.roomLabel}>{r.label}</Text>
        </Pressable>
      ))}
    </View>
  );
  return (
    <View style={{ gap: 12 }}>
      <Text style={type.heading2}>Inspirasi ruangan</Text>
      <View style={{ flexDirection: "row", gap: 12 }}>
        {column(ROOMS.left)}
        {column(ROOMS.right)}
      </View>
    </View>
  );
}

const SIDE = 24; // padding horizontal layar

const styles = StyleSheet.create({
  // header
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  greeting: { flexDirection: "row", alignItems: "center", gap: 12, flexShrink: 1 },
  avatar: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: palette.surface,
    borderWidth: 1, borderColor: palette.border, alignItems: "center", justifyContent: "center",
  },
  subtitle: { fontFamily: fonts.regular, fontSize: 13, color: palette.inkMuted },
  iconButton: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: palette.surface,
    alignItems: "center", justifyContent: "center",
  },
  notifBadge: {
    position: "absolute", top: 6, right: 6, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4,
    backgroundColor: palette.primary, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: palette.surface,
  },
  notifBadgeText: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 12, color: palette.onPrimary },
  search: {
    height: 48, borderRadius: radius.md, borderWidth: 1, borderColor: palette.inkMuted,
    backgroundColor: palette.bg, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14,
  },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: palette.ink, paddingVertical: 0 },

  // feature cards
  desaininCard: { borderRadius: radius.lg, padding: 16, flexDirection: "row", gap: 12 },
  desaininTitle: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24, color: palette.onPrimary },
  desaininDesc: { ...type.caption, color: palette.onPrimary },
  illustration: { position: "absolute", left: -12, top: -26, width: 140, height: 140 },
  whiteButton: {
    minHeight: 44, borderRadius: radius.sm, backgroundColor: palette.onPrimary, borderWidth: 1,
    borderColor: palette.border, alignItems: "center", justifyContent: "center", paddingHorizontal: 16,
  },
  whiteButtonText: { fontFamily: fonts.semibold, fontSize: 14, color: palette.primary },
  arCard: {
    borderWidth: 1, borderColor: palette.primary, borderRadius: radius.lg, padding: 17,
    flexDirection: "row", alignItems: "center", gap: 14,
  },
  arIcon: {
    width: 50, height: 50, borderRadius: radius.md, borderWidth: 1, borderColor: palette.primary,
    alignItems: "center", justifyContent: "center",
  },
  arTitle: { fontFamily: fonts.semibold, fontSize: 15, color: palette.ink },
  arDesc: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16.8, color: palette.inkMuted },
  primaryButton: {
    minHeight: 44, borderRadius: radius.sm, backgroundColor: palette.primary,
    paddingHorizontal: 14, alignItems: "center", justifyContent: "center",
  },
  primaryButtonText: { fontFamily: fonts.semibold, fontSize: 14, color: palette.onPrimary },

  // horizontal lists (menembus padding kanan agar terlihat bisa digeser)
  bleed: { marginRight: -SIDE },
  hList: { gap: 16, paddingRight: SIDE },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  seeAll: { fontFamily: fonts.regular, fontSize: 13, color: palette.inkMuted, textDecorationLine: "underline" },

  // kategori
  category: { width: 64, alignItems: "center", gap: 6 },
  categoryCircle: {
    width: 64, height: 64, borderRadius: 32, backgroundColor: palette.surface,
    alignItems: "center", justifyContent: "center",
  },
  categoryLabel: { fontFamily: fonts.regular, fontSize: 12, color: palette.primary, textAlign: "center" },

  // produk
  productCard: { width: 180, gap: 8 },
  productImageBox: {
    height: 170, borderRadius: radius.md, backgroundColor: palette.surface,
    alignItems: "center", justifyContent: "center",
  },
  productImage: { width: 133, height: 133, marginTop: 18 },
  favorite: {
    position: "absolute", top: 8, right: 8, width: 32, height: 32, borderRadius: 16,
    backgroundColor: palette.accentGreen, alignItems: "center", justifyContent: "center",
  },
  productName: { fontFamily: fonts.semibold, fontSize: 14, color: palette.ink },
  productMeta: { fontFamily: fonts.regular, fontSize: 12, color: palette.inkMuted },

  // KENALIN
  kenalin: { backgroundColor: palette.primary, borderRadius: radius.lg, padding: 17, gap: 12 },
  kenalinImageBox: { width: 88, height: 88, borderRadius: radius.md, overflow: "hidden" },
  kenalinImage: { position: "absolute", width: 88 * 1.3923, height: 88 * 1.3497, left: 88 * -0.2941, top: 88 * -0.0571 },
  badge: {
    height: 14, width: 60, borderRadius: 5, backgroundColor: palette.surface,
    alignItems: "center", justifyContent: "center",
  },
  badgeText: { fontFamily: fonts.bold, fontSize: 9, letterSpacing: 0.66, color: palette.primary },
  kenalinTitle: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 20.8, color: palette.onPrimary },
  kenalinDesc: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16.8, color: palette.onPrimary },

  // inspirasi
  roomImage: { width: "100%", borderRadius: radius.md },
  roomLabel: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink },
});
