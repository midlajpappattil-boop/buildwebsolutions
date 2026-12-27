import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadState } from "@/components/app/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { listNotifications, markNotificationsRead } from "@/lib/api.gen";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";

function when(value: string): string {
  const date = new Date(value);
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)} h ago`;
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export default function Notifications() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const state = useApi(listNotifications);
  const items = state.data?.notifications ?? [];
  const unread = items.filter((n) => !n.read).length;

  function mark(id?: string) {
    const before = state.data;
    if (!before) return;
    state.setData({ notifications: before.notifications.map((n) => (!id || n.id === id ? { ...n, read: true } : n)) });
    markNotificationsRead(id ? { id } : {})
      .then((next) => state.setData(next))
      .catch(() => {
        state.setData(before);
        toast.show({ message: "Could not mark as read." });
      });
  }

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32 }}
      data={items}
      keyExtractor={(item) => item.id}
      refreshing={state.loading && !!state.data}
      onRefresh={state.reload}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${item.title}${item.read ? "" : ", unread. Mark as read"}`}
          disabled={item.read}
          onPress={() => mark(item.id)}
          className="mb-item flex-row gap-item rounded-card bg-card p-inset active:bg-secondary"
        >
          <View className={cn("mt-[7px] h-[8px] w-[8px] rounded-full", item.read ? "bg-muted" : "bg-primary")} />
          <View className="flex-1">
            <Text className={cn(item.read ? "text-muted-foreground" : "font-medium")}>{item.title}</Text>
            {item.body ? <Text variant="caption">{item.body}</Text> : null}
            <Text variant="caption" className="mt-inline">
              {when(item.createdAt)}
            </Text>
          </View>
        </Pressable>
      )}
      ListHeaderComponent={
        unread > 0 ? (
          <View className="mb-inset">
            <Button variant="tinted" onPress={() => mark()}>
              {`Mark all ${unread} as read`}
            </Button>
          </View>
        ) : undefined
      }
      ListEmptyComponent={
        state.data ? (
          <View className="gap-stack rounded-card bg-card p-inset">
            <Text className="font-title">No notifications yet</Text>
            <Text className="text-muted-foreground">
              You are told here when a project moves forward, a task is assigned, an invoice is issued or a request is answered.
            </Text>
          </View>
        ) : (
          <LoadState state={state} what="your notifications" />
        )
      }
    />
  );
}
