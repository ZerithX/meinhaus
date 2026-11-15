import { H1, Muted, Screen } from "@/components/ui";

// IA: Desainin (input foto ruangan + rekomendasi AI). Desain hi-fi belum diterapkan.
// Sementara, AI desainer tersedia di halaman detail produk.
export default function DesaininScreen() {
  return (
    <Screen>
      <H1>Desainin</H1>
      <Muted>Unggah foto ruanganmu dan dapatkan rekomendasi desain furnitur dari AI. Segera hadir.</Muted>
    </Screen>
  );
}
