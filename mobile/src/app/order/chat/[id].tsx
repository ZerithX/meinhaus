// Chat pesanan pembeli ↔ pengrajin (realtime). Dipindah dari layar pesanan lama.
import { useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, type ScrollViewInstance, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppBar } from "@/components/kit";
import { useMessages, useOrder, useSendMessage } from "@/features/orders/api";
import { formatDateTime } from "@/lib/format";
import { fonts, palette, radius } from "@/theme";

export default function OrderChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { data: order } = useOrder(id);
  const messages = useMessages(id);
  const send = useSendMessage(id);
  const [text, setText] = useState("");
  const scroll = useRef<ScrollViewInstance>(null);

  useEffect(() => { setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50); }, [messages.data?.length]);

  const submit = () => {
    const body = text.trim();
    if (!body) return;
    send.mutate(body, { onSuccess: () => setText("") });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: palette.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <AppBar title={order?.artisans?.workshop_name ?? "Chat pengrajin"} />
      <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, gap: 8 }}>
        {messages.data?.length === 0 && (
          <Text style={styles.empty}>Belum ada pesan. Tanyakan detail bahan, warna, atau jadwal ke pengrajin di sini.</Text>
        )}
        {messages.data?.map((m) => {
          const mine = m.sender_id === order?.consumer_id;
          return (
            <View key={m.id} style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
              <Text style={styles.body}>{m.body}</Text>
              <Text style={styles.time}>{formatDateTime(m.created_at)}</Text>
            </View>
          );
        })}
      </ScrollView>
      <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <TextInput value={text} onChangeText={setText} placeholder="Tulis pesan…" placeholderTextColor={palette.placeholder}
                   style={styles.input} multiline maxLength={2000} accessibilityLabel="Pesan" />
        <Pressable onPress={submit} disabled={!text.trim() || send.isPending} accessibilityRole="button"
                   style={[styles.send, (!text.trim() || send.isPending) && { opacity: 0.5 }]}>
          <Text style={styles.sendText}>Kirim</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  empty: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: palette.inkMuted, textAlign: "center", marginTop: 24 },
  bubble: { maxWidth: "80%", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, gap: 2 },
  mine: { alignSelf: "flex-end", backgroundColor: "#FEE8DE", borderBottomRightRadius: 4 },
  theirs: { alignSelf: "flex-start", backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: palette.border, borderBottomLeftRadius: 4 },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: palette.ink },
  time: { fontFamily: fonts.regular, fontSize: 10, color: palette.inkMuted, alignSelf: "flex-end" },
  composer: {
    flexDirection: "row", alignItems: "flex-end", gap: 8, paddingHorizontal: 12, paddingTop: 10,
    borderTopWidth: 1, borderTopColor: palette.border, backgroundColor: palette.bg,
  },
  input: {
    flex: 1, minHeight: 44, maxHeight: 120, borderWidth: 1, borderColor: "#7A7561", borderRadius: radius.sm,
    paddingHorizontal: 12, paddingVertical: 10, fontFamily: fonts.regular, fontSize: 15, color: palette.ink, backgroundColor: palette.bg,
  },
  send: { height: 44, paddingHorizontal: 16, borderRadius: radius.sm, backgroundColor: palette.primary, justifyContent: "center" },
  sendText: { fontFamily: fonts.semibold, fontSize: 15, color: palette.onPrimary },
});
