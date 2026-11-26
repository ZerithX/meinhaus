// Cek "muat / tidak muat" (Figma B2 · Cek ukuran). Sama dengan logika di dashboard/public/viewer.html.
export const FIT_CLEARANCE_CM = 2; // ruang sela minimal agar furnitur bisa masuk

export interface FitCheck {
  /** lebar ruang/celah yang tersedia (cm) */
  gapCm: number;
  method: "ar" | "manual";
}

export function fitStatus(widthCm: number, gapCm: number) {
  const spare = gapCm - widthCm;
  return { fits: spare >= FIT_CLEARANCE_CM, spare };
}

export function fitLabel(widthCm: number, check: FitCheck) {
  const { fits, spare } = fitStatus(widthCm, check.gapCm);
  const via = check.method === "ar" ? "Dicek lewat AR" : "Diukur manual";
  return fits
    ? `${via} · muat di celah ±${check.gapCm} cm (sisa ${spare} cm)`
    : `${via} · celah ±${check.gapCm} cm kurang ${Math.max(0, widthCm - check.gapCm + FIT_CLEARANCE_CM)} cm`;
}

/** Perbandingan tinggi dengan benda sehari-hari (Figma: "Tingginya kira-kira setinggi kasur…"). */
export function heightComparison(heightCm: number, category: string) {
  if (heightCm <= 50) return "Tingginya kira-kira setinggi lutut orang dewasa.";
  if (heightCm <= 62) return category === "meja"
    ? "Tingginya kira-kira setinggi kasur pada umumnya, jadi pas sebagai meja samping tempat tidur."
    : "Tingginya kira-kira setinggi kasur pada umumnya.";
  if (heightCm <= 80) return "Tingginya kira-kira setinggi meja makan atau meja kerja standar.";
  if (heightCm <= 120) return "Tingginya kira-kira setinggi pinggang sampai dada orang dewasa.";
  if (heightCm <= 175) return "Tingginya kira-kira setinggi bahu orang dewasa.";
  return "Lebih tinggi dari orang dewasa rata-rata — pastikan jarak ke plafon cukup.";
}
