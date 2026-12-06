// Pembeli · Pelacakan Progres Pesanan (Figma B5 · 642:4895 / 642:4926). Dibangun dari metadata Figma.
// Sebelum DP dibayar, kartu tahapan menampilkan tahapan pesanan (spesifikasi → harga → DP).
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppBar, BottomActions, Btn, Card, Row, kitStyles } from "@/components/kit";
import { ErrorText, Loading, Screen } from "@/components/ui";
import { ProductMiniThumb } from "@/features/catalog/ProductCard";
import { useOrder, useOrderEvents, useOrderPhotoUrls, useSetOrderStatus } from "@/features/orders/api";
import { orderNumber } from "@/features/orders/draft";
import { compareQuote, formatDate } from "@/features/orders/quote";
import { InfoNote } from "@/features/orders/QuoteSheets";
import { useOrderCosts } from "@/features/payment/api";
import { formatRupiahCompact } from "@/lib/format";
import { fonts, palette, radius } from "@/theme";
import { ORDER_STATUS_LABEL, type Order, type OrderEvent, type OrderStatus } from "@/types/domain";

type StepState = "done" | "current" | "todo";
interface Step { title: string; subtitle?: string; state: StepState; photos?: OrderEvent[] }

const PRODUCTION: { title: string; status: OrderStatus }[] = [
  { title: "Persiapan Bahan", status: "accepted" },
  { title: "Potong & Rakit", status: "in_production" },
  { title: "Finishing", status: "finishing" },
  { title: "Siap Dikirim", status: "shipped" },
];

function isProduction(o: Order) {
  return !!o.dp_paid_at && ["accepted", "in_production", "finishing", "shipped", "completed"].includes(o.status);
}

function statusLabel(o: Order): string {
  if (o.status === "accepted") return o.dp_paid_at ? "Persiapan bahan" : "Menunggu DP";
  return ({
    submitted: "Menunggu harga", quoted: "Menunggu persetujuanmu", accepted: "", in_production: "Sedang dikerjakan",
    finishing: "Finishing", shipped: "Dikirim", completed: "Selesai", rejected: "Ditolak pengrajin", cancelled: "Dibatalkan",
  } as Record<OrderStatus, string>)[o.status];
}

function buildSteps(o: Order, events: OrderEvent[]): Step[] {
  const firstAt = (s: OrderStatus) => events.find((e) => e.status === s)?.created_at;
  if (isProduction(o)) {
    const idx = o.status === "completed" ? PRODUCTION.length : PRODUCTION.findIndex((p) => p.status === o.status);
    return PRODUCTION.map((p, i) => {
      const at = i === 0 ? o.dp_paid_at : firstAt(p.status);
      const photos = events.filter((e) => e.photo_path && e.status === p.status);
      return {
        title: p.title,
        state: i < idx ? "done" : i === idx ? "current" : "todo",
        subtitle: at ? formatDate(at) : i === idx ? "Sedang berjalan" : "Menunggu",
        photos,
      };
    });
  }
  const pre = ["Spesifikasi terkirim", "Harga & tenggat dari pengrajin", "Setujui harga", "Bayar DP"];
  const idx = o.status === "submitted" ? 1 : o.status === "quoted" ? 2 : o.status === "accepted" ? 3 : 1;
  return pre.map((title, i) => ({ title, state: i < idx ? "done" : i === idx ? "current" : "todo" }));
}

export default function OrderTrackingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: o, isLoading } = useOrder(id);
  const events = useOrderEvents(id);
  const costs = useOrderCosts(id);
  const setStatus = useSetOrderStatus(id);
  const [preview, setPreview] = useState<{ url: string; title: string; note?: string | null; date: string } | null>(null);

  const photoEvents = useMemo(() => (events.data ?? []).filter((e) => !!e.photo_path), [events.data]);
  const photoPaths = useMemo(() => photoEvents.map((e) => e.photo_path!), [photoEvents]);
  const photoUrls = useOrderPhotoUrls(photoPaths);

  if (isLoading) return <Loading />;
  if (!o) return <Screen><ErrorText>Pesanan tidak ditemukan.</ErrorText></Screen>;

  const q = compareQuote(o);
  const steps = buildSteps(o, events.data ?? []);
  const current = steps.findIndex((s) => s.state === "current");
  const last = events.data?.[events.data.length - 1];
  const production = isProduction(o);
  const closed = o.status === "cancelled" || o.status === "rejected";

  const confirmAction = (title: string, message: string, run: () => void) => {
    if (Platform.OS === "web") { if (globalThis.confirm?.(`${title}\n${message}`)) run(); return; }
    Alert.alert(title, message, [{ text: "Tidak" }, { text: "Ya", onPress: run }]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <AppBar title="Lacak pesanan" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 8, paddingBottom: 190, gap: 16 }}>
        {/* Identitas pesanan */}
        <Card>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            {o.products?.id && <ProductMiniThumb product={{ id: o.products.id, category: o.products.category, thumbnail_path: o.products.thumbnail_path }} />}
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.name}>{o.products?.name}</Text>
              <Text style={kitStyles.muted}>{orderNumber(o.id)} · {o.width_cm}×{o.depth_cm}×{o.height_cm} cm · {o.materials?.name}</Text>
            </View>
          </View>
          <Row label="Pengrajin" value={o.artisans?.workshop_name ?? "-"} />
          <Row label="Harga pesanan" value={formatRupiahCompact(o.final_price ?? o.estimated_price)} accent />
          <Row label="Estimasi selesai" value={`${formatDate(q.dueAfter ?? q.dueBefore)}${q.dueAfter ? "" : " (perkiraan)"}`} />
        </Card>

        {/* Status pesanan */}
        <Card>
          <View style={[styles.chip, closed && { backgroundColor: "#FBE9EC" }]}>
            <Text style={[styles.chipText, closed && { color: "#9C1C3E" }]}>{statusLabel(o)}</Text>
          </View>
          {!closed && current >= 0 && (
            <Text style={styles.stage}>Tahap {current + 1} dari {steps.length} · {steps[current]!.title}</Text>
          )}
          {last && (
            <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-start" }}>
              <Text style={{ fontSize: 13 }}>🕒</Text>
              <Text style={[kitStyles.muted, { flex: 1 }]}>
                Pembaruan terakhir {formatDate(last.created_at)}{last.note ? ` · ${last.note}` : ""}
              </Text>
            </View>
          )}
        </Card>

        {/* Tahapan */}
        {!closed && (
          <Card>
            <Text style={styles.cardTitle}>{production ? "Tahapan pengerjaan" : "Tahapan pesanan"}</Text>
            {steps.map((s, i) => (
              <View key={s.title} style={styles.step} accessibilityState={{ selected: s.state === "current" }}>
                <View style={{ alignItems: "center", width: 24 }}>
                  <View style={[styles.dot, s.state === "done" && styles.dotDone, s.state === "current" && styles.dotCurrent]}>
                    <Text style={[styles.dotText, s.state !== "todo" && { color: "#FFFFFF" }]}>{s.state === "done" ? "✓" : i + 1}</Text>
                  </View>
                  {i < steps.length - 1 && <View style={[styles.line, s.state === "done" && { backgroundColor: "#1D672F" }]} />}
                </View>
                <View style={{ flex: 1, gap: 4, paddingBottom: 14 }}>
                  <Text style={[styles.stepTitle, s.state === "todo" && { color: palette.inkMuted, fontFamily: fonts.regular }]}>{s.title}</Text>
                  {s.subtitle ? <Text style={kitStyles.muted}>{s.subtitle}</Text> : null}
                  {!!s.photos?.length && (
                    <View style={styles.photoRow}>
                      {s.photos.map((ev) => {
                        const url = ev.photo_path ? photoUrls.data?.[ev.photo_path] : undefined;
                        if (!url) return null;
                        return (
                          <Pressable
                            key={ev.id}
                            style={styles.photoThumbWrap}
                            accessibilityLabel={`Foto progres ${s.title}`}
                            onPress={() => setPreview({ url, title: s.title, note: ev.note, date: formatDate(ev.created_at) })}
                          >
                            <Image source={{ uri: url }} style={styles.photoThumb} contentFit="cover" />
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                </View>
              </View>
            ))}
          </Card>
        )}

        {/* Galeri foto progres dari pengrajin */}
        {photoEvents.length > 0 && (
          <Card>
            <Text style={styles.cardTitle}>Foto progres & QC ({photoEvents.length})</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {photoEvents.map((ev) => {
                const url = ev.photo_path ? photoUrls.data?.[ev.photo_path] : undefined;
                if (!url) return null;
                return (
                  <Pressable
                    key={ev.id}
                    style={styles.galleryItem}
                    onPress={() => setPreview({ url, title: ORDER_STATUS_LABEL[ev.status], note: ev.note, date: formatDate(ev.created_at) })}
                  >
                    <Image source={{ uri: url }} style={styles.galleryPhoto} contentFit="cover" />
                    <Text style={styles.galleryLabel} numberOfLines={1}>{ORDER_STATUS_LABEL[ev.status]}</Text>
                    <Text style={kitStyles.muted} numberOfLines={1}>{formatDate(ev.created_at)}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </Card>
        )}

        {production && costs.data && o.status !== "completed" && (
          <InfoNote>Pelunasan {formatRupiahCompact(costs.data.remaining)} (termasuk ongkir) dibayar saat produksi selesai, sebelum furnitur dikirim.</InfoNote>
        )}
        {o.status === "submitted" && o.rejection_reason && (
          <InfoNote>Usulan sebelumnya kamu tolak. Pengrajin sedang menyiapkan usulan baru.</InfoNote>
        )}
      </ScrollView>

      <BottomActions>
        {o.status === "quoted" && <Btn title="Tinjau usulan" onPress={() => router.push(`/quote/${o.id}`)} />}
        {o.status === "accepted" && !o.dp_paid_at && <Btn title="Bayar DP" onPress={() => router.push(`/payment/${o.id}`)} />}
        {o.status === "shipped" && (
          <Btn title="Barang sudah diterima" loading={setStatus.isPending}
               onPress={() => confirmAction("Barang sudah diterima?", "Pesanan akan ditandai selesai.", () => setStatus.mutate({ status: "completed" }))} />
        )}
        <Btn title="Chat pengrajin" variant="outline" onPress={() => router.push(`/order/chat/${o.id}`)} />
        {(o.status === "submitted" || o.status === "quoted") && (
          <Btn title="Batalkan pesanan" variant="text"
               onPress={() => confirmAction("Batalkan pesanan?", "Belum ada biaya yang ditagihkan.", () => setStatus.mutate({ status: "cancelled", note: "Dibatalkan pembeli" }))} />
        )}
      </BottomActions>

      <Modal visible={!!preview} transparent animationType="fade" onRequestClose={() => setPreview(null)}>
        <Pressable style={styles.modalBg} onPress={() => setPreview(null)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            {preview && (
              <>
                <Image source={{ uri: preview.url }} style={styles.modalImg} contentFit="contain" />
                <View style={{ gap: 2 }}>
                  <Text style={styles.modalTitle}>{preview.title}</Text>
                  <Text style={kitStyles.muted}>{preview.date}</Text>
                  {preview.note ? <Text style={[kitStyles.body, { marginTop: 4 }]}>{preview.note}</Text> : null}
                </View>
                <Btn title="Tutup" variant="outline" onPress={() => setPreview(null)} />
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  name: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: palette.ink },
  cardTitle: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 24, color: palette.ink, marginBottom: 4 },
  chip: { alignSelf: "flex-start", backgroundColor: "#FEF5ED", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  chipText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 18, color: "#7C4902" },
  stage: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 24, color: palette.ink },
  step: { flexDirection: "row", gap: 12, minHeight: 56 },
  dot: {
    width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: "#C5BA9E", backgroundColor: palette.bg,
    alignItems: "center", justifyContent: "center",
  },
  dotDone: { backgroundColor: "#1D672F", borderColor: "#1D672F" },
  dotCurrent: { backgroundColor: palette.primary, borderColor: palette.primary },
  dotText: { fontFamily: fonts.bold, fontSize: 11, color: palette.inkMuted },
  line: { flex: 1, width: 2, backgroundColor: "#E4DCCB", marginVertical: 2 },
  stepTitle: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: palette.ink },
  photoRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 },
  photoThumbWrap: { borderRadius: radius.sm, overflow: "hidden", borderWidth: 1, borderColor: palette.border },
  photoThumb: { width: 68, height: 68, backgroundColor: palette.surface },
  galleryItem: { width: 132, gap: 4 },
  galleryPhoto: { width: 132, height: 96, borderRadius: radius.sm, backgroundColor: palette.surface },
  galleryLabel: { fontFamily: fonts.semibold, fontSize: 12, color: palette.ink },
  modalBg: {
    flex: 1, backgroundColor: "rgba(31, 31, 17, 0.72)", justifyContent: "center", padding: 20,
  },
  modalCard: {
    backgroundColor: palette.bg, borderRadius: radius.lg, padding: 16, gap: 12,
  },
  modalImg: { width: "100%", height: 320, borderRadius: radius.md, backgroundColor: palette.surface },
  modalTitle: { fontFamily: fonts.bold, fontSize: 16, color: palette.ink },
});
