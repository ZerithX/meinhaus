// Tab Profil (IA: "Profil — pengaturan akun"). Tidak ada frame Figma khusus → mengikuti design system.
import { Image } from "expo-image";
import { router } from "expo-router";
import { type ReactNode, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LoginPrompt } from "@/components/LoginPrompt";
import { TAB_BAR_HEIGHT } from "@/components/TabBar";
import { showToast } from "@/components/Toast";
import { Loading } from "@/components/ui";
import { signOut } from "@/features/auth/api";
import { useSession } from "@/features/auth/useSession";
import { useFavorites } from "@/features/favorites/useFavorites";
import { useMyOrders } from "@/features/orders/api";
import { presentOrder } from "@/features/orders/presentation";
import { formatAddress, useDefaultAddress } from "@/features/payment/api";
import { requestAccountDeletion, useMyProfile } from "@/features/profile/api";
import { fonts, palette, radius } from "@/theme";

const chevron = require("../../../assets/beranda/icons/chevron-kanan.svg");

export default function ProfileScreen() {
  const session = useSession();
  if (session === undefined) return null;
  if (!session) return <LoginPrompt title="Profil" message="Masuk untuk mengatur akun dan alamat pengiriman." />;
  return <ProfileContent />;
}

function ProfileContent() {
  const insets = useSafeAreaInsets();
  const profile = useMyProfile();
  const address = useDefaultAddress();
  const orders = useMyOrders();
  const favorites = useFavorites();
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (profile.isLoading) return <Loading />;
  const p = profile.data;
  const name = p?.full_name || "Pengguna meinhaus";
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const counts = { action: 0, active: 0, done: 0 };
  orders.data?.forEach((o) => { const g = presentOrder(o).group; if (g !== "closed") counts[g]++; });

  const confirm = (title: string, message: string, run: () => void, okLabel = "Ya") => {
    if (Platform.OS === "web") { if (globalThis.confirm?.(`${title}\n${message}`)) run(); return; }
    Alert.alert(title, message, [{ text: "Batal" }, { text: okLabel, style: "destructive", onPress: run }]);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: palette.bg }}
                contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, gap: 16, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 40 }}>
      <Text style={styles.title}>Profil</Text>

      {/* Identitas */}
      <View style={styles.identity}>
        <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.name} numberOfLines={1}>{name}</Text>
          <Text style={styles.muted} numberOfLines={1}>{p?.email}</Text>
          {p?.phone ? <Text style={styles.muted}>{p.phone}</Text> : null}
        </View>
        <Pressable style={styles.editBtn} onPress={() => router.push("/profile-edit")} accessibilityRole="button">
          <Text style={styles.editText}>Ubah</Text>
        </Pressable>
      </View>

      {/* Ringkasan pesanan */}
      <View style={styles.stats}>
        <Stat n={counts.action} label="Perlu tindakan" />
        <View style={styles.statDivider} />
        <Stat n={counts.active} label="Berjalan" />
        <View style={styles.statDivider} />
        <Stat n={counts.done} label="Selesai" />
      </View>

      <Section title="Akun">
        <MenuRow icon="📍" label="Alamat pengiriman"
                 hint={address.data ? formatAddress(address.data) : "Belum ada alamat"}
                 onPress={() => router.push({ pathname: "/address", params: address.data ? { id: address.data.id } : {} })} />
        <MenuRow icon="🔒" label="Ubah kata sandi" onPress={() => router.push("/change-password")} />
      </Section>

      <Section title="Aktivitas">
        <MenuRow icon="📦" label="Pesanan saya" onPress={() => router.push("/orders")} />
        <MenuRow icon="♡" label="Furnitur favorit"
                 hint={favorites.ids.length > 0 ? `${favorites.ids.length} tersimpan` : "Belum ada yang disimpan"}
                 onPress={() => router.push("/favorites")} />
      </Section>

      <Section title="Info & bantuan">
        <MenuRow icon="💬" label="Bantuan" onPress={() => router.push("/help")} />
        <MenuRow icon="📄" label="Syarat & Ketentuan" onPress={() => router.push({ pathname: "/legal", params: { doc: "terms" } })} />
        <MenuRow icon="🛡️" label="Kebijakan Privasi" onPress={() => router.push({ pathname: "/legal", params: { doc: "privacy" } })} />
      </Section>

      <Pressable style={styles.logout} accessibilityRole="button"
                 onPress={() => confirm("Keluar dari akun?", "Kamu tetap bisa melihat katalog sebagai tamu.", () => signOut(), "Keluar")}>
        <Text style={styles.logoutText}>Keluar</Text>
      </Pressable>
      <Pressable onPress={() => setDeleteOpen((v) => !v)} style={{ alignSelf: "center", minHeight: 44, justifyContent: "center" }}
                 accessibilityRole="button">
        <Text style={styles.deleteLink}>Hapus akun</Text>
      </Pressable>
      {deleteOpen && <DeleteAccountCard onDone={() => setDeleteOpen(false)} confirm={confirm} />}

      <Text style={[styles.muted, { textAlign: "center" }]}>meinhaus · versi prototipe 0.1</Text>
    </ScrollView>
  );
}

function DeleteAccountCard({ onDone, confirm }: {
  onDone: () => void; confirm: (t: string, m: string, run: () => void, ok?: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = () => confirm(
    "Hapus akun?",
    "Permintaan diproses maksimal 30 hari. Data pribadi dihapus; riwayat transaksi disimpan anonim sesuai ketentuan.",
    async () => {
      setBusy(true); setError(undefined);
      try {
        await requestAccountDeletion(reason.trim() || undefined);
        onDone();
        await signOut();
        showToast("Permintaan hapus akun terkirim.");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Gagal. Coba lagi.");
      } finally {
        setBusy(false);
      }
    },
    "Hapus",
  );

  return (
    <View style={styles.deleteCard}>
      <Text style={styles.deleteTitle}>Hapus akun meinhaus</Text>
      <Text style={styles.muted}>
        Alamat tersimpan langsung dihapus. Akun dan data pribadi lain dihapus maksimal 30 hari. Pesanan yang masih berjalan harus selesai atau dibatalkan dulu.
      </Text>
      <TextInput value={reason} onChangeText={setReason} placeholder="Alasan (opsional)" placeholderTextColor={palette.placeholder}
                 style={styles.reason} maxLength={500} multiline accessibilityLabel="Alasan hapus akun" />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable style={[styles.deleteBtn, busy && { opacity: 0.6 }]} onPress={submit} disabled={busy} accessibilityRole="button">
        <Text style={styles.deleteBtnText}>{busy ? "Memproses…" : "Kirim permintaan hapus akun"}</Text>
      </Pressable>
    </View>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <Pressable style={{ flex: 1, alignItems: "center", gap: 2 }} onPress={() => router.push("/orders")}>
      <Text style={styles.statN}>{n}</Text>
      <Text style={styles.muted}>{label}</Text>
    </Pressable>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.section}>{children}</View>
    </View>
  );
}

function MenuRow({ icon, label, hint, onPress }: { icon: string; label: string; hint?: string; onPress: () => void }) {
  return (
    <Pressable style={styles.row} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <Text style={styles.rowIcon}>{icon}</Text>
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {hint ? <Text style={styles.muted} numberOfLines={1}>{hint}</Text> : null}
      </View>
      <Image source={chevron} style={{ width: 20, height: 20 }} tintColor={palette.inkMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 35, color: palette.ink },
  identity: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: radius.lg,
    backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: palette.border,
  },
  avatar: {
    width: 56, height: 56, borderRadius: 28, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border,
    alignItems: "center", justifyContent: "center",
  },
  avatarText: { fontFamily: fonts.bold, fontSize: 20, color: palette.primary },
  name: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 24, color: palette.ink },
  muted: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: palette.inkMuted },
  editBtn: { height: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: palette.primary, justifyContent: "center" },
  editText: { fontFamily: fonts.semibold, fontSize: 13, color: palette.primary },
  stats: {
    flexDirection: "row", alignItems: "center", paddingVertical: 14, borderRadius: radius.md,
    backgroundColor: palette.surface,
  },
  statN: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, color: palette.primary },
  statDivider: { width: 1, height: 32, backgroundColor: palette.border },
  sectionTitle: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, color: palette.inkMuted, marginLeft: 4 },
  section: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, overflow: "hidden" },
  row: {
    flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingHorizontal: 16, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: "#F3E9DA",
  },
  rowIcon: { fontSize: 18, width: 24, textAlign: "center" },
  rowLabel: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: palette.ink },
  logout: {
    height: 48, borderRadius: radius.sm, borderWidth: 1, borderColor: "#7A7561", alignItems: "center", justifyContent: "center",
  },
  logoutText: { fontFamily: fonts.semibold, fontSize: 16, color: palette.ink },
  deleteLink: { fontFamily: fonts.semibold, fontSize: 13, color: "#9C1C3E", textDecorationLine: "underline" },
  deleteCard: { gap: 10, padding: 16, borderRadius: radius.md, backgroundColor: "#FBE9EC", borderWidth: 1, borderColor: "#E8B9C3" },
  deleteTitle: { fontFamily: fonts.bold, fontSize: 15, color: "#9C1C3E" },
  reason: {
    minHeight: 60, borderWidth: 1, borderColor: "#E8B9C3", borderRadius: radius.sm, backgroundColor: "#FFFFFF",
    paddingHorizontal: 12, paddingVertical: 10, fontFamily: fonts.regular, fontSize: 14, color: palette.ink, textAlignVertical: "top",
  },
  error: { fontFamily: fonts.medium, fontSize: 12, color: "#9C1C3E" },
  deleteBtn: { height: 44, borderRadius: radius.sm, backgroundColor: "#9C1C3E", alignItems: "center", justifyContent: "center" },
  deleteBtnText: { fontFamily: fonts.semibold, fontSize: 14, color: "#FFFFFF" },
});
