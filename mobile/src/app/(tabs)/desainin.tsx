// Tab Desainin: unggah foto ruangan + preferensi → analisis & rekomendasi AI (Edge Function `desainin`).
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Btn, Card, Divider, Row, kitStyles } from "@/components/kit";
import { LoginPrompt } from "@/components/LoginPrompt";
import { TAB_BAR_HEIGHT } from "@/components/TabBar";
import { useSession } from "@/features/auth/useSession";
import { useProducts } from "@/features/catalog/api";
import { ProductMiniThumb } from "@/features/catalog/ProductCard";
import { useQuote } from "@/features/customize/useQuote";
import {
  pickRoomPhoto, ROOM_TYPES, useDesainin,
  type DesaininResult, type PickedPhoto, type Recommendation, type RoomType,
} from "@/features/desainin/api";
import { startDraft } from "@/features/orders/draft";
import { formatRupiahCompact } from "@/lib/format";
import { fonts, palette, radius } from "@/theme";

export default function DesaininScreen() {
  const session = useSession();
  if (session === undefined) return null;
  if (!session) {
    return (
      <LoginPrompt
        title="Desainin"
        message="Masuk untuk mengunggah foto ruangan dan mendapatkan rekomendasi desain AI."
      />
    );
  }
  return <DesaininContent />;
}

function DesaininContent() {
  const insets = useSafeAreaInsets();
  const { data: products } = useProducts();
  const desainin = useDesainin();

  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [roomType, setRoomType] = useState<RoomType>("kamar_tidur");
  const [roomWidth, setRoomWidth] = useState("");
  const [roomLength, setRoomLength] = useState("");
  const [prompt, setPrompt] = useState("");

  async function onPick(source: "camera" | "library") {
    try {
      const picked = await pickRoomPhoto(source);
      if (picked) setPhoto(picked);
    } catch (e) {
      Alert.alert("Foto ruangan", e instanceof Error ? e.message : "Gagal memilih foto.");
    }
  }

  function parseMeters(raw: string): number | undefined {
    const n = parseFloat(raw.replace(",", ".").trim());
    return Number.isFinite(n) && n > 0 ? n : undefined;
  }

  function onAnalyze() {
    desainin.mutate({
      image: photo?.base64,
      roomType,
      roomWidthM: parseMeters(roomWidth),
      roomLengthM: parseMeters(roomLength),
      prompt: prompt.trim() || undefined,
    });
  }

  const result: DesaininResult | undefined = desainin.data;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={{
        paddingTop: insets.top + 8,
        paddingHorizontal: 16,
        paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 40,
        gap: 16,
      }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Desainin</Text>

      <LinearGradient
        colors={["#963417", "#963417", "#CF893A"]}
        locations={[0, 0.25, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.badge}><Text style={styles.badgeText}>AI DESAIN</Text></View>
        <Text style={styles.heroTitle}>Rekomendasi furnitur pas untuk ruanganmu</Text>
        <Text style={styles.heroDesc}>
          Unggah foto ruangan atau ceritakan kebutuhanmu, lalu coba langsung hasilnya lewat AR skala 1:1.
        </Text>
      </LinearGradient>

      {/* 1. Foto ruangan */}
      <Card>
        <Text style={kitStyles.cardTitle}>1. Foto ruangan (opsional)</Text>
        {photo ? (
          <View style={{ gap: 10 }}>
            <Image source={{ uri: photo.uri }} style={styles.photoPreview} contentFit="cover" />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Pressable style={styles.smallBtn} onPress={() => onPick("library")}>
                <Text style={styles.smallBtnText}>Ganti foto</Text>
              </Pressable>
              <Pressable style={[styles.smallBtn, { borderColor: "#C5BA9E" }]} onPress={() => setPhoto(null)}>
                <Text style={[styles.smallBtnText, { color: palette.inkMuted }]}>Hapus</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.uploadBox}>
            <Text style={styles.uploadTitle}>Unggah foto sudut ruanganmu</Text>
            <Text style={kitStyles.muted}>AI akan menganalisis pencahayaan, gaya, dan proporsi ruangmu.</Text>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
              <Pressable style={styles.smallBtn} onPress={() => onPick("library")}>
                <Text style={styles.smallBtnText}>Pilih dari galeri</Text>
              </Pressable>
              {Platform.OS !== "web" && (
                <Pressable style={styles.smallBtn} onPress={() => onPick("camera")}>
                  <Text style={styles.smallBtnText}>Ambil foto</Text>
                </Pressable>
              )}
            </View>
          </View>
        )}
      </Card>

      {/* 2. Jenis ruangan */}
      <Card>
        <Text style={kitStyles.cardTitle}>2. Pilih ruangan</Text>
        <View style={styles.chips}>
          {ROOM_TYPES.map((r) => (
            <Pressable
              key={r.key}
              onPress={() => setRoomType(r.key)}
              style={[styles.chip, roomType === r.key && styles.chipActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: roomType === r.key }}
            >
              <Text style={[styles.chipText, roomType === r.key && styles.chipTextActive]}>{r.label}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      {/* 3. Ukuran ruangan & kebutuhan */}
      <Card>
        <Text style={kitStyles.cardTitle}>3. Ukuran ruang & kebutuhan</Text>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
            <Text style={kitStyles.muted}>Lebar ruang (m)</Text>
            <TextInput
              value={roomWidth}
              onChangeText={setRoomWidth}
              keyboardType="decimal-pad"
              placeholder="mis. 3.0"
              placeholderTextColor={palette.placeholder}
              style={styles.input}
            />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
            <Text style={kitStyles.muted}>Panjang ruang (m)</Text>
            <TextInput
              value={roomLength}
              onChangeText={setRoomLength}
              keyboardType="decimal-pad"
              placeholder="mis. 4.0"
              placeholderTextColor={palette.placeholder}
              style={styles.input}
            />
          </View>
        </View>
        <View style={{ gap: 4 }}>
          <Text style={kitStyles.muted}>Kebutuhan khusus (opsional)</Text>
          <TextInput
            value={prompt}
            onChangeText={setPrompt}
            multiline
            maxLength={500}
            placeholder="mis. ingin meja kerja minimalis terang atau nakas kayu jati untuk ruang sempit"
            placeholderTextColor={palette.placeholder}
            style={[styles.input, { minHeight: 74, textAlignVertical: "top", paddingTop: 10 }]}
          />
        </View>
        <Btn
          title="Analisa & Rekomendasikan"
          loading={desainin.isPending}
          onPress={onAnalyze}
        />
        {desainin.error && (
          <Text style={styles.err}>
            {desainin.error instanceof Error ? desainin.error.message : "Gagal memproses rekomendasi."}
          </Text>
        )}
      </Card>

      {result && (
        <View style={{ gap: 12 }}>
          <Card style={{ backgroundColor: palette.surface }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <Text style={styles.resHeader}>Analisis Ruangan</Text>
              <View style={styles.sourceBadge}>
                <Text style={styles.sourceText}>
                  {result.source === "gemini" ? "Gemini AI" : "Rekomendasi Aturan"}
                </Text>
              </View>
            </View>
            <Text style={styles.styleLabel}>Gaya cocok: {result.analysis.style}</Text>
            <Text style={kitStyles.body}>{result.analysis.summary}</Text>
          </Card>

          {result.recommendations.map((rec, idx) => (
            <RecommendationCard
              key={`${rec.product_id}-${idx}`}
              rec={rec}
              category={products?.find((p) => p.id === rec.product_id)?.category}
              thumbnailPath={products?.find((p) => p.id === rec.product_id)?.thumbnail_path}
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

function RecommendationCard({ rec, category, thumbnailPath }: {
  rec: Recommendation; category?: string; thumbnailPath?: string | null;
}) {
  const quote = useQuote(rec.product_id, rec.material_id, {
    width_cm: rec.width_cm,
    height_cm: rec.height_cm,
    depth_cm: rec.depth_cm,
  });

  function openCustomize() {
    router.push({
      pathname: "/customize/[id]",
      params: {
        id: rec.product_id,
        w: String(rec.width_cm),
        h: String(rec.height_cm),
        d: String(rec.depth_cm),
        materialId: rec.material_id,
        rationale: rec.reason,
      },
    });
  }

  function orderNow() {
    startDraft({
      productId: rec.product_id,
      materialId: rec.material_id,
      width_cm: rec.width_cm,
      height_cm: rec.height_cm,
      depth_cm: rec.depth_cm,
      aiBrief: {
        product_id: rec.product_id,
        material_id: rec.material_id,
        width_cm: rec.width_cm,
        height_cm: rec.height_cm,
        depth_cm: rec.depth_cm,
        rationale: rec.reason,
      },
    });
    router.push("/checkout");
  }

  return (
    <Card style={{ borderColor: palette.primary, borderWidth: 1.5 }}>
      <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
        <ProductMiniThumb
          product={{ id: rec.product_id, category: category ?? rec.category, thumbnail_path: thumbnailPath }}
          size={68}
        />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.prodName}>{rec.product_name}</Text>
          <Text style={kitStyles.muted}>{rec.material_name}</Text>
          <Text style={styles.price}>
            {quote.isFetching ? "Menghitung…" : formatRupiahCompact(quote.data)}
          </Text>
        </View>
      </View>

      <View style={styles.rationaleBox}>
        <Text style={kitStyles.body}>💡 {rec.reason}</Text>
      </View>

      <Divider />
      <Row label="Dimensi disarankan" value={`${rec.width_cm} × ${rec.depth_cm} × ${rec.height_cm} cm`} />
      <Row label="Material disarankan" value={rec.material_name} />

      <View style={{ gap: 8, marginTop: 4 }}>
        <Btn title="Coba di Ruanganmu (3D & AR)" onPress={openCustomize} />
        <Btn title="Pesan dengan spesifikasi ini" variant="outline" onPress={orderNow} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 35, color: palette.ink },
  hero: { borderRadius: radius.lg, padding: 18, gap: 6 },
  badge: { alignSelf: "flex-start", backgroundColor: palette.surface, borderRadius: 5, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.66, color: palette.primary },
  heroTitle: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, color: palette.onPrimary },
  heroDesc: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: palette.onPrimaryMuted },
  uploadBox: {
    borderWidth: 1, borderStyle: "dashed", borderColor: palette.primary, borderRadius: radius.md,
    backgroundColor: palette.surface, padding: 16, alignItems: "center", gap: 4,
  },
  uploadTitle: { fontFamily: fonts.semibold, fontSize: 14, color: palette.ink },
  photoPreview: { width: "100%", height: 190, borderRadius: radius.md, backgroundColor: palette.surface },
  smallBtn: {
    borderWidth: 1, borderColor: palette.primary, borderRadius: radius.sm, backgroundColor: "#FFFFFF",
    paddingHorizontal: 12, paddingVertical: 8,
  },
  smallBtnText: { fontFamily: fonts.semibold, fontSize: 13, color: palette.primary },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, backgroundColor: "#FFFFFF",
    borderWidth: 1, borderColor: palette.border,
  },
  chipActive: { backgroundColor: palette.primary, borderColor: palette.primary },
  chipText: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink },
  chipTextActive: { fontFamily: fonts.bold, color: palette.onPrimary },
  input: {
    minHeight: 44, borderWidth: 1, borderColor: palette.border, borderRadius: radius.sm,
    backgroundColor: palette.bg, paddingHorizontal: 12, fontFamily: fonts.regular, fontSize: 14, color: palette.ink,
  },
  err: { fontFamily: fonts.medium, fontSize: 12, color: palette.danger },
  resHeader: { fontFamily: fonts.bold, fontSize: 16, color: palette.ink },
  sourceBadge: { backgroundColor: "#F2F9F2", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  sourceText: { fontFamily: fonts.bold, fontSize: 11, color: "#1D672F" },
  styleLabel: { fontFamily: fonts.semibold, fontSize: 13, color: palette.primary },
  prodName: { fontFamily: fonts.bold, fontSize: 15, color: palette.ink },
  price: { fontFamily: fonts.bold, fontSize: 16, color: palette.primary },
  rationaleBox: { backgroundColor: palette.surface, borderRadius: radius.sm, padding: 12 },
});
