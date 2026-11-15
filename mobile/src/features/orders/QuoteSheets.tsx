// Sheet B4: Konfirmasi Persetujuan (642:4555) & Alasan Penolakan (642:4631, state "Lainnya tanpa catatan" 642:4705).
// Dibangun dari metadata Figma (struktur & nama tombol); salin teks diusulkan — cek ulang ke Figma.
import { type ReactNode, useState } from "react";
import {
  KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatRupiahCompact } from "@/lib/format";
import { fonts, palette, radius } from "@/theme";
import { REJECTION_LABEL, type RejectionReason } from "@/types/domain";
import type { QuoteComparison } from "./quote";

const ERROR = "#9C1C3E";

function Sheet({ visible, title, subtitle, onClose, children }: {
  visible: boolean; title: string; subtitle: string; onClose: () => void; children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Tutup" />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.sheetWrap} pointerEvents="box-none">
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
          <View style={styles.handle} />
          <View style={styles.head}>
            <Text style={styles.title}>{title}</Text>
            <Pressable style={styles.close} onPress={onClose} accessibilityLabel="Tutup">
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ gap: 16 }} keyboardShouldPersistTaps="handled">
            <Text style={styles.subtitle}>{subtitle}</Text>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Bullets({ title, items }: { title: string; items: string[] }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {items.map((t) => (
        <View key={t} style={{ flexDirection: "row", gap: 12 }}>
          <View style={styles.dotWrap}><View style={styles.dot} /></View>
          <Text style={[styles.body, { flex: 1 }]}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

export function InfoNote({ children, compact }: { children: ReactNode; compact?: boolean }) {
  return (
    <View style={[styles.info, compact && { padding: 12 }]}>
      <View style={styles.infoIcon}><Text style={styles.infoIconText}>i</Text></View>
      <Text style={[styles.small, { flex: 1 }]}>{children}</Text>
    </View>
  );
}

function Btn({ title, onPress, variant = "primary", loading }: {
  title: string; onPress: () => void; variant?: "primary" | "outline" | "danger"; loading?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={loading} accessibilityRole="button"
               style={[styles.btn, variant === "primary" && styles.btnPrimary, variant === "outline" && styles.btnOutline,
                       variant === "danger" && styles.btnDanger, loading && { opacity: 0.8 }]}>
      <Text style={[styles.btnText, variant === "primary" && { color: palette.onPrimary },
                    variant === "danger" && { color: ERROR }]}>{loading ? "Memproses…" : title}</Text>
    </Pressable>
  );
}

export function ApproveSheet({ visible, onClose, onConfirm, loading, q }: {
  visible: boolean; onClose: () => void; onConfirm: () => void; loading?: boolean; q: QuoteComparison;
}) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Setujui usulan ini?"
           subtitle="Harga dan tenggat dari pengrajin akan dikunci untuk pesananmu.">
      <View style={styles.card}>
        <Row label="Total harga" value={formatRupiahCompact(q.priceAfter)} strong />
        <Row label={`Uang muka (DP ${q.dpPercent}%)`} value={formatRupiahCompact(q.dpAfter)} />
        <Row label="Pelunasan" value={formatRupiahCompact(q.restAfter)} />
      </View>
      <Bullets title="Setelah kamu setuju" items={[
        "Kamu diarahkan ke pembayaran DP. Pengerjaan dimulai setelah DP diterima.",
        "Pengrajin menerima notifikasi dan menyiapkan bahan untuk pesananmu.",
        "Pelunasan dibayar saat furnitur siap dikirim.",
      ]} />
      <InfoNote compact>Pembayaran diproses aman melalui meinhaus, bukan langsung ke rekening pengrajin.</InfoNote>
      <View style={{ gap: 8 }}>
        <Btn title="Ya, Setujui" onPress={onConfirm} loading={loading} />
        <Btn title="Kembali" variant="outline" onPress={onClose} />
      </View>
    </Sheet>
  );
}

export function RejectSheet({ visible, onClose, onSubmit, onCancelOrder, loading }: {
  visible: boolean; onClose: () => void; loading?: boolean;
  onSubmit: (reason: RejectionReason, note: string) => void; onCancelOrder: () => void;
}) {
  const [reason, setReason] = useState<RejectionReason>("harga");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();

  const submit = () => {
    // State Figma 642:4705: "Lainnya" wajib disertai catatan
    if (reason === "lainnya" && !note.trim()) return setError("Tulis alasanmu supaya pengrajin bisa menyesuaikan usulan.");
    setError(undefined);
    onSubmit(reason, note.trim());
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Tolak usulan?"
           subtitle="Beri tahu alasannya agar pengrajin bisa mengajukan usulan baru.">
      <View style={{ gap: 8 }}>
        <Text style={styles.sectionTitle}>Alasan menolak</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }} accessibilityRole="radiogroup">
          {(Object.keys(REJECTION_LABEL) as RejectionReason[]).map((r) => {
            const selected = r === reason;
            return (
              <Pressable key={r} onPress={() => { setReason(r); setError(undefined); }}
                         style={[styles.chip, selected && styles.chipSelected]}
                         accessibilityRole="radio" accessibilityState={{ selected }}>
                <Text style={[styles.chipText, selected && { color: palette.primary, fontFamily: fonts.semibold }]}>
                  {REJECTION_LABEL[r]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Text style={styles.body}>Catatan {reason === "lainnya" ? "" : "(opsional)"}</Text>
        <TextInput
          value={note}
          onChangeText={(t) => { setNote(t); if (t.trim()) setError(undefined); }}
          placeholder="Contoh: bisa pakai mahoni agar lebih hemat?"
          placeholderTextColor={palette.placeholder}
          multiline
          maxLength={500}
          style={[styles.textarea, error && { borderColor: "#AE2749", borderWidth: 2 }]}
          accessibilityLabel="Catatan penolakan"
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>

      <Bullets title="Setelah kamu menolak" items={[
        "Pesanan kembali ke pengrajin. Kamu akan dapat notifikasi saat usulan baru masuk.",
        "Belum ada biaya yang ditagihkan. Kamu tetap bisa membatalkan pesanan kapan saja sebelum membayar DP.",
      ]} />

      <View style={{ gap: 8 }}>
        <Btn title="Kirim Penolakan" onPress={submit} loading={loading} />
        <Btn title="Kembali" variant="outline" onPress={onClose} />
        <Btn title="Batalkan Pesanan" variant="danger" onPress={onCancelOrder} />
      </View>
    </Sheet>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      <Text style={[styles.body, strong && { fontFamily: fonts.bold, color: palette.ink }]}>{label}</Text>
      <Text style={[styles.body, { fontFamily: fonts.bold, color: strong ? palette.primary : palette.ink }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(31,31,17,0.45)" },
  sheetWrap: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    maxHeight: "88%", backgroundColor: palette.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingTop: 8, paddingHorizontal: 24, gap: 16,
  },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "#C5BA9E" },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, color: palette.ink },
  close: { width: 48, height: 48, alignItems: "center", justifyContent: "center", marginRight: -12 },
  closeText: { fontSize: 18, color: palette.ink },
  subtitle: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: palette.inkMuted },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 20, color: palette.ink },
  body: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: palette.inkMuted },
  small: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: palette.inkMuted },
  card: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, padding: 16, gap: 8 },
  dotWrap: { width: 6, height: 18, justifyContent: "center" },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: palette.primary },
  info: { flexDirection: "row", gap: 12, backgroundColor: palette.surface, borderRadius: radius.md, padding: 16 },
  infoIcon: {
    width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: palette.inkMuted,
    alignItems: "center", justifyContent: "center",
  },
  infoIconText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 13, color: palette.inkMuted },
  chip: {
    minHeight: 48, paddingHorizontal: 16, borderRadius: 24, borderWidth: 1, borderColor: "#7A7561",
    backgroundColor: "#FFFFFF", justifyContent: "center",
  },
  chipSelected: { borderWidth: 2, borderColor: palette.primary, backgroundColor: "#FEE8DE" },
  chipText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: palette.ink },
  textarea: {
    minHeight: 76, borderWidth: 1, borderColor: "#7A7561", borderRadius: radius.sm, backgroundColor: palette.bg,
    paddingHorizontal: 16, paddingVertical: 12, fontFamily: fonts.regular, fontSize: 15, lineHeight: 22,
    color: palette.ink, textAlignVertical: "top",
  },
  error: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: ERROR },
  btn: { height: 48, borderRadius: radius.sm, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  btnPrimary: { backgroundColor: palette.primary },
  btnOutline: { borderWidth: 1, borderColor: "#7A7561" },
  btnDanger: {},
  btnText: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24, color: palette.ink },
});
