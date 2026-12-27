import { Image } from "expo-image";
import { FlatList, Linking, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyNote, LoadState } from "@/components/app/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { type ListPortfolioOutput, listPortfolio } from "@/lib/api.gen";
import { useApi } from "@/lib/use-api";

type Item = ListPortfolioOutput["items"][number];

const PICTURES: Record<string, number> = {
  pharmacy: require("../assets/portfolio-pharmacy.jpg"),
  shoes: require("../assets/portfolio-shoes.jpg"),
  food: require("../assets/portfolio-food.jpg"),
  herbal: require("../assets/portfolio-herbal.jpg"),
  restaurant: require("../assets/portfolio-restaurant.jpg"),
  finance: require("../assets/portfolio-finance.jpg"),
};

function WorkCard({ item }: { item: Item }) {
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
          {item.category}
        </Text>
        <Text className="font-title">{item.title}</Text>
        {item.description ? <Text variant="caption">{item.description}</Text> : null}
        <Button className="mt-item" onPress={() => void Linking.openURL(item.url)}>
          Live demo
        </Button>
      </View>
    </View>
  );
}

export default function Work() {
  const insets = useSafeAreaInsets();
  const work = useApi(listPortfolio);
  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32 }}
      data={work.data?.items ?? []}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <WorkCard item={item} />}
      ListHeaderComponent={
        <Text variant="caption" className="mb-inset">
          Pictures are illustrative. Open a live demo to see the real website.
        </Text>
      }
      ListEmptyComponent={work.data ? <EmptyNote>No projects to show yet.</EmptyNote> : <LoadState state={work} what="our work" />}
    />
  );
}
