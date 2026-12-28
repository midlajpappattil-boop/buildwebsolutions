import { Image } from "expo-image";
import { router } from "expo-router";
import { FlatList, Linking, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyNote, LineButton, LoadState } from "@/components/app/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { listManagedPortfolio, listPortfolio } from "@/lib/api.gen";
import { isAdmin, useMe } from "@/lib/me";
import { useApi } from "@/lib/use-api";

type Item = {
  id: string;
  title: string;
  category: string;
  description: string | null;
  url: string;
  imageKey: string | null;
  hidden?: boolean;
};

const PICTURES: Record<string, number> = {
  pharmacy: require("../assets/portfolio-pharmacy.jpg"),
  shoes: require("../assets/portfolio-shoes.jpg"),
  food: require("../assets/portfolio-food.jpg"),
  herbal: require("../assets/portfolio-herbal.jpg"),
  restaurant: require("../assets/portfolio-restaurant.jpg"),
  finance: require("../assets/portfolio-finance.jpg"),
};

function WorkCard({ item, admin }: { item: Item; admin: boolean }) {
  const picture = PICTURES[item.imageKey ?? ""];
  return (
    <View className="mb-inset overflow-hidden rounded-card bg-card">
      {picture ? (
        <Image
          source={picture}
          accessibilityLabel={`Illustration for ${item.title}`}
          contentFit="cover"
          transition={200}
          style={{ width: "100%", aspectRatio: 3 / 2 }}
        />
      ) : null}
      <View className="gap-inline p-inset">
        <Text variant="caption" className="text-primary">
          {item.hidden ? `${item.category} · Hidden from visitors` : item.category}
        </Text>
        <Text className="font-title">{item.title}</Text>
        {item.description ? <Text variant="caption">{item.description}</Text> : null}
        <View className="mt-item flex-row gap-stack">
          <Button className="flex-1" onPress={() => void Linking.openURL(item.url)}>
            Live demo
          </Button>
          {admin ? (
            <Button variant="tinted" className="flex-1" onPress={() => router.push({ pathname: "/portfolio-form", params: { id: item.id } })}>
              Edit
            </Button>
          ) : null}
        </View>
      </View>
    </View>
  );
}

export default function Work() {
  const insets = useSafeAreaInsets();
  const me = useMe();
  const admin = isAdmin(me?.role);
  // Admins also get the hidden entries; everyone else, signed in or not, gets the public list.
  const work = useApi<{ items: Item[] }>(() => (admin ? listManagedPortfolio() : listPortfolio()));
  const { reload } = work;
  const loadedFor = work.data ? admin : null;
  if (loadedFor !== null && loadedFor !== admin) reload();

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32 }}
      data={work.data?.items ?? []}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <WorkCard item={item} admin={admin} />}
      ListHeaderComponent={
        <View className="mb-inset gap-item">
          {admin ? <LineButton label="Add a website" onPress={() => router.push("/portfolio-form")} /> : null}
          <Text variant="caption">Pictures are illustrative. Open a live demo to see the real website.</Text>
        </View>
      }
      ListEmptyComponent={work.data ? <EmptyNote>No projects to show yet.</EmptyNote> : <LoadState state={work} what="our work" />}
    />
  );
}
