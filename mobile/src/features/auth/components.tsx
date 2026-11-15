// Komponen form autentikasi sesuai design system Figma (Input 118:113, Button 118:75, Pilihan peran 444:68).
import { Image } from "expo-image";
import { router } from "expo-router";
import { type ReactNode, useState } from "react";
import {
  ActivityIndicator, Pressable, StyleSheet, Text, TextInput, type TextInputProps, View,
} from "react-native";
import { fonts, palette, radius } from "@/theme";

export const authColors = {
  borderStrong: "#7A7561",
  borderError: "#AE2749",
  textError: "#9C1C3E",
  brandSubtle: "#FEE8DE",
};

const eye = require("../../../assets/auth/mata.svg");

/** Input 48 px + label 14. Error: border 2 px + pesan teks. `hint` = teks bantuan di bawah field. */
export function AuthInput({ label, error, hint, secure, ...props }: TextInputProps & {
  label: string; error?: ReactNode; hint?: string; secure?: boolean;
}) {
  const [hidden, setHidden] = useState(true);
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.field, error ? styles.fieldError : null]}>
        <TextInput
          placeholderTextColor={palette.placeholder}
          style={styles.input}
          secureTextEntry={secure && hidden}
          accessibilityLabel={label}
          {...props}
        />
        {secure && (
          <Pressable style={styles.iconBtn} onPress={() => setHidden((h) => !h)}
                     accessibilityLabel={hidden ? "Tampilkan kata sandi" : "Sembunyikan kata sandi"}>
            <Image source={eye} style={{ width: 24, height: 24, opacity: hidden ? 1 : 0.5 }} />
          </Pressable>
        )}
      </View>
      {error ? <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>
             : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export function PrimaryButton({ title, onPress, loading, loadingTitle = "Memproses…" }: {
  title: string; onPress: () => void; loading?: boolean; loadingTitle?: string;
}) {
  return (
    <Pressable style={[styles.primary, loading && { opacity: 0.9 }]} onPress={onPress} disabled={loading}
               accessibilityRole="button" accessibilityState={{ busy: !!loading }}>
      {loading && <ActivityIndicator color={palette.onPrimary} size="small" />}
      <Text style={styles.primaryText}>{loading ? loadingTitle : title}</Text>
    </Pressable>
  );
}

export function OutlineButton({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable style={styles.outline} onPress={onPress} accessibilityRole="button">
      <Text style={styles.outlineText}>{title}</Text>
    </Pressable>
  );
}

/** Tombol teks (tinggi 44). */
export function TextButton({ title, onPress, align = "center" }: {
  title: string; onPress: () => void; align?: "center" | "flex-end";
}) {
  return (
    <Pressable style={[styles.textBtn, { alignSelf: align === "center" ? "stretch" : "flex-end" }]} onPress={onPress}
               accessibilityRole="button">
      <Text style={styles.textBtnText}>{title}</Text>
    </Pressable>
  );
}

export function OrDivider() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <View style={styles.line} />
      <Text style={styles.or}>atau</Text>
      <View style={styles.line} />
    </View>
  );
}

/** Footer "Belum punya akun? Daftar" */
export function SwitchFooter({ question, action, onPress }: { question: string; action: string; onPress: () => void }) {
  return (
    <View style={styles.footer}>
      <Text style={styles.footerText}>{question}</Text>
      <Pressable onPress={onPress} style={{ height: 44, justifyContent: "center" }} accessibilityRole="link">
        <Text style={[styles.footerText, styles.footerLink]}>{action}</Text>
      </Pressable>
    </View>
  );
}

/** Tombol kembali bulat 44 px dengan "‹" (Figma: Tombol · Kembali). */
export function BackButton({ onPress }: { onPress?: () => void }) {
  return (
    <Pressable
      style={styles.back}
      onPress={onPress ?? (() => (router.canGoBack() ? router.back() : router.replace("/sign-in")))}
      accessibilityLabel="Kembali"
    >
      <Text style={styles.backText}>‹</Text>
    </Pressable>
  );
}

export function RoleOption({ label, icon, selected, onPress }: {
  label: string; icon: number; selected: boolean; onPress: () => void;
}) {
  const color = selected ? palette.primary : palette.ink;
  return (
    <Pressable style={[styles.role, selected && styles.roleSelected]} onPress={onPress}
               accessibilityRole="radio" accessibilityState={{ selected }}>
      <Image source={icon} style={{ width: 22, height: 22 }} contentFit="contain" tintColor={color} />
      <Text style={[styles.roleText, { color }]}>{label}</Text>
      {selected && (
        <Image source={require("../../../assets/auth/centang-lingkaran.svg")}
               style={{ position: "absolute", top: 6, right: 6, width: 17, height: 17 }} />
      )}
    </Pressable>
  );
}

export const authStyles = StyleSheet.create({
  title: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 28, color: palette.ink },
  subtitle: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: palette.inkMuted },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: palette.ink },
  link: { fontFamily: fonts.bold, color: palette.primary, textDecorationLine: "underline" },
});

const styles = StyleSheet.create({
  label: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: palette.ink },
  field: {
    height: 48, borderRadius: radius.sm, borderWidth: 1, borderColor: authColors.borderStrong,
    backgroundColor: palette.bg, flexDirection: "row", alignItems: "center", paddingLeft: 16, paddingRight: 4, gap: 12,
  },
  fieldError: { borderWidth: 2, borderColor: authColors.borderError, paddingLeft: 15, paddingRight: 3 },
  // minWidth 0: cegah input melebar melebihi kolom (terutama di web)
  input: { flex: 1, minWidth: 0, fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: palette.ink, paddingVertical: 0 },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  error: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: authColors.textError },
  hint: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: palette.inkMuted },
  primary: {
    height: 48, borderRadius: radius.sm, backgroundColor: palette.primary,
    flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", paddingHorizontal: 16,
  },
  primaryText: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24, color: palette.onPrimary },
  outline: {
    height: 48, borderRadius: radius.sm, borderWidth: 1, borderColor: authColors.borderStrong,
    alignItems: "center", justifyContent: "center", paddingHorizontal: 16,
  },
  outlineText: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24, color: palette.ink },
  textBtn: { height: 44, alignItems: "center", justifyContent: "center", paddingLeft: 8 },
  textBtnText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: palette.ink },
  line: { flex: 1, height: 1, backgroundColor: palette.border },
  or: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: palette.inkMuted },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4 },
  footerText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: palette.inkMuted },
  footerLink: { color: palette.ink, textDecorationLine: "underline" },
  back: {
    width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: authColors.borderStrong,
    backgroundColor: palette.bg, alignItems: "center", justifyContent: "center",
  },
  backText: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 28, color: palette.ink },
  role: {
    flex: 1, height: 76, borderRadius: radius.md, borderWidth: 1, borderColor: authColors.borderStrong,
    backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", gap: 4, padding: 12,
  },
  roleSelected: { borderWidth: 2, borderColor: palette.primary, backgroundColor: authColors.brandSubtle },
  roleText: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24 },
});
