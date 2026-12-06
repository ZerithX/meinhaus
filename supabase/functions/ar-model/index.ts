// ar-model: GLB berukuran & berwarna custom untuk Google Scene Viewer (AR native Android).
// Scene Viewer hanya bisa memuat URL file .glb (tanpa atribut scale/warna seperti model-viewer),
// jadi fungsi ini mengambil model publik dari Storage lalu:
//   1. membungkus node akar scene dengan node baru ber-`scale` (sx, sy, sz) → ukuran 1:1 sesuai pilihan,
//   2. mengganti baseColorFactor material bernama "wood" (warna material kayu).
// Tidak ada data pribadi; fungsi publik (verify_jwt = false) karena Scene Viewer tidak bisa mengirim header.
//
// GET /functions/v1/ar-model?id=<uuid produk>&sx=1.2&sy=1&sz=0.9&c=b07a45

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const MAX_GLB_BYTES = 30 * 1024 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS" };
const fail = (status: number, msg: string) =>
  new Response(msg, { status, headers: { ...cors, "Content-Type": "text/plain" } });

function scaleParam(v: string | null): number | null {
  const n = Number(v ?? "1");
  return Number.isFinite(n) && n >= 0.05 && n <= 20 ? Math.round(n * 100000) / 100000 : null;
}

/** sRGB hex → faktor linear (glTF baseColorFactor adalah linear). */
function hexToLinear(hex: string): [number, number, number, number] {
  const c = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return [c[0], c[1], c[2], 1];
}

const enc = new TextEncoder();
const dec = new TextDecoder();

function patchGlb(glb: Uint8Array, scale: [number, number, number], color: string | null): Uint8Array {
  const dv = new DataView(glb.buffer, glb.byteOffset, glb.byteLength);
  if (dv.getUint32(0, true) !== 0x46546c67 || dv.getUint32(4, true) !== 2) throw new Error("bukan GLB v2");
  const jsonLen = dv.getUint32(12, true);
  if (dv.getUint32(16, true) !== 0x4e4f534a) throw new Error("chunk JSON tidak ditemukan");
  const json = JSON.parse(dec.decode(glb.subarray(20, 20 + jsonLen)));
  const rest = glb.subarray(20 + jsonLen); // chunk BIN (tidak diubah)

  // 1. skala: node baru sebagai induk semua node akar scene aktif
  const sceneIdx = json.scene ?? 0;
  const scene = json.scenes?.[sceneIdx];
  if (!scene?.nodes?.length) throw new Error("scene kosong");
  json.nodes = json.nodes ?? [];
  json.nodes.push({ name: "meinhaus-scale", scale, children: scene.nodes });
  scene.nodes = [json.nodes.length - 1];

  // 2. warna kayu
  if (color) {
    const all = json.materials ?? [];
    const wood = all.filter((m: { name?: string }) => m.name === "wood");
    for (const m of wood.length ? wood : all) {
      m.pbrMetallicRoughness = { ...(m.pbrMetallicRoughness ?? {}), baseColorFactor: hexToLinear(color) };
      delete m.pbrMetallicRoughness.baseColorTexture; // warna polos, tekstur lama tidak menimpa
    }
  }

  // susun ulang: JSON dipadding spasi ke kelipatan 4 byte
  let jsonBytes = enc.encode(JSON.stringify(json));
  const pad = (4 - (jsonBytes.length % 4)) % 4;
  if (pad) { const p = new Uint8Array(jsonBytes.length + pad).fill(0x20); p.set(jsonBytes); jsonBytes = p; }
  const total = 12 + 8 + jsonBytes.length + rest.length;
  const out = new Uint8Array(total);
  const o = new DataView(out.buffer);
  o.setUint32(0, 0x46546c67, true); o.setUint32(4, 2, true); o.setUint32(8, total, true);
  o.setUint32(12, jsonBytes.length, true); o.setUint32(16, 0x4e4f534a, true);
  out.set(jsonBytes, 20);
  out.set(rest, 20 + jsonBytes.length);
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "GET" && req.method !== "HEAD") return fail(405, "method not allowed");

  const q = new URL(req.url).searchParams;
  const id = q.get("id") ?? "";
  const sx = scaleParam(q.get("sx")), sy = scaleParam(q.get("sy")), sz = scaleParam(q.get("sz"));
  const c = q.get("c");
  if (!UUID.test(id) || sx == null || sy == null || sz == null) return fail(400, "invalid params");
  if (c != null && !/^[0-9a-fA-F]{6}$/.test(c)) return fail(400, "invalid color");

  const src = `${SUPABASE_URL}/storage/v1/object/public/models/${id}/model.glb`;
  const res = await fetch(src, { signal: AbortSignal.timeout(15_000) });
  if (!res.ok) return fail(404, "model not found");
  const len = Number(res.headers.get("content-length") ?? 0);
  if (len > MAX_GLB_BYTES) return fail(413, "model too large");
  const glb = new Uint8Array(await res.arrayBuffer());
  if (glb.byteLength > MAX_GLB_BYTES) return fail(413, "model too large");

  let out: Uint8Array;
  try { out = patchGlb(glb, [sx, sy, sz], c); } catch (e) {
    console.error("ar-model:", e instanceof Error ? e.message : e);
    return fail(422, "unsupported model");
  }
  return new Response(req.method === "HEAD" ? null : (out.buffer as ArrayBuffer), {
    headers: {
      ...cors,
      "Content-Type": "model/gltf-binary",
      "Content-Length": String(out.byteLength),
      // parameter sama → hasil sama; aman di-cache CDN/HP
      "Cache-Control": "public, max-age=86400, immutable",
    },
  });
});
