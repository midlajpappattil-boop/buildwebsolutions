import { RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Group, LoadState, Row, SectionTitle } from "@/components/app/parts";
import { Text } from "@/components/ui/Text";
import { getReport } from "@/lib/api.gen";
import { money } from "@/lib/format";
import { TASK_STATUS_LABEL } from "@/lib/stages";
import { useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

const PROJECT_LABEL: Record<string, string> = { active: "Active", on_hold: "On hold", completed: "Completed" };
const ENQUIRY_LABEL: Record<string, string> = {
  new: "New",
  reviewed: "Reviewed",
  consultation: "Consultation",
  quoted: "Quoted",
  won: "Won",
  lost: "Lost",
};

function Counts({ title, counts, labels, empty }: { title: string; counts: Record<string, number>; labels: Record<string, string>; empty: string }) {
  const rows = Object.keys(labels).filter((key) => (counts[key] ?? 0) > 0);
  return (
    <>
      <SectionTitle>{title}</SectionTitle>
      <Group>
        {rows.length === 0 ? <Row title={empty} last /> : null}
        {rows.map((key, i) => (
          <Row
            key={key}
            title={labels[key] ?? key}
            trailing={
              <Text className="font-title" style={{ fontVariant: ["tabular-nums"] }}>
                {String(counts[key] ?? 0)}
              </Text>
            }
            last={i === rows.length - 1}
          />
        ))}
      </Group>
    </>
  );
}

export default function Reports() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const state = useApi(getReport);
  const report = state.data?.report;
  const amount = (value: number) => (
    <Text className="font-title" style={{ fontVariant: ["tabular-nums"] }}>
      {money(value)}
    </Text>
  );

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32 }}
      refreshControl={<RefreshControl refreshing={state.loading && !!report} onRefresh={state.reload} tintColor={colors.primary} />}
    >
      <LoadState state={state} what="the reports" />
      {report ? (
        <>
          <Text variant="caption">Still to collect</Text>
          <Text className="font-title text-[34px] leading-[40px]" style={{ fontVariant: ["tabular-nums"] }}>
            {money(report.outstanding)}
          </Text>
          <SectionTitle>Money</SectionTitle>
          <Group>
            <Row title="Invoiced" detail="Every invoice that is not cancelled" trailing={amount(report.invoiced)} />
            <Row title="Received" detail="Payments recorded" trailing={amount(report.received)} />
            <Row title="Expenses" trailing={amount(report.expenses)} last />
          </Group>
          <Counts title="Projects" counts={report.projects} labels={PROJECT_LABEL} empty="No projects yet" />
          <Counts title="Tasks" counts={report.tasks} labels={TASK_STATUS_LABEL} empty="No tasks yet" />
          <Counts title="Enquiries" counts={report.enquiries} labels={ENQUIRY_LABEL} empty="No enquiries yet" />
          <SectionTitle>People</SectionTitle>
          <Group>
            <Row title="Customers" trailing={<Text className="font-title">{String(report.customers)}</Text>} />
            <Row title="Staff" trailing={<Text className="font-title">{String(report.staff)}</Text>} />
            <Row title="Open support requests" trailing={<Text className="font-title">{String(report.openTickets)}</Text>} last />
          </Group>
        </>
      ) : null}
    </ScrollView>
  );
}
