import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyNote, LoadState } from "@/components/app/parts";
import { Text } from "@/components/ui/Text";
import { type ListInvoicesOutput, listInvoices } from "@/lib/api.gen";
import { useApi } from "@/lib/use-api";

type Invoice = ListInvoicesOutput["invoices"][number];
const STATUS = { unpaid: "To pay", partial: "Part paid", paid: "Paid", cancelled: "Cancelled", __unknown__: "Other" } as const;

function money(invoice: Invoice): string {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: invoice.currency }).format(invoice.amount);
  } catch {
    return `${invoice.currency} ${invoice.amount.toFixed(2)}`;
  }
}

export default function Invoices() {
  const insets = useSafeAreaInsets();
  const invoices = useApi(listInvoices);
  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32 }}
      data={invoices.data?.invoices ?? []}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <View className="mb-item flex-row items-center gap-item rounded-card bg-card p-inset">
          <View className="flex-1">
            <Text className="font-medium">Invoice {item.number}</Text>
            <Text variant="caption" numberOfLines={1}>
              {[item.projectTitle, `Issued ${item.issuedOn}`, item.dueOn ? `Due ${item.dueOn}` : null].filter(Boolean).join(" · ")}
            </Text>
          </View>
          <View className="items-end">
            <Text className="font-title" style={{ fontVariant: ["tabular-nums"] }}>
              {money(item)}
            </Text>
            <Text variant="caption">{STATUS[item.status]}</Text>
          </View>
        </View>
      )}
      ListEmptyComponent={invoices.data ? <EmptyNote>No invoices yet.</EmptyNote> : <LoadState state={invoices} what="your invoices" />}
    />
  );
}
