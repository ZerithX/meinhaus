// Mode Mitra · Percakapan satu pesanan dengan pembeli (realtime).
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, type ScrollViewInstance, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppBar } from "@/components/kit";
import { useOrderMessages, useSendMitraMessage } from "@/features/mitra/chat";
import { useSession } from "@/features/auth/useSession";
import { orderNumber } from "@/features/orders/draft";
import { formatDateTime } from "@/lib/format";
import { fonts, palette, radius } from "@/theme";

export default function MitraChatRoom() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const session = useSession();
  const messages = useOrderMessages(id);
  const send = useSendMitraMessage(id);
  const [text, setText] = useState("");
  const scroll = useRef<ScrollViewInstance>(null);

  useEffect(() => { setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50); }, [messages.data?.length]);

  const me = session?.user.id;
  function submit() {
    const body = text.trim();
    if (!body) return;
    send.mutate(body, { onSuccess: () => setText("") });
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: palette.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <AppBar title={orderNumber(id)} onBack={() => (router.canGoBack() ? router.back() : router.replace("/mitra/chat"))} />
      <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, gap: 8 }}>
        {messages.data?.length === 0 && (
          <Text style={styles.empty}>Belum ada pesan. Balas pertanyaan pembeli di sini.</Text>
        )}
        {messages.data?.map((m) => {
          const mine = m.sender_id === me;
          return (
            <View key={m.id} style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
              <Text style={[styles.body, mine && { color: palette.onPrimary }]}>{m.body}</Text>
              <Text style={[styles.time, mine && { color: palette.onPrimaryMuted }]}>{formatDateTime(m.created_at)}</Text>
            </View>
          );
        })}
      </ScrollView>
      <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Tulis balasan…"
          placeholderTextColor={palette.placeholder}
          style={styles.input}
          multiline
        />
        <Pressable onPress={submit} disabled={send.isPending} style={[styles.send, send.isPending && { opacity: 0.5 }]}
                   accessibilityRole="button" accessibilityLabel="Kirim">
          <Text style={styles.sendText}>Kirim</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  empty: { fontFamily: fonts.regular, fontSize: 13, color: palette.inkMuted, textAlign: "center", marginTop: 24 },
  bubble: { maxWidth: "82%", borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 8, gap: 2 },
  mine: { alignSelf: "flex-end", backgroundColor: palette.primary },
  theirs: { alignSelf: "flex-start", backgroundColor: "#F8EFE0" },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: palette.ink },
  time: { fontFamily: fonts.regular, fontSize: 10, color: palette.inkMuted },
  composer: { flexDirection: "row", gap: 8, paddingHorizontal: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: palette.border, backgroundColor: palette.bg },
  input: { flex: 1, minHeight: 44, maxHeight: 110, borderWidth: 1, borderColor: palette.border, borderRadius: radius.full, backgroundColor: "#FFFFFF", paddingHorizontal: 14, paddingTop: 10, fontFamily: fonts.regular, fontSize: 14, color: palette.ink },
  send: { height: 44, paddingHorizontal: 18, borderRadius: 999, backgroundColor: palette.primary, alignItems: "center", justifyContent: "center" },
  sendText: { fontFamily: fonts.semibold, fontSize: 14, color: palette.onPrimary },
});
