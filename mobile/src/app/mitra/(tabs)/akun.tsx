// Mode Mitra · Akun: profil bengkel + keluar (kerangka sesuai tab C1).
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { MITRA_TAB_BAR_HEIGHT } from "@/components/MitraTabBar";
import { signOut } from "@/features/auth/api";
import { useArtisanProfile } from "@/features/mitra/useArtisanProfile";
import { fonts, palette } from "@/theme";

export default function MitraAkun() {
  const insets = useSafeAreaInsets();
  const { data } = useArtisanProfile();

  async function onLogout() {
    await signOut();
    router.replace("/welcome");
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: MITRA_TAB_BAR_HEIGHT + insets.bottom + 40, gap: 12 }}
    >
      <Text style={styles.title}>Akun</Text>
      <View style={styles.card}>
        <Text style={styles.name}>{data?.workshopName ?? "Bengkel"}</Text>
        <Text style={styles.muted}>{data?.fullName ?? "-"}</Text>
        {data?.city ? <Text style={styles.muted}>{data.city}</Text> : null}
        <Text style={styles.verify}>
          {data?.isVerified ? "Terverifikasi" : "Belum terverifikasi"}
        </Text>
      </View>

      <Pressable style={styles.outline} onPress={() => Alert.alert("Keluar", "Yakin ingin keluar dari Mode Mitra?", [
        { text: "Batal" }, { text: "Keluar", onPress: onLogout },
      ])} accessibilityRole="button">
        <Text style={styles.outlineText}>Keluar</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: 24, color: palette.ink },
  card: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: palette.border, borderRadius: 12, padding: 16, gap: 4 },
  name: { fontFamily: fonts.bold, fontSize: 16, color: palette.ink },
  muted: { fontFamily: fonts.regular, fontSize: 13, color: palette.inkMuted },
  verify: { fontFamily: fonts.semibold, fontSize: 12, color: palette.primary, marginTop: 6 },
  outline: { height: 48, borderRadius: 8, borderWidth: 1, borderColor: "#7A7561", alignItems: "center", justifyContent: "center" },
  outlineText: { fontFamily: fonts.semibold, fontSize: 16, color: palette.ink },
});
