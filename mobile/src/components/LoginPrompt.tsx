// Ditampilkan ke tamu pada layar yang butuh akun (Pesanan, Profil).
import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fonts, palette, radius } from "@/theme";

const logo = require("../../assets/brand/mark-meinhaus.png");

export function LoginPrompt({ title, message }: { title: string; message: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top + 8 }]}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.card}>
        <Image source={logo} style={{ width: 56, height: 56 }} contentFit="contain" accessibilityLabel="meinhaus" />
        <Text style={styles.message}>{message}</Text>
        <Pressable style={styles.primary} onPress={() => router.push("/sign-in")} accessibilityRole="button">
          <Text style={styles.primaryText}>Masuk</Text>
        </Pressable>
        <Pressable style={styles.secondary} onPress={() => router.push("/sign-up")} accessibilityRole="button">
          <Text style={styles.secondaryText}>Buat akun</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bg, paddingHorizontal: 16, gap: 16 },
  title: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 35, color: palette.ink },
  card: {
    alignItems: "center", gap: 12, padding: 24, borderRadius: radius.lg, backgroundColor: "#FFFFFF",
    borderWidth: 1, borderColor: palette.border,
  },
  message: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: palette.inkMuted, textAlign: "center" },
  primary: { alignSelf: "stretch", height: 48, borderRadius: radius.sm, backgroundColor: palette.primary, alignItems: "center", justifyContent: "center", marginTop: 4 },
  primaryText: { fontFamily: fonts.semibold, fontSize: 16, color: palette.onPrimary },
  secondary: { alignSelf: "stretch", height: 48, borderRadius: radius.sm, borderWidth: 1, borderColor: "#7A7561", alignItems: "center", justifyContent: "center" },
  secondaryText: { fontFamily: fonts.semibold, fontSize: 16, color: palette.ink },
});
