import type { ReactNode } from "react";
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput,
  type TextInputProps, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { fonts, palette } from "@/theme";

export const colors = {
  bg: palette.bg,
  surface: palette.surface,
  fg: palette.ink,
  muted: palette.inkMuted,
  accent: palette.primary,
  danger: palette.danger,
};

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  return (
    <SafeAreaView style={styles.screen} edges={["left", "right", "bottom"]}>
      {scroll ? <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>
              : <View style={[styles.content, { flex: 1 }]}>{children}</View>}
    </SafeAreaView>
  );
}

export function Button({ title, onPress, loading, variant = "primary", disabled }: {
  title: string; onPress: () => void; loading?: boolean; variant?: "primary" | "secondary"; disabled?: boolean;
}) {
  const primary = variant === "primary";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={[styles.btn, primary ? styles.btnPrimary : styles.btnSecondary, (disabled || loading) && { opacity: 0.5 }]}
    >
      {loading ? <ActivityIndicator color={primary ? "#fff" : colors.fg} />
               : <Text style={[styles.btnText, { color: primary ? "#fff" : colors.fg }]}>{title}</Text>}
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label: string; error?: string }) {
  const { label, error, style, ...rest } = props;
  return (
    <View style={{ gap: 4 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor={colors.muted} style={[styles.input, style]} {...rest} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export const H1 = ({ children }: { children: ReactNode }) => <Text style={styles.h1}>{children}</Text>;
export const H2 = ({ children }: { children: ReactNode }) => <Text style={styles.h2}>{children}</Text>;
export const Muted = ({ children }: { children: ReactNode }) => <Text style={styles.muted}>{children}</Text>;
export const ErrorText = ({ children }: { children: ReactNode }) => <Text style={styles.error}>{children}</Text>;
export const Loading = () => <ActivityIndicator style={{ marginTop: 32 }} color={colors.accent} />;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 12 },
  btn: { minHeight: 44, paddingVertical: 12, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  btnPrimary: { backgroundColor: colors.accent },
  btnSecondary: { backgroundColor: colors.surface },
  btnText: { fontSize: 16, fontFamily: fonts.semibold },
  label: { color: colors.fg, fontFamily: fonts.medium },
  input: { borderWidth: 1, borderColor: colors.surface, backgroundColor: "#fff", borderRadius: 10, padding: 12, color: colors.fg, fontFamily: fonts.regular },
  error: { color: colors.danger, fontFamily: fonts.regular },
  h1: { fontSize: 22, lineHeight: 28, fontFamily: fonts.semibold, color: colors.fg },
  h2: { fontSize: 18, lineHeight: 24, fontFamily: fonts.semibold, color: colors.fg },
  muted: { color: colors.muted, fontFamily: fonts.regular },
});
