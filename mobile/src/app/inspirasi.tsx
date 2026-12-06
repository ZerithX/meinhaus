// Inspirasi Ruangan: kurasi furnitur + panduan tata ruang berdasarkan ruangan dari Beranda.
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { AppBar, Btn, Card, kitStyles } from "@/components/kit";
import { ErrorText, Loading } from "@/components/ui";
import { useProducts } from "@/features/catalog/api";
import { ProductCard } from "@/features/catalog/ProductCard";
import { fonts, palette, radius } from "@/theme";

interface RoomMeta {
  title: string;
  image: number;
  summary: string;
  tips: string[];
  categories: string[];
}

const ROOM_META: Record<string, RoomMeta> = {
  "Ruang tamu": {
    title: "Ruang tamu",
    image: require("../../assets/beranda/images/ruang-tamu.jpg"),
    summary: "Buat ruang tamu kompak terasa lapang dengan furnitur kayu berprofil ramping dan penyimpanan vertikal.",
    tips: [
      "Sisakan jarak jalan minimal 60–75 cm antar furnitur agar ruangan tetap lega.",
      "Pilih warna kayu terang atau natural (Pinus/Mahoni) untuk ruangan dengan cahaya alami terbatas.",
    ],
    categories: ["meja", "rak", "kursi", "sofa"],
  },
  "Ruang makan": {
    title: "Ruang makan",
    image: require("../../assets/beranda/images/ruang-makan.jpg"),
    summary: "Meja dan kursi kayu solid tahan lama menjadi pusat berkumpul keluarga yang hangat.",
    tips: [
      "Ukur ruang tarik kursi sekitar 70–80 cm dari tepi meja agar duduk tetap nyaman.",
      "Kayu Jati atau Mahoni cocok untuk meja makan karena kuat dan tahan lembap.",
    ],
    categories: ["meja", "kursi"],
  },
  "Kamar tidur": {
    title: "Kamar tidur",
    image: require("../../assets/beranda/images/kamar-tidur.jpg"),
    summary: "Maksimalkan sudut kamar tidur dengan nakas custom dan lemari yang pas dengan tinggi plafon.",
    tips: [
      "Sesuaikan tinggi nakas sejajar kasur (±50–60 cm) agar nyaman dijangkau.",
      "Cek celah samping tempat tidur lewat AR 1:1 sebelum menentukan lebar nakas atau lemari.",
    ],
    categories: ["meja", "lemari", "rak", "tempat_tidur"],
  },
  "Ruang kerja": {
    title: "Ruang kerja",
    image: require("../../assets/beranda/images/ruang-kerja.jpg"),
    summary: "Meja kerja dengan dimensi pas dan rak buku rapi membantu fokus bekerja dari rumah.",
    tips: [
      "Tinggi meja kerja ergonomis berkisar 72–75 cm dengan kedalaman minimal 55–60 cm untuk laptop dan monitor.",
      "Tambahkan rak buku vertikal di samping meja untuk menghemat luas lantai.",
    ],
    categories: ["meja", "kursi", "rak"],
  },
};

export default function InspirasiScreen() {
  const { room } = useLocalSearchParams<{ room?: string }>();
  const meta = ROOM_META[room ?? ""] ?? ROOM_META["Ruang tamu"]!;
  const { data: products, isLoading, error } = useProducts();

  const matched = (products ?? []).filter((p) => meta.categories.includes(p.category));
  const shown = matched.length > 0 ? matched : (products ?? []);

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <AppBar title={`Inspirasi · ${meta.title}`} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Image source={meta.image} style={styles.hero} contentFit="cover" />

        <View style={{ gap: 6 }}>
          <Text style={styles.title}>Tata {meta.title.toLowerCase()} lebih pas</Text>
          <Text style={kitStyles.body}>{meta.summary}</Text>
        </View>

        <Card style={{ backgroundColor: palette.surface }}>
          <Text style={kitStyles.cardTitle}>Tips penataan</Text>
          {meta.tips.map((t) => (
            <Text key={t} style={kitStyles.body}>• {t}</Text>
          ))}
        </Card>

        <View style={{ gap: 12 }}>
          <Text style={styles.sectionTitle}>Furnitur yang cocok ({shown.length})</Text>
          {isLoading && <Loading />}
          {error && <ErrorText>Gagal memuat produk.</ErrorText>}
          <View style={styles.grid}>
            {shown.map((p) => (
              <View key={p.id} style={styles.gridItem}>
                <ProductCard product={p} onPress={() => router.push(`/product/${p.id}`)} />
              </View>
            ))}
          </View>
        </View>

        <Btn title="Coba rekomendasi AI di Desainin" variant="outline" onPress={() => router.push("/desainin")} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40, gap: 16 },
  hero: { width: "100%", height: 210, borderRadius: radius.lg, backgroundColor: palette.surface },
  title: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 28, color: palette.ink },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: palette.ink },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  gridItem: { width: "48%" },
});
