// Mode Mitra · Chat (Figma C1): daftar percakapan per pesanan.
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MITRA_TAB_BAR_HEIGHT } from "@/components/MitraTabBar";
import { useMitraChatThreads } from "@/features/mitra/chat";
import { orderNumber } from "@/features/orders/draft";
import { formatDateTime } from "@/lib/format";
import { fonts, palette, radius } from "@/theme";

export default function MitraChat() {
  const insets = useSafeAreaInsets();
  const { data, isLoading, error } = useMitraChatThreads();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={{
        paddingTop: insets.top + 8, paddingHorizontal: 16,
        paddingBottom: MITRA_TAB_BAR_HEIGHT + insets.bottom + 40, gap: 12,
      }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Chat</Text>

      {isLoading && <Text style={styles.muted}>Memuat…</Text>}
      {error && <Text style={styles.err}>Gagal memuat percakapan.</Text>}
      {!isLoading && data?.length === 0 && (
        <Text style={styles.muted}>Belum ada percakapan. Pesan dari pembeli akan muncul di sini.</Text>
      )}

      <View style={{ gap: 10 }}>
        {data?.map((t) => (
          <Pressable key={t.orderId} onPress={() => router.push(`/mitra/chat/${t.orderId}`)}
                     style={styles.card} accessibilityRole="button">
            <View style={{ flex: 1, gap: 3 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <Text style={styles.name} numberOfLines={1}>{t.productName}</Text>
                <Text style={styles.time}>{formatDateTime(t.lastAt)}</Text>
              </View>
              <Text style={styles.orderRef}>{orderNumber(t.orderId)}</Text>
              <Text style={styles.preview} numberOfLines={1}>{t.lastBody}</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 32, color: palette.ink },
  card: { backgroundColor: "#F8EFE0", borderRadius: radius.md, padding: 14 },
  name: { flex: 1, fontFamily: fonts.bold, fontSize: 15, color: palette.ink },
  time: { fontFamily: fonts.regular, fontSize: 10, color: palette.inkMuted },
  orderRef: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.3, color: palette.primary },
  preview: { fontFamily: fonts.regular, fontSize: 13, color: palette.inkMuted },
  muted: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: palette.inkMuted },
  err: { fontFamily: fonts.medium, fontSize: 13, color: palette.danger },
});
