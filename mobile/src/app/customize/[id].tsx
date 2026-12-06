import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Button, colors, ErrorText, Field, H1, H2, Loading, Muted, Screen } from "@/components/ui";
import { useAiDesign } from "@/features/ai/api";
import { useSession } from "@/features/auth/useSession";
import { ARViewer, openInAR } from "@/features/ar/ARViewer";
import { useProduct } from "@/features/catalog/api";
import { DimensionInput } from "@/features/customize/DimensionInput";
import { useQuote } from "@/features/customize/useQuote";
import { startDraft } from "@/features/orders/draft";
import { formatRupiah } from "@/lib/format";
import type { AiDesign, Dimensions } from "@/types/domain";

// Atur ukuran & material + AR + AI + kirim ke pengrajin.
// Pengganti sementara alur AR hi-fi (Figma section 642:1891) & Ringkasan Pesanan (642:2482).
export default function CustomizeScreen() {
  const { id, w, h, d, materialId: paramMaterialId, material: paramMaterial, gap: paramGap, rationale } = useLocalSearchParams<{
    id: string; w?: string; h?: string; d?: string; materialId?: string; material?: string; gap?: string; rationale?: string;
  }>();
  const { data: product, isLoading, error } = useProduct(id);

  const [dims, setDims] = useState<Dimensions>();
  const [materialId, setMaterialId] = useState<string>();
  const [notes, setNotes] = useState("");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiBrief, setAiBrief] = useState<AiDesign | null>(null);
  const session = useSession();

  const requestedMat = paramMaterial ?? paramMaterialId;

  useEffect(() => {
    if (!product) return;
    const clamp = (val: string | undefined, def: number, lo: number, hi: number) => {
      const n = Number(val);
      return Number.isFinite(n) && n > 0 ? Math.min(hi, Math.max(lo, Math.round(n))) : def;
    };
    const nextDims: Dimensions = {
      width_cm: clamp(w, product.default_width_cm, product.min_width_cm, product.max_width_cm),
      height_cm: clamp(h, product.default_height_cm, product.min_height_cm, product.max_height_cm),
      depth_cm: clamp(d, product.default_depth_cm, product.min_depth_cm, product.max_depth_cm),
    };
    const matchedMat = product.materials?.find((m) => m.id === requestedMat)?.id ?? product.materials?.[0]?.id;
    setDims(nextDims);
    if (matchedMat) setMaterialId(matchedMat);
    if (rationale && matchedMat) {
      setAiBrief({ product_id: product.id, material_id: matchedMat, ...nextDims, rationale });
    }
  }, [product, w, h, d, requestedMat, rationale]);

  const current = dims ?? { width_cm: 0, height_cm: 0, depth_cm: 0 };
  const quote = useQuote(id, materialId, current);
  const ai = useAiDesign();
  const material = useMemo(() => product?.materials?.find((m) => m.id === materialId), [product, materialId]);

  if (isLoading) return <Loading />;
  if (error || !product) return <Screen><ErrorText>Produk tidak ditemukan.</ErrorText></Screen>;
  if (!dims) return <Loading />;

  const parsedGap = Number(paramGap);
  const gapCm = Number.isFinite(parsedGap) && parsedGap > 0 ? Math.round(parsedGap) : undefined;
  const viewer = { product, dims, colorHex: material?.color_hex, materialId, gapCm };

  async function askAi() {
    if (!session) return router.push("/sign-in");
    const d = await ai.mutateAsync(aiPrompt);
    if (d.product_id !== id) {
      // AI menyarankan produk lain → pindah ke produk tsb (form diisi ulang di sana)
      router.replace(`/customize/${d.product_id}`);
      return;
    }
    setAiBrief(d);
    setDims({ width_cm: d.width_cm, height_cm: d.height_cm, depth_cm: d.depth_cm });
    setMaterialId(d.material_id);
  }

  function submit() {
    if (!materialId || !dims) return;
    // Ke Ringkasan Pesanan (Figma 642:2482); login diminta di sana saat mengirim.
    startDraft({ productId: id, materialId, ...dims, notes: notes || undefined, aiBrief });
    router.push("/checkout");
  }

  return (
    <Screen>
      <ARViewer {...viewer} />
      <Button title="Lihat di ruanganmu (AR)" onPress={() => openInAR(viewer)} />
      <Button
        variant="secondary"
        title="Lihat ukuran tanpa AR"
        onPress={() => router.push({
          pathname: "/size-check/[id]",
          params: {
            id: product.id,
            w: String(dims.width_cm),
            h: String(dims.height_cm),
            d: String(dims.depth_cm),
            ...(materialId ? { material: materialId } : {}),
            ...(gapCm ? { gap: String(gapCm) } : {}),
          },
        })}
      />

      <H1>{product.name}</H1>
      <Muted>{product.artisans?.workshop_name} · {product.description}</Muted>

      <H2>Tanya AI desainer</H2>
      <Field label="Ceritakan kebutuhanmu" placeholder="mis. meja kerja untuk kamar 3x3 m, gaya minimalis terang"
             value={aiPrompt} onChangeText={setAiPrompt} multiline />
      <Button variant="secondary" title="Sarankan desain" onPress={askAi} loading={ai.isPending}
              disabled={aiPrompt.trim().length < 3} />
      {ai.error && <ErrorText>AI belum bisa menjawab. Silakan atur manual.</ErrorText>}
      {aiBrief && <Muted>💡 {aiBrief.rationale}</Muted>}

      <H2>Ukuran</H2>
      <DimensionInput label="Lebar" value={dims.width_cm} min={product.min_width_cm} max={product.max_width_cm}
                      onChange={(v) => setDims({ ...dims, width_cm: v })} />
      <DimensionInput label="Tinggi" value={dims.height_cm} min={product.min_height_cm} max={product.max_height_cm}
                      onChange={(v) => setDims({ ...dims, height_cm: v })} />
      <DimensionInput label="Dalam" value={dims.depth_cm} min={product.min_depth_cm} max={product.max_depth_cm}
                      onChange={(v) => setDims({ ...dims, depth_cm: v })} />

      <H2>Material</H2>
      <View style={styles.chips}>
        {product.materials?.map((m) => (
          <Pressable key={m.id} onPress={() => setMaterialId(m.id)}
                     style={[styles.chip, m.id === materialId && styles.chipActive]}>
            <View style={[styles.swatch, { backgroundColor: m.color_hex ?? colors.surface }]} />
            <Text style={{ color: colors.fg }}>{m.name}</Text>
          </Pressable>
        ))}
      </View>

      <Field label="Catatan untuk pengrajin" value={notes} onChangeText={setNotes} multiline maxLength={2000} />

      <View style={styles.total}>
        <Muted>Estimasi harga</Muted>
        <Text style={styles.price}>{quote.isFetching ? "menghitung…" : formatRupiah(quote.data)}</Text>
        <Muted>Harga final ditentukan pengrajin setelah meninjau spesifikasi.</Muted>
      </View>
      <Button title="Lanjut ke ringkasan" onPress={submit} disabled={!quote.data} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 8,
          borderRadius: 999, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.surface },
  chipActive: { borderColor: colors.accent, borderWidth: 2 },
  swatch: { width: 16, height: 16, borderRadius: 8 },
  total: { padding: 12, borderRadius: 12, backgroundColor: colors.surface, gap: 2 },
  price: { fontSize: 22, fontWeight: "700", color: colors.accent },
});
