const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

export const formatRupiah = (n: number | null | undefined) => (n == null ? "-" : rupiah.format(n));

/** "Rp850.000" (tanpa spasi), gaya kartu produk di desain. */
export const formatRupiahCompact = (n: number | null | undefined) => formatRupiah(n).replace(/\s/g, "");

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
