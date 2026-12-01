// Pusat Bantuan & FAQ meinhaus.
import { router } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppBar, Btn, Card, kitStyles } from "@/components/kit";
import { fonts, palette, radius } from "@/theme";

const FAQS = [
  {
    q: "Bagaimana cara memastikan furnitur muat di ruangan?",
    a: "Buka halaman produk lalu tekan 'Lihat di Ruanganmu'. Atur lebar, tinggi, dan kedalaman sesuai ruangmu, lalu tekan tombol AR untuk melihat ukuran 1:1 langsung lewat kamera HP.",
  },
  {
    q: "Apa beda harga estimasi dan harga final?",
    a: "Harga estimasi dihitung otomatis dari ukuran dan jenis kayu yang kamu pilih. Setelah spesifikasi dikirim, mitra pengrajin meninjau detail pesanan lalu mengajukan harga final dan perkiraan selesai untuk kamu setujui.",
  },
  {
    q: "Bagaimana skema pembayaran di meinhaus?",
    a: "Pembayaran dilakukan bertahap: uang muka (DP 50%) dibayar setelah kamu menyetujui usulan harga untuk memulai pembelian bahan & produksi, lalu pelunasan (sisa 50% + ongkir) dilakukan sebelum pengiriman.",
  },
  {
    q: "Apakah semua kayu yang digunakan legal?",
    a: "Mitra pengrajin meinhaus menggunakan pasokan kayu rakyat dengan legalitas SVLK atau Deklarasi Mandiri pemasok legal. Informasi material lengkap tersedia di fitur KENALIN.",
  },
  {
    q: "Bagaimana cara menghubungi pengrajin?",
    a: "Setelah mengirim spesifikasi pesanan, buka tab Pesanan → pilih pesananmu → tekan tombol 'Chat pengrajin' untuk berdiskusi langsung mengenai detail finishing atau pengiriman.",
  },
];

export default function HelpScreen() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <AppBar title="Bantuan meinhaus" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Card style={{ backgroundColor: palette.surface }}>
          <Text style={styles.heroTitle}>Ada yang bisa kami bantu?</Text>
          <Text style={kitStyles.body}>
            Temukan jawaban cepat seputar pemesanan furnitur custom, AR 1:1, pembayaran bertahap, dan pengiriman.
          </Text>
        </Card>

        <View style={{ gap: 10 }}>
          <Text style={styles.sectionTitle}>Pertanyaan yang sering ditanyakan</Text>
          {FAQS.map((item, idx) => {
            const open = openIdx === idx;
            return (
              <Card key={item.q} style={{ padding: 0, overflow: "hidden" }}>
                <Pressable
                  style={styles.faqBtn}
                  onPress={() => setOpenIdx(open ? null : idx)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: open }}
                >
                  <Text style={styles.faqQ}>{item.q}</Text>
                  <Text style={styles.chevron}>{open ? "−" : "+"}</Text>
                </Pressable>
                {open && (
                  <View style={styles.faqBody}>
                    <Text style={kitStyles.body}>{item.a}</Text>
                  </View>
                )}
              </Card>
            );
          })}
        </View>

        <Card>
          <Text style={styles.sectionTitle}>Hubungi Tim meinhaus</Text>
          <Text style={kitStyles.muted}>Jam operasional: Senin – Sabtu, 09.00 – 17.00 WIB</Text>
          <View style={{ gap: 8, marginTop: 4 }}>
            <Btn title="Email Tim meinhaus" variant="outline"
                 onPress={() => Linking.openURL("mailto:halo@meinhaus.id?subject=Bantuan%20Pesanan%20meinhaus").catch(() => {})} />
            <Btn title="Lihat Pesanan & Chat Pengrajin" onPress={() => router.push("/orders")} />
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40, gap: 16 },
  heroTitle: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, color: palette.ink },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: palette.ink },
  faqBtn: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, padding: 16 },
  faqQ: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: palette.ink },
  chevron: { fontFamily: fonts.bold, fontSize: 18, color: palette.primary },
  faqBody: { paddingHorizontal: 16, paddingBottom: 16, paddingTop: 0 },
});
