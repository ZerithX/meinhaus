import { router } from "expo-router";
import { useState } from "react";
import { Alert, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TAB_BAR_HEIGHT } from "@/components/TabBar";
import { ChooseFurnitureSheet } from "@/features/ar/ChooseFurnitureSheet";
import { useSession } from "@/features/auth/useSession";
import { useProducts } from "@/features/catalog/api";
import { useRecommendedProducts } from "@/features/home/api";
import { ActiveOrders, QuoteBanner } from "@/features/home/OrderHighlights";
import { useMyOrders } from "@/features/orders/api";
import {
  CategoryRow, FeatureCards, HomeHeader, KenalinCard, Recommendations, RoomInspiration,
} from "@/features/home/sections";
import { palette } from "@/theme";

const comingSoon = (what: string) => Alert.alert(what, "Segera hadir.");

export default function BerandaScreen() {
  const insets = useSafeAreaInsets();
  const session = useSession();
  const recommended = useRecommendedProducts();
  const products = useProducts();
  const [arSheet, setArSheet] = useState(false);
  const myOrders = useMyOrders(!!session);
  const quoted = (session ? myOrders.data ?? [] : []).filter((o) => o.status === "quoted");
  const name = (session?.user.user_metadata?.full_name as string | undefined)?.split(" ")[0];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={{
        paddingTop: insets.top + 2,
        paddingHorizontal: 24,
        paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 48,
        gap: 28,
      }}
      showsVerticalScrollIndicator={false}
    >
      <HomeHeader
        name={name}
        notificationCount={quoted.length}
        onNotifications={() => (session ? router.push(quoted[0] ? `/quote/${quoted[0].id}` : "/orders") : comingSoon("Notifikasi"))}
        onSearch={(q) => router.push({ pathname: "/jelajahi", params: q ? { q } : {} })}
      />
      {quoted[0] && <QuoteBanner order={quoted[0]} onPress={() => router.push(`/quote/${quoted[0]!.id}`)} />}
      {session && myOrders.data && (
        <ActiveOrders
          orders={myOrders.data}
          onOpen={(o) => router.push(o.status === "quoted" ? `/quote/${o.id}` : `/order/${o.id}`)}
          onSeeAll={() => router.push("/orders")}
        />
      )}
      <FeatureCards
        onDesainin={() => router.push("/desainin")}
        onTryAR={() => setArSheet(true)}
      />
      <CategoryRow onSelect={(category) => router.push({ pathname: "/jelajahi", params: { category } })} />
      <Recommendations
        products={recommended.data}
        onSeeAll={() => router.push("/jelajahi")}
        onOpen={(id) => router.push(`/product/${id}`)}
      />
      <KenalinCard onLearn={() => comingSoon("Pelajari material")} />
      <RoomInspiration onOpen={(room) => comingSoon(`Inspirasi ${room}`)} />
      <ChooseFurnitureSheet
        visible={arSheet}
        products={products.data}
        onClose={() => setArSheet(false)}
        // TODO: alur AR hi-fi (Figma 642:1891). Sementara: layar atur ukuran + tombol AR.
        onPick={(p) => { setArSheet(false); router.push(`/customize/${p.id}`); }}
        onBrowse={() => { setArSheet(false); router.push("/jelajahi"); }}
      />
    </ScrollView>
  );
}
