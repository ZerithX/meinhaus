// Syarat & Ketentuan / Kebijakan Privasi — DRAF untuk prototipe, perlu ditinjau sebelum rilis.
import { useLocalSearchParams } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { AppBar } from "@/components/kit";
import { fonts, palette } from "@/theme";

type Doc = { title: string; sections: { h: string; p: string }[] };

const DOCS: Record<"terms" | "privacy", Doc> = {
  terms: {
    title: "Syarat & Ketentuan",
    sections: [
      { h: "1. Tentang meinhaus", p: "meinhaus mempertemukan pembeli dengan pengrajin furnitur lokal untuk pesanan custom. meinhaus bukan penjual furnitur; kontrak pengerjaan terjadi antara pembeli dan pengrajin." },
      { h: "2. Estimasi & harga final", p: "Harga di katalog adalah estimasi untuk ukuran standar. Harga dan tenggat final diajukan pengrajin setelah meninjau spesifikasi, dan baru berlaku setelah kamu menyetujuinya." },
      { h: "3. Pembayaran", p: "Pembayaran terdiri dari uang muka (DP) dan pelunasan. Dana ditahan oleh mitra pembayaran dan diteruskan ke pengrajin sesuai tahap pengerjaan. Pada versi prototipe, pembayaran hanya simulasi." },
      { h: "4. Pembatalan", p: "Pesanan dapat dibatalkan tanpa biaya sebelum DP dibayar. Setelah DP dibayar, pembatalan mengikuti kesepakatan dengan pengrajin karena bahan mungkin sudah disiapkan." },
      { h: "5. Ukuran & AR", p: "Fitur AR membantu memperkirakan ukuran di ruanganmu, tetapi hasil ukur kamera bisa meleset beberapa sentimeter. Ukuran final dikonfirmasi pengrajin." },
      { h: "6. Legalitas kayu", p: "Pengrajin menyatakan asal-usul kayu (SVLK atau Deklarasi Mandiri) dan bertanggung jawab atas kebenaran informasi tersebut." },
    ],
  },
  privacy: {
    title: "Kebijakan Privasi",
    sections: [
      { h: "Data yang kami kumpulkan", p: "Nama, email, nomor HP, alamat pengiriman, spesifikasi pesanan, pesan chat dengan pengrajin, dan foto yang kamu unggah (mis. foto ruangan untuk fitur Desainin)." },
      { h: "Untuk apa", p: "Memproses pesanan, menghubungkan kamu dengan pengrajin dan kurir, mengirim notifikasi status, serta meningkatkan layanan. Kami tidak menjual data pribadimu." },
      { h: "Siapa yang dapat melihat", p: "Pengrajin hanya melihat data yang dibutuhkan untuk pesanan yang ditujukan kepadanya (nama, spesifikasi, alamat kirim setelah DP). Data disimpan di penyedia cloud dengan pembatasan akses per pengguna." },
      { h: "Hak kamu (UU PDP No. 27/2022)", p: "Kamu berhak mengakses, memperbaiki, dan meminta penghapusan data pribadimu. Hapus akun tersedia di Profil; permintaan diproses maksimal 30 hari. Riwayat transaksi disimpan secara anonim bila diwajibkan hukum." },
      { h: "Kontak", p: "Pertanyaan soal privasi dapat dikirim melalui menu Bantuan di aplikasi." },
    ],
  },
};

export default function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc?: string }>();
  const d = DOCS[doc === "privacy" ? "privacy" : "terms"];
  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <AppBar title={d.title} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48, gap: 16 }}>
        <Text style={styles.draft}>Draf untuk prototipe · terakhir diperbarui 16 November 2026</Text>
        {d.sections.map((s) => (
          <View key={s.h} style={{ gap: 4 }}>
            <Text style={styles.h}>{s.h}</Text>
            <Text style={styles.p}>{s.p}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  draft: { fontFamily: fonts.semibold, fontSize: 12, color: "#7C4902", backgroundColor: "#FEF5ED", padding: 10, borderRadius: 8 },
  h: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 22, color: palette.ink },
  p: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: palette.inkMuted },
});
