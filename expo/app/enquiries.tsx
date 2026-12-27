import { useState } from "react";
import { FlatList, Linking, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Chips } from "@/components/app/form";
import { EmptyNote, LoadState, Row } from "@/components/app/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { type ListEnquiriesOutput, listEnquiries, updateEnquiryStatus } from "@/lib/api.gen";
import { useApi } from "@/lib/use-api";

type Enquiry = ListEnquiriesOutput["enquiries"][number];
const STATUSES = ["new", "reviewed", "consultation", "quoted", "won", "lost"] as const;
const LABEL = {
  new: "New",
  reviewed: "Reviewed",
  consultation: "Consultation",
  quoted: "Quoted",
  won: "Won",
  lost: "Lost",
  __unknown__: "Other",
} as const;

function EnquiryCard({ enquiry, onStatus }: { enquiry: Enquiry; onStatus: (status: (typeof STATUSES)[number]) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <View className="mb-stack overflow-hidden rounded-card bg-card">
      <Row
        title={enquiry.name}
        detail={[enquiry.businessType, new Date(enquiry.createdAt).toLocaleDateString()].filter(Boolean).join(" · ")}
        trailing={
          <Text variant="caption" className="font-medium text-primary">
            {LABEL[enquiry.status]}
          </Text>
        }
        onPress={() => setOpen((v) => !v)}
        last
      />
      {open ? (
        <View className="gap-item px-inset pb-inset">
          {enquiry.requirements ? <Text className="text-[15px]">{enquiry.requirements}</Text> : null}
          {enquiry.budgetRange ? <Text variant="caption">{`Budget: ${enquiry.budgetRange}`}</Text> : null}
          {enquiry.message ? <Text variant="caption">{enquiry.message}</Text> : null}
          <View className="flex-row gap-stack">
            <Button variant="tinted" className="flex-1" onPress={() => void Linking.openURL(`tel:${enquiry.phone.replace(/[^\d+]/g, "")}`)}>
              {`Call ${enquiry.phone}`}
            </Button>
            {enquiry.email ? (
              <Button variant="tinted" className="flex-1" onPress={() => void Linking.openURL(`mailto:${enquiry.email}`)}>
                Email
              </Button>
            ) : null}
          </View>
          <Chips
            label="Status"
            options={STATUSES.map((status) => ({ label: LABEL[status], value: status }))}
            value={enquiry.status === "__unknown__" ? null : enquiry.status}
            onChange={onStatus}
          />
        </View>
      ) : null}
    </View>
  );
}

export default function Enquiries() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const state = useApi(listEnquiries);

  function setStatus(enquiry: Enquiry, status: (typeof STATUSES)[number]) {
    const before = state.data;
    if (!before || status === enquiry.status) return;
    state.setData({ enquiries: before.enquiries.map((e) => (e.id === enquiry.id ? { ...e, status } : e)) });
    updateEnquiryStatus({ id: enquiry.id, status })
      .then(() => toast.show({ message: `Enquiry marked ${LABEL[status].toLowerCase()}.` }))
      .catch(() => {
        state.setData(before);
        toast.show({ message: "The enquiry could not be updated." });
      });
  }

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32 }}
      data={state.data?.enquiries ?? []}
      keyExtractor={(item) => item.id}
      refreshing={state.loading && !!state.data}
      onRefresh={state.reload}
      renderItem={({ item }) => <EnquiryCard enquiry={item} onStatus={(status) => setStatus(item, status)} />}
      ListEmptyComponent={
        state.data ? (
          <EmptyNote>No enquiries yet. Each one sent from the website's enquiry form appears here.</EmptyNote>
        ) : (
          <LoadState state={state} what="the enquiries" />
        )
      }
    />
  );
}
