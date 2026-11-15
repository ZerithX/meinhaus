// Komponen layout berulang pada layar alur pesanan (B3–B5): app bar, kartu, baris, aksi bawah, tombol.
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, type StyleProp, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fonts, palette, radius } from "@/theme";

export function AppBar({ title, onBack, icon = "back", center }: {
  title?: string; onBack?: () => void; icon?: "back" | "close"; center?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.appBar, { paddingTop: insets.top }]}>
      <Pressable style={styles.iconBtn} onPress={onBack ?? (() => router.back())}
                 accessibilityLabel={icon === "close" ? "Tutup" : "Kembali"}>
        <Text style={icon === "close" ? styles.closeText : styles.backText}>{icon === "close" ? "✕" : "‹"}</Text>
      </Pressable>
      <Text style={[styles.title, center && { textAlign: "center" }]} numberOfLines={1}>{title ?? ""}</Text>
      <View style={{ width: 44 }} />
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Row({ label, value, strong, accent, icon }: {
  label: string; value: string; strong?: boolean; accent?: boolean; icon?: ReactNode;
}) {
  return (
    <View style={styles.row}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1 }}>
        {icon}
        <Text style={[styles.rowLabel, strong && styles.rowStrong]}>{label}</Text>
      </View>
      <Text style={[styles.rowValue, strong && { fontSize: 15 }, accent && { color: palette.primary }]}>{value}</Text>
    </View>
  );
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: palette.border, marginVertical: 2 }} />;
}

export function BottomActions({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>{children}</View>;
}

export function Btn({ title, onPress, variant = "primary", disabled, loading }: {
  title: string; onPress: () => void; variant?: "primary" | "outline" | "text"; disabled?: boolean; loading?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={disabled || loading} accessibilityRole="button"
               accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
               style={[styles.btn, variant === "primary" && styles.btnPrimary, variant === "outline" && styles.btnOutline,
                       variant === "text" && { height: 44 }, (disabled || loading) && { opacity: 0.55 }]}>
      <Text style={[styles.btnText, variant === "primary" && { color: palette.onPrimary }]}>
        {loading ? "Memproses…" : title}
      </Text>
    </Pressable>
  );
}

export const kitStyles = StyleSheet.create({
  cardTitle: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 20, color: palette.ink },
  body: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: palette.ink },
  muted: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: palette.inkMuted },
  link: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 19, color: palette.primary },
});

const styles = StyleSheet.create({
  appBar: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, backgroundColor: palette.bg },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginVertical: 6 },
  backText: { fontFamily: fonts.semibold, fontSize: 28, lineHeight: 32, color: palette.ink },
  closeText: { fontSize: 20, color: palette.ink },
  title: { flex: 1, marginLeft: 8, fontFamily: fonts.bold, fontSize: 17, lineHeight: 25, color: palette.ink },
  card: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, padding: 16, gap: 8 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12, minHeight: 19 },
  rowLabel: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: palette.inkMuted },
  rowStrong: { fontFamily: fonts.bold, color: palette.ink },
  rowValue: { flexShrink: 1, textAlign: "right", fontFamily: fonts.bold, fontSize: 13, lineHeight: 19, color: palette.ink },
  actions: {
    position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: palette.bg,
    borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 13, paddingHorizontal: 16, gap: 8,
  },
  btn: { height: 48, borderRadius: radius.sm, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  btnPrimary: { backgroundColor: palette.primary },
  btnOutline: { borderWidth: 1, borderColor: "#7A7561" },
  btnText: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24, color: palette.ink },
});
