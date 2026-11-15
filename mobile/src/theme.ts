// Design tokens meinhaus — diambil dari Figma "mein haus · [04] Prototype" (Beranda).
import type { TextStyle } from "react-native";

export const palette = {
  primary: "#963417",        // terracotta: tombol utama, nav bar, teks kategori
  primaryLight: "#CF893A",   // ujung gradient kartu Desainin
  bg: "#FFFDFA",
  surface: "#F8EFE0",        // latar avatar, ikon kategori, kartu produk
  border: "#EAD2B0",
  ink: "#1F1F11",            // teks utama
  inkMuted: "#4C4A37",       // teks sekunder, border input
  placeholder: "#5F5B49",
  onPrimary: "#FFFFFF",
  onPrimaryMuted: "#FEF8F0", // label nav tidak aktif
  accentGreen: "#3B5F58",    // tombol favorit
  danger: "#B3261E",
};

export const fonts = {
  regular: "Mulish_400Regular",
  medium: "Mulish_500Medium",
  semibold: "Mulish_600SemiBold",
  bold: "Mulish_700Bold",
};

/** Text styles sesuai Figma: Type/Heading 1, Type/Heading 2, Type/Caption. */
export const type = {
  heading1: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 28, color: palette.ink },
  heading2: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24, color: palette.ink },
  caption: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
  body: { fontFamily: fonts.regular, fontSize: 14, color: palette.ink },
} satisfies Record<string, TextStyle>;

export const radius = { sm: 8, md: 12, lg: 16, full: 999 };
