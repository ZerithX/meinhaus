import { useMutation } from "@tanstack/react-query";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { supabase } from "@/lib/supabase";

export type RoomType = "ruang_tamu" | "kamar_tidur" | "ruang_makan" | "ruang_kerja";
export const ROOM_TYPES: { key: RoomType; label: string }[] = [
  { key: "ruang_tamu", label: "Ruang tamu" },
  { key: "kamar_tidur", label: "Kamar tidur" },
  { key: "ruang_makan", label: "Ruang makan" },
  { key: "ruang_kerja", label: "Ruang kerja" },
];

export interface Recommendation {
  product_id: string;
  product_name: string;
  category: string;
  material_id: string;
  material_name: string;
  width_cm: number;
  height_cm: number;
  depth_cm: number;
  reason: string;
}

export interface DesaininResult {
  source: "gemini" | "aturan";
  analysis: { summary: string; style: string };
  recommendations: Recommendation[];
}

export interface PickedPhoto { uri: string; base64: string }

/**
 * Ambil foto dari kamera/galeri lalu kompres ke maks 1024 px (JPEG 70%) agar ringan dikirim ke AI.
 * @returns null bila pengguna membatalkan; melempar Error bila izin ditolak.
 */
export async function pickRoomPhoto(source: "camera" | "library"): Promise<PickedPhoto | null> {
  const perm = source === "camera"
    ? await ImagePicker.requestCameraPermissionsAsync()
    : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error(source === "camera" ? "Izin kamera ditolak." : "Izin galeri ditolak.");

  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1, allowsEditing: false };
  const result = source === "camera"
    ? await ImagePicker.launchCameraAsync(options)
    : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets[0]) return null;

  const asset = result.assets[0];
  const ctx = ImageManipulator.manipulate(asset.uri);
  if ((asset.width ?? 0) >= (asset.height ?? 0)) ctx.resize({ width: Math.min(1024, asset.width || 1024) });
  else ctx.resize({ height: Math.min(1024, asset.height || 1024) });
  const image = await ctx.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
  if (!saved.base64) throw new Error("Gagal memproses foto.");
  return { uri: saved.uri, base64: saved.base64 };
}

export function useDesainin() {
  return useMutation({
    mutationFn: async (input: {
      image?: string; roomType: RoomType; roomWidthM?: number; roomLengthM?: number; prompt?: string;
    }) => {
      const { data, error } = await supabase.functions.invoke<DesaininResult>("desainin", { body: input });
      if (error) {
        const status = (error as { context?: { status?: number } }).context?.status;
        if (status === 429) throw new Error("Batas 10 permintaan per jam tercapai. Coba lagi nanti.");
        if (status === 401) throw new Error("Sesi berakhir. Silakan masuk lagi.");
        throw new Error("AI sedang tidak bisa dihubungi. Coba lagi sebentar.");
      }
      if (!data) throw new Error("Respon kosong.");
      return data;
    },
  });
}
