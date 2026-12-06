import * as Linking from "expo-linking";
import { StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";
import { env } from "@/lib/env";
import { publicUrl } from "@/lib/supabase";
import type { Dimensions, Product } from "@/types/domain";

interface ViewerInput {
  product: Product;
  dims: Dimensions;
  colorHex?: string | null;
  materialId?: string;
  gapCm?: number;
}

/**
 * Bangun URL viewer.html. Skala = ukuran custom / ukuran default model,
 * sehingga preview dan AR mengikuti dimensi pilihan user.
 */
export function buildViewerUrl({ product, dims, colorHex, materialId, gapCm }: ViewerInput, ar: boolean) {
  const src = publicUrl("models", product.model_glb_path);
  if (!src) return null;
  const params = new URLSearchParams({
    src,
    sx: (dims.width_cm / product.default_width_cm).toFixed(3),
    sy: (dims.height_cm / product.default_height_cm).toFixed(3),
    sz: (dims.depth_cm / product.default_depth_cm).toFixed(3),
  });
  if (colorHex) params.set("color", colorHex.replace("#", ""));
  if (ar) {
    params.set("ar", "1");
    params.set("panel", "1");
    params.set("name", product.name);
    params.set("w", String(dims.width_cm));
    params.set("h", String(dims.height_cm));
    params.set("d", String(dims.depth_cm));
    params.set("dw", String(product.default_width_cm));
    params.set("dh", String(product.default_height_cm));
    params.set("dd", String(product.default_depth_cm));
    params.set("wmin", String(product.min_width_cm));
    params.set("wmax", String(product.max_width_cm));
    params.set("hmin", String(product.min_height_cm));
    params.set("hmax", String(product.max_height_cm));
    params.set("dmin", String(product.min_depth_cm));
    params.set("dmax", String(product.max_depth_cm));
    if (product.materials?.length) {
      const mats = product.materials
        .map((m) => `${m.id}~${encodeURIComponent(m.name)}~${(m.color_hex ?? "").replace("#", "")}`)
        .join(",");
      params.set("mats", mats);
    }
    if (materialId) params.set("mat", materialId);
    if (gapCm && gapCm > 0) params.set("gap", String(gapCm));
    params.set("ret", Linking.createURL(`/customize/${product.id}`));
  }
  // Sengaja TIDAK mengirim .usdz: tanpa ios-src, model-viewer membuat USDZ dari scene
  // sehingga skala & warna custom ikut ke AR Quick Look di iPhone.
  return `${env.viewerUrl}?${params.toString()}`;
}

/** Preview 3D di dalam app (putar/zoom). AR dibuka lewat openInAR(). */
export function ARViewer(props: ViewerInput) {
  const uri = buildViewerUrl(props, false);
  if (!uri) return <View style={[styles.box, styles.empty]} />;
  return (
    <View style={styles.box}>
      <WebView source={{ uri }} originWhitelist={["https://*"]} style={styles.web} />
    </View>
  );
}

/**
 * AR di WebView tidak didukung (WebXR / Quick Look butuh browser asli),
 * jadi buka halaman yang sama di Chrome (Android, WebXR) atau Safari (iOS, Quick Look).
 */
export async function openInAR(props: ViewerInput) {
  const uri = buildViewerUrl(props, true);
  if (uri) await Linking.openURL(uri);
}

const styles = StyleSheet.create({
  box: { height: 320, borderRadius: 16, overflow: "hidden", backgroundColor: "#f5f2ed" },
  empty: { opacity: 0.5 },
  web: { flex: 1, backgroundColor: "transparent" },
});
