// Get Started (Figma: "A1 · Get Started", frame 642:581).
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { markOnboardingSeen } from "@/features/onboarding/storage";
import { fonts, palette, radius } from "@/theme";

const hero = require("../../assets/onboarding/hero-ruangan.png");      // poster video hero (786×640)
const tepiMeteran = require("../../assets/onboarding/tepi-meteran.svg"); // 393×18

const RULER_LABELS = [
  { left: 7, text: "0 cm" }, { left: 85.5, text: "10" }, { left: 164, text: "20" },
  { left: 242.5, text: "30" }, { left: 321, text: "40" },
];

const brown = "#2A1C14";  // judul Get Started
const taupe = "#7A675A";  // deskripsi & tautan

export default function WelcomeScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = width / 393;

  const start = async () => {
    await markOnboardingSeen();
    router.replace("/"); // jelajah sebagai tamu, login diminta saat memesan
  };
  const signIn = async () => {
    await markOnboardingSeen();
    router.replace("/sign-in");
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["rgba(249,211,174,0.85)", palette.surface, "rgba(255,253,250,0)"]}
        locations={[0, 0.26442, 1]}
        style={[styles.gradient, { height: 520 * sx }]}
      />

      <View style={{ flex: 1, justifyContent: "flex-end", paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
        {/* Hero: di Figma berupa video; yang tersedia adalah poster-nya */}
        <Image source={hero} style={{ width, height: 320 * sx }} contentFit="cover"
               accessibilityLabel="Ilustrasi ruangan dengan bingkai pemindai AR" />

        {/* Tepi meteran */}
        <View style={{ height: 36 }}>
          <Image source={tepiMeteran} style={{ width, height: 18 }} contentFit="fill" />
          {RULER_LABELS.map((l) => (
            <Text key={l.text} style={[styles.rulerLabel, { left: l.left * sx, top: l.text === "0 cm" ? 20 : 21 }]}>
              {l.text}
            </Text>
          ))}
        </View>

        <View style={styles.content}>
          <Text style={styles.title}>
            Cek dulu di <Text style={{ color: palette.primary }}>ruangmu</Text>,{"\n"}baru pesan.
          </Text>
          <Text style={styles.desc}>
            Lihat ukuran furnitur langsung di ruanganmu, lalu pesan ke pengrajin lokal.
          </Text>

          <Pressable style={styles.button} onPress={start} accessibilityRole="button">
            <Text style={styles.buttonText}>Mulai</Text>
          </Pressable>

          <Text style={styles.link}>
            Sudah punya akun?{" "}
            <Text style={styles.linkStrong} onPress={signIn} accessibilityRole="link">Masuk</Text>
          </Text>

          <Text style={[styles.link, { marginTop: 42 }]}>
            Kamu pengrajin kayu?{" "}
            <Text
              style={styles.linkStrong}
              accessibilityRole="link"
              // Figma: Login · State · Pilih peran (Mitra Pengrajin) 642:721
              onPress={async () => { await markOnboardingSeen(); router.replace({ pathname: "/sign-in", params: { role: "mitra" } }); }}
            >
              Gabung jadi Mitra →
            </Text>
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bg },
  gradient: { position: "absolute", top: 0, left: 0, right: 0 },
  rulerLabel: {
    position: "absolute", width: 40, fontFamily: fonts.medium, fontSize: 10, lineHeight: 16,
    color: palette.primary, opacity: 0.85,
  },
  content: { paddingTop: 10, paddingHorizontal: 24, alignItems: "center" },
  title: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 34, color: brown, textAlign: "center" },
  desc: {
    marginTop: 8, maxWidth: 313, fontFamily: fonts.regular, fontSize: 14, lineHeight: 21,
    color: taupe, textAlign: "center",
  },
  button: {
    marginTop: 28, alignSelf: "stretch", height: 52, borderRadius: radius.sm, backgroundColor: palette.primary,
    alignItems: "center", justifyContent: "center",
    shadowColor: "#662E14", shadowOpacity: 0.22, shadowRadius: 8, shadowOffset: { width: 0, height: 6 }, elevation: 6,
  },
  buttonText: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24, color: palette.onPrimary },
  link: { marginTop: 14, fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, color: taupe, textAlign: "center" },
  linkStrong: { fontFamily: fonts.bold, color: palette.primary, textDecorationLine: "underline" },
});
