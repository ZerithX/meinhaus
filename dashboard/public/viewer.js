// Viewer 3D/AR meinhaus (dipakai viewer.html). Dipisah dari HTML agar CSP bisa melarang skrip inline.
const q = new URLSearchParams(location.search);
const mv = document.getElementById("mv");
const $ = (id) => document.getElementById(id);
const msg = $("msg");
const num = (k, def) => { const v = parseFloat(q.get(k) ?? ""); return Number.isFinite(v) && v > 0 ? v : def; };
const FIT_CLEARANCE_CM = 2; // sama dengan mobile/src/features/customize/fit.ts

// Keamanan: halaman ini satu origin dengan dashboard mitra (sesi login di localStorage),
// jadi SEMUA parameter URL dianggap tidak tepercaya. Model hanya dari Storage publik Supabase,
// teks hanya lewat textContent, deep link kembali hanya ke skema app.
const MODEL_URL = /^https:\/\/[a-z0-9]{20}\.supabase\.co\/storage\/v1\/object\/public\/models\/[\w\-./%]+\.(glb|usdz)$/i;
const src = q.get("src");
if (!src || !MODEL_URL.test(src)) { msg.textContent = "Model tidak ditemukan."; throw new Error("bad src"); }
mv.src = src;
const ios = q.get("ios");
if (ios && MODEL_URL.test(ios)) mv.setAttribute("ios-src", ios);
const arMode = q.get("ar") === "1";
if (arMode) mv.setAttribute("ar", "");

// ---------- state ----------
const panel = q.get("panel") === "1";
const def = { w: num("dw", 0), h: num("dh", 0), d: num("dd", 0) };
const state = {
  w: num("w", def.w), h: num("h", def.h), d: num("d", def.d),
  gap: num("gap", 0),
  mat: q.get("mat") || null,
  color: q.get("color"),
  cal: 100, // kalibrasi tampilan visual (%) di AR tanpa mengubah dimensi cm pesanan
};
// Batas wajar (cm) agar parameter ekstrem tidak membuat skala absurd / layar macet.
const LIMIT = [1, 600];
const lim = (v) => Math.round(Math.min(LIMIT[1], Math.max(LIMIT[0], v)));
const range = {
  w: [lim(num("wmin", 1)), lim(num("wmax", 600))], h: [lim(num("hmin", 1)), lim(num("hmax", 600))], d: [lim(num("dmin", 1)), lim(num("dmax", 600))],
};
for (const k of ["w", "h", "d"]) if (state[k]) state[k] = Math.min(range[k][1], Math.max(range[k][0], Math.round(state[k])));
state.gap = state.gap ? Math.min(2000, Math.round(state.gap)) : 0;
if (state.color && !/^[0-9a-fA-F]{6}$/.test(state.color)) state.color = null;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const safeDecode = (s) => { try { return decodeURIComponent(s); } catch { return ""; } };
const mats = (q.get("mats") || "").split(",").filter(Boolean).slice(0, 20).map((s) => {
  const [id, name, hex] = s.split("~");
  return { id, name: safeDecode(name || "").slice(0, 40), hex: /^[0-9a-fA-F]{6}$/.test(hex || "") ? hex : null };
}).filter((m) => UUID.test(m.id || ""));
if (state.mat && !UUID.test(state.mat)) state.mat = null;
if (state.mat) state.color = mats.find((m) => m.id === state.mat)?.hex ?? state.color;

// ---------- skala 1:1 dari ukuran objek ----------
// Ukuran asli model (meter, skala 1) diukur dari bounding box saat dimuat, lalu
// skala = ukuran target (cm) / ukuran terukur. Jadi 1:1 tetap tepat walau file GLB
// tidak persis sama dengan ukuran default produk (mis. model dari pengrajin).
let natural = null;      // {x,y,z} meter pada skala 1
let center = null;       // pusat bounding box (meter, skala 1)
const hasTarget = state.w > 0 && state.h > 0 && state.d > 0;
function applyScale() {
  const k = state.cal / 100;
  if (natural && hasTarget) {
    mv.scale = `${((state.w / 100) * k / natural.x).toFixed(5)} ${((state.h / 100) * k / natural.y).toFixed(5)} ${((state.d / 100) * k / natural.z).toFixed(5)}`;
  } else if (!hasTarget) {
    mv.scale = `${(num("sx", 1) * k).toFixed(5)} ${(num("sy", 1) * k).toFixed(5)} ${(num("sz", 1) * k).toFixed(5)}`;
  }
}
async function measureNatural() {
  mv.scale = "1 1 1";
  await mv.updateComplete;
  const s = mv.getDimensions(); const c = mv.getBoundingBoxCenter();
  if (s.x > 0 && s.y > 0 && s.z > 0) { natural = { x: s.x, y: s.y, z: s.z }; center = { x: c.x, y: c.y, z: c.z }; }
}
/** Ukuran yang benar-benar tampil (cm) — untuk verifikasi 1:1. */
function shownCm() {
  const s = mv.getDimensions();
  return { w: Math.round(s.x * 100), h: Math.round(s.y * 100), d: Math.round(s.z * 100) };
}
function applyColor() {
  if (!mv.model || !state.color || !/^[0-9a-fA-F]{6}$/.test(state.color)) return;
  // Hanya material kayu yang diwarnai (gagang/aksen tetap). Model tanpa material "wood" → semua.
  const all = mv.model.materials; const wood = all.filter((m) => m.name === "wood");
  for (const m of (wood.length ? wood : all)) m.pbrMetallicRoughness.setBaseColorFactor(`#${state.color}`);
}
function placeHotspots() {
  if (!natural || !hasTarget) return;
  // posisi dalam koordinat model (meter, sebelum skala; skala ikut diterapkan model-viewer)
  const W = natural.x, H = natural.y, D = natural.z, c = center;
  const bottom = c.y - H / 2;
  mv.updateHotspot({ name: "hotspot-panjang", position: `${c.x} ${bottom} ${c.z + D / 2}`, normal: "0 0 1" });
  mv.updateHotspot({ name: "hotspot-lebar", position: `${c.x + W / 2} ${bottom} ${c.z}`, normal: "1 0 0" });
  mv.updateHotspot({ name: "hotspot-tinggi", position: `${c.x + W / 2} ${c.y} ${c.z + D / 2}`, normal: "1 0 1" });
}
function fitInfo() {
  if (!state.gap) return null;
  const spare = state.gap - state.w;
  return { fits: spare >= FIT_CLEARANCE_CM, spare };
}
function render() {
  $("vW").textContent = `${state.w} cm`; $("vD").textContent = `${state.d} cm`; $("vH").textContent = `${state.h} cm`;
  $("dimW").textContent = `Panjang ${state.w} cm`; $("dimD").textContent = `Lebar ${state.d} cm`; $("dimH").textContent = `Tinggi ${state.h} cm`;
  const f = fitInfo(); const fit = $("fit"); const chip = $("fitChip");
  if (!f) { fit.className = "fit"; chip.hidden = true; }
  else {
    const text = f.fits ? `✓ Muat · sisa ±${f.spare} cm` : `⚠ Tidak muat · kurang ${state.w - state.gap + FIT_CLEARANCE_CM} cm`;
    fit.className = `fit ${f.fits ? "ok" : "err"}`; fit.textContent = text;
    chip.className = `chip ${f.fits ? "ok" : "err"}`; chip.textContent = text; chip.hidden = false;
  }
  document.querySelectorAll(".mat").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.id === state.mat)));
  const matName = mats.find((m) => m.id === state.mat)?.name;
  $("miniDims").textContent = `${state.w} × ${state.d} × ${state.h} cm`;
  const mf = $("miniFit");
  mf.textContent = f ? (f.fits ? `✓ Muat · sisa ±${f.spare} cm` : `⚠ Tidak muat`) : (matName || "P × L × T");
  mf.className = f ? (f.fits ? "ok" : "err") : "";
  $("calVal").textContent = `${state.cal}%`;
  $("cal").value = String(state.cal);
  $("calReset").disabled = state.cal === 100;
  const calChip = $("calChip");
  if (state.cal === 100) { calChip.hidden = true; }
  else { calChip.textContent = `Tampilan ${state.cal}% (bukan 1:1)`; calChip.hidden = false; }
  applyScale(); applyColor();
}

// ---------- AR Google (Scene Viewer) ----------
const IS_ANDROID = /Android/i.test(navigator.userAgent);
const MODEL_ID = (src.match(/\/models\/([0-9a-f-]{36})\/model\.glb$/i) || [])[1] || null;
/**
 * URL intent Scene Viewer — format sama persis dengan @google/model-viewer 4.0.0 (openSceneViewer):
 * scene-viewer/1.2, mode=ar_preferred, package Google App, file= di akhir. GLB ber-skala & warna dari
 * Edge Function ar-model; path diakhiri ".glb" agar Scene Viewer mengenali tipe file.
 */
const SV_FAIL = "#sv-gagal";
let svListener = null;
function sceneViewerUrl() {
  if (!MODEL_ID || !natural || !hasTarget) return null;
  const glb = new URL(`${new URL(src).origin}/functions/v1/ar-model/model.glb`);
  glb.searchParams.set("id", MODEL_ID);
  glb.searchParams.set("sx", (state.w / 100 / natural.x).toFixed(4));
  glb.searchParams.set("sy", (state.h / 100 / natural.y).toFixed(4));
  glb.searchParams.set("sz", (state.d / 100 / natural.z).toFixed(4));
  if (state.color && /^[0-9a-fA-F]{6}$/.test(state.color)) glb.searchParams.set("c", state.color.toLowerCase());
  const p = new URLSearchParams({
    mode: "ar_preferred",
    disable_occlusion: "true",
    resizable: "false",                                 // kunci skala 1:1 (tidak bisa dicubit)
    title: `${q.get("name") || "Furnitur"} · ${state.w}×${state.d}×${state.h} cm`,
  });
  const fallback = new URL(location.href); fallback.hash = SV_FAIL;
  return `intent://arvr.google.com/scene-viewer/1.2?${p.toString()}&file=${encodeURIComponent(glb.toString())}` +
    `#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;` +
    `S.browser_fallback_url=${encodeURIComponent(fallback.toString())};end;`;
}
/** Buka Scene Viewer lewat klik <a> (seperti model-viewer); bila gagal Chrome mengganti hash → beri tahu. */
function openSceneViewer(onFail) {
  const url = sceneViewerUrl(); if (!url) return false;
  if (svListener) self.removeEventListener("hashchange", svListener);
  svListener = () => {
    if (location.hash !== SV_FAIL) return;
    self.removeEventListener("hashchange", svListener); svListener = null;
    history.back();
    onFail();
  };
  self.addEventListener("hashchange", svListener);
  const a = document.createElement("a"); a.href = url; a.rel = "noopener";
  document.body.append(a); a.click(); a.remove();
  return true;
}

// ---------- panel ----------
if (panel && hasTarget) {
  document.body.classList.add("panel-on");
  $("pname").textContent = q.get("name") || "Furnitur";
  if (state.gap) $("gap").value = state.gap;
  // Dibangun dengan DOM API (bukan innerHTML) → nama material dari URL tidak bisa menyisipkan skrip.
  for (const m of mats) {
    const b = document.createElement("button");
    b.className = "mat"; b.setAttribute("role", "radio"); b.dataset.id = m.id; b.setAttribute("aria-checked", "false");
    const sw = document.createElement("span"); sw.className = "sw"; sw.style.background = `#${m.hex || "ccc"}`;
    b.append(sw, document.createTextNode(m.name));
    $("mats").append(b);
  }
  if (!mats.length) document.querySelector('[data-tab="material"]').hidden = true;

  document.querySelectorAll(".tabs button").forEach((t) => t.addEventListener("click", () => {
    document.querySelectorAll(".tabs button").forEach((b) => b.setAttribute("aria-selected", String(b === t)));
    document.querySelectorAll("[data-pane]").forEach((p) => { p.hidden = p.dataset.pane !== t.dataset.tab; });
  }));
  document.querySelectorAll(".step button").forEach((b) => b.addEventListener("click", () => {
    const k = b.dataset.dim; const [lo, hi] = range[k];
    state[k] = Math.min(hi, Math.max(lo, state[k] + Number(b.dataset.d))); render();
    if (!document.body.classList.contains("ar-on")) mv.updateFraming().then(() => setTimeout(frameAbovePanel, 50));
  }));
  $("gap").addEventListener("input", (e) => { const v = parseInt(e.target.value, 10); state.gap = v > 0 ? v : 0; render(); });
  $("cal").addEventListener("input", (e) => {
    const v = parseInt(e.target.value, 10);
    state.cal = Number.isFinite(v) ? Math.min(150, Math.max(50, v)) : 100;
    render();
  });
  $("calReset").addEventListener("click", () => { state.cal = 100; render(); });
  $("mats").addEventListener("click", (e) => {
    const b = e.target.closest(".mat"); if (!b) return;
    state.mat = b.dataset.id; state.color = mats.find((m) => m.id === state.mat)?.hex ?? state.color; render();
  });

  // Panel bisa diciutkan agar kamera AR tidak terhalang; bar mini tetap menampilkan ukuran.
  const setMin = (min) => {
    document.body.classList.toggle("panel-min", min);
    if (!document.body.classList.contains("ar-on")) {
      if (!min) $("closePanel").focus({ preventScroll: true }); else $("openPanel").focus({ preventScroll: true });
      setTimeout(frameAbovePanel, 30);
    }
  };
  $("closePanel").addEventListener("click", () => setMin(true));
  $("openPanel").addEventListener("click", () => setMin(false));
  document.querySelector("#panel .grab").addEventListener("click", () => setMin(true));
  window.__setPanelMin = setMin;

  const arStart = $("arStart");
  if (!arMode) arStart.hidden = true;
  let useSceneViewer = false;
  const svFailed = () => {
    useSceneViewer = false;
    msg.textContent = "AR tidak bisa dibuka di perangkat/browser ini. Gunakan cek ukuran manual.";
  };
  const startWebXR = async () => {
    msg.textContent = "";
    if (!mv.canActivateAR) {
      if (useSceneViewer && openSceneViewer(svFailed)) return;
      msg.textContent = "AR tidak didukung di perangkat/browser ini. Gunakan cek ukuran manual di bawah.";
      return;
    }
    // Kembalikan cameraTarget & sudut orbit sebelum masuk WebXR (sama seperti modelviewer.dev),
    // agar alas + kotak penempatan jatuh di bagian bawah layar menghadap lurus ke depan.
    mv.cameraTarget = "auto auto auto";
    mv.cameraOrbit = "0deg 75deg auto";
    mv.jumpCameraToGoal();
    await mv.updateComplete;
    await mv.activateAR();
  };
  // Prioritaskan WebXR (Android Chrome) / Quick Look (iOS Safari) — sama seperti modelviewer.dev.
  // Scene Viewer (AR Google) hanya dipakai sebagai cadangan bila browser tidak mendukung WebXR.
  arStart.addEventListener("click", startWebXR);
  $("arWebxr").addEventListener("click", startWebXR);
  if (arMode && IS_ANDROID && MODEL_ID) {
    fetch(`${new URL(src).origin}/functions/v1/ar-model?id=${MODEL_ID}`, { method: "HEAD" })
      .then((r) => { if (r.ok) useSceneViewer = true; })
      .catch(() => { /* fungsi belum di-deploy → tetap WebXR */ });
  }

  const ret = q.get("ret");
  // Hanya kembali ke layar Atur ukuran di app: APK (meinhaus://) atau Expo Go saat pengembangan
  // (host lokal / tunnel exp.direct). Mencegah open redirect ke situs/bundle Expo milik orang lain.
  const RET = new RegExp(
    "^(meinhaus://customize/|exps?://(localhost|127\\.0\\.0\\.1|10(\\.\\d{1,3}){3}|192\\.168(\\.\\d{1,3}){2}|172\\.(1[6-9]|2\\d|3[01])(\\.\\d{1,3}){2}|[a-z0-9-]+\\.exp\\.direct)(:\\d+)?/--/customize/)" +
    "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", "i");
  if (ret && RET.test(ret)) {
    $("useBtn").hidden = false; $("miniUse").hidden = false;
    const useSize = () => {
      const out = new URLSearchParams({ w: state.w, h: state.h, d: state.d });
      if (state.mat) out.set("material", state.mat);
      if (state.gap) { out.set("gap", state.gap); out.set("fit", "ar"); }
      location.href = ret + (ret.includes("?") ? "&" : "?") + out.toString();
    };
    $("useBtn").addEventListener("click", useSize);
    $("miniUse").addEventListener("click", useSize);
  }
}

// Mode panel (sebelum AR): panel menutup ±separuh bawah layar → turunkan target kamera & mundurkan
// kamera agar furnitur tampil di area atas panel. Saat AR, kamera mengikuti HP (tidak berpengaruh).
async function frameAbovePanel() {
  if (!document.body.classList.contains("panel-on")) return;
  await mv.updateComplete;
  const cover = document.body.classList.contains("panel-min") ? $("mini") : $("panel");
  const panelH = cover.getBoundingClientRect().height + (cover === $("mini") ? 24 : 0);
  const share = Math.min(0.62, panelH / window.innerHeight);      // porsi layar tertutup panel
  const dims = mv.getDimensions();                                 // meter, sudah termasuk skala
  const size = Math.max(dims.x, dims.y, dims.z);
  // Batas zoom-out bawaan = jarak bingkai awal → buka agar kamera bisa mundur.
  mv.maxCameraOrbit = "auto auto 50m";
  // Jarak kamera: model mengisi ±55% tinggi area terlihat & ±70% lebar layar.
  const tanHalf = Math.tan(((mv.getFieldOfView() || 45) * Math.PI) / 360);
  const aspect = window.innerWidth / window.innerHeight;
  const visible = 1 - share;
  const rH = Math.max(dims.y, dims.z) / (visible * 0.55) / (2 * tanHalf);
  const rW = Math.max(dims.x, dims.z) / 0.7 / (2 * tanHalf * aspect);
  const r = Math.max(rH, rW, size * 1.5);
  // Geser target ke bawah agar pusat model jatuh di tengah area di atas panel.
  const viewH = 2 * r * tanHalf;
  mv.cameraTarget = `0m ${(dims.y / 2 - (share / 2) * viewH).toFixed(3)}m 0m`;
  mv.cameraOrbit = `30deg 72deg ${r.toFixed(3)}m`;
  mv.jumpCameraToGoal();
}

mv.addEventListener("load", async () => {
  if (hasTarget) await measureNatural();
  placeHotspots(); render();
  await mv.updateComplete;
  if (natural) {
    const s = shownCm();
    console.info(`[1:1] model asli ${(natural.x*100).toFixed(1)}×${(natural.y*100).toFixed(1)}×${(natural.z*100).toFixed(1)} cm → tampil ${s.w}×${s.h}×${s.d} cm, target ${state.w}×${state.h}×${state.d} cm`);
  }
  mv.updateFraming();
  setTimeout(frameAbovePanel, 50);
});
mv.addEventListener("ar-status", (e) => {
  const s = e.detail.status;
  if (s === "failed") msg.textContent = "AR tidak didukung di perangkat/browser ini.";
  if (s === "session-started") {
    document.body.classList.add("ar-on");
    window.__setPanelMin?.(true);              // kamera bebas saat AR
  }
  if (s === "not-presenting" || s === "failed") {
    document.body.classList.remove("ar-on");
    window.__setPanelMin?.(false);
    setTimeout(frameAbovePanel, 50);
  }
});
mv.addEventListener("error", () => { msg.textContent = "Gagal memuat model 3D."; });
if (!hasTarget) applyScale();
