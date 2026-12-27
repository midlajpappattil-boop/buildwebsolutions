import { router } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, RefreshControl, ScrollView, View } from "react-native";

import { JourneyLine } from "@/components/app/JourneyLine";
import { EmptyNote, Group, LoadState, Row, SectionTitle, useTabScreenPadding } from "@/components/app/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { type GetHomeOutput, getHome, updateEnquiryStatus, updateTaskStatus } from "@/lib/api.gen";
import { tick } from "@/lib/haptics";
import { useLovableSession } from "@/lib/lovable-auth-phone";
import { PROJECT_STAGES, stageName, TASK_STATUS_LABEL } from "@/lib/stages";
import { useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";

type Home = GetHomeOutput;
type Task = Home["tasks"][number];
type Enquiry = Home["enquiries"][number];
const STATUSES = ["pending", "in_progress", "under_review", "completed"] as const;

function Figure({ value, label }: { value: number; label: string }) {
  return (
    <View className="flex-1">
      <Text className="font-title text-[34px] leading-[40px]" style={{ fontVariant: ["tabular-nums"] }}>
        {value}
      </Text>
      <Text variant="caption">{label}</Text>
    </View>
  );
}

function TaskRow({ task, last, onChange }: { task: Task; last: boolean; onChange: (status: (typeof STATUSES)[number]) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <View className={cn(!last && "border-b-hairline border-border")}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${task.title}, ${TASK_STATUS_LABEL[task.status]}. Change status`}
        onPress={() => setOpen((v) => !v)}
        className="min-h-[56px] flex-row items-center gap-item px-inset py-item active:bg-secondary"
      >
        <View className="flex-1">
          <Text className="font-medium" numberOfLines={2}>
            {task.title}
          </Text>
          <Text variant="caption" numberOfLines={1}>
            {[task.projectTitle, task.dueDate ? `Due ${task.dueDate}` : null].filter(Boolean).join(" · ") || "Task"}
          </Text>
        </View>
        <Text variant="caption" className="font-medium text-primary">
          {TASK_STATUS_LABEL[task.status]}
        </Text>
      </Pressable>
      {open ? (
        <View className="flex-row flex-wrap gap-stack px-inset pb-item">
          {STATUSES.map((status) => {
            const selected = status === task.status;
            return (
              <Pressable
                key={status}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => {
                  setOpen(false);
                  if (!selected) onChange(status);
                }}
                className={cn(
                  "min-h-[44px] min-w-[44px] items-center justify-center rounded-control px-inset active:opacity-80",
                  selected ? "bg-primary" : "bg-secondary",
                )}
              >
                <Text className={cn("text-[15px] font-medium", selected ? "text-primary-foreground" : "text-foreground")}>
                  {TASK_STATUS_LABEL[status]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

function EnquiryRow({ enquiry, last, onReviewed }: { enquiry: Enquiry; last: boolean; onReviewed: () => void }) {
  const [open, setOpen] = useState(false);
  const detail = [enquiry.businessType, enquiry.budgetRange].filter(Boolean).join(" · ");
  return (
    <View className={cn(!last && "border-b-hairline border-border")}>
      <Row title={enquiry.name} detail={detail || enquiry.phone} onPress={() => setOpen((v) => !v)} last />
      {open ? (
        <View className="gap-item px-inset pb-inset">
          {enquiry.requirements ? <Text className="text-[15px]">{enquiry.requirements}</Text> : null}
          {enquiry.message ? <Text variant="caption">{enquiry.message}</Text> : null}
          <View className="flex-row gap-stack">
            <Button variant="tinted" className="flex-1" onPress={() => void Linking.openURL(`tel:${enquiry.phone.replace(/[^\d+]/g, "")}`)}>
              {`Call ${enquiry.phone}`}
            </Button>
            <Button className="flex-1" onPress={onReviewed}>
              Mark reviewed
            </Button>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export default function Today() {
  const padding = useTabScreenPadding();
  const colors = useThemeColors();
  const session = useLovableSession();
  const toast = useToast();
  const home = useApi(getHome);
  const data = home.data;
  const firstName = session.status === "signedIn" ? (session.user.name?.split(" ")[0] ?? null) : null;

  function changeTask(task: Task, status: (typeof STATUSES)[number]) {
    if (!data) return;
    tick();
    const before = data;
    home.setData({ ...data, tasks: data.tasks.map((t) => (t.id === task.id ? { ...t, status } : t)) });
    updateTaskStatus({ id: task.id, status }).catch(() => {
      home.setData(before);
      toast.show({ message: "The task could not be updated." });
    });
  }

  function reviewEnquiry(enquiry: Enquiry) {
    if (!data) return;
    tick();
    const before = data;
    home.setData({
      ...data,
      enquiries: data.enquiries.filter((e) => e.id !== enquiry.id),
      stats: { ...data.stats, newEnquiries: Math.max(0, data.stats.newEnquiries - 1) },
    });
    updateEnquiryStatus({ id: enquiry.id, status: "reviewed" }).catch(() => {
      home.setData(before);
      toast.show({ message: "The enquiry could not be updated." });
    });
  }

  const isAdmin = data?.role === "admin" || data?.role === "super_admin";
  const isStaff = data?.role === "staff";
  const project = data?.projects[0];

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, ...padding }}
      refreshControl={<RefreshControl refreshing={home.loading && !!data} onRefresh={home.reload} tintColor={colors.primary} />}
    >
      <Text variant="caption" className="mt-inset">
        {new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
      </Text>
      <Text accessibilityRole="header" variant="title" className="mb-group">
        {firstName ? `Today, ${firstName}` : "Today"}
      </Text>

      <LoadState state={home} what="your day" />

      {data && isAdmin ? (
        <>
          <View className="flex-row gap-item">
            <Figure value={data.stats.newEnquiries} label="New enquiries" />
            <Figure value={data.stats.activeProjects} label="Active projects" />
            <Figure value={data.stats.openTasks} label="Open tasks" />
          </View>
          <SectionTitle>New enquiries</SectionTitle>
          {data.enquiries.length === 0 ? (
            <EmptyNote>No new enquiries. New ones from the website appear here.</EmptyNote>
          ) : (
            <Group>
              {data.enquiries.map((e, i) => (
                <EnquiryRow key={e.id} enquiry={e} last={i === data.enquiries.length - 1} onReviewed={() => reviewEnquiry(e)} />
              ))}
            </Group>
          )}
        </>
      ) : null}

      {data && !isAdmin && !isStaff ? (
        project ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${project.title}, step ${project.stage} of ${PROJECT_STAGES.length}. Open project`}
            onPress={() => router.push({ pathname: "/project/[id]", params: { id: project.id } })}
            className="active:opacity-80"
          >
            <Text variant="caption">{project.title}</Text>
            <Text className="font-title text-[34px] leading-[40px]">{stageName(project.stage)}</Text>
            <Text className="mt-inline text-muted-foreground">
              Step {project.stage} of {PROJECT_STAGES.length}
              {project.stage < PROJECT_STAGES.length ? ` · Next: ${stageName(project.stage + 1)}` : ""}
            </Text>
            <View className="mt-inset">
              <JourneyLine stage={project.stage} />
            </View>
          </Pressable>
        ) : (
          <EmptyNote>Your project will appear here once BuildWeb Solutions sets it up for your account.</EmptyNote>
        )
      ) : null}

      {data && (isStaff || (isAdmin && data.tasks.length > 0)) ? (
        <>
          {isAdmin ? <SectionTitle>Open tasks</SectionTitle> : <SectionTitle>My tasks</SectionTitle>}
          {data.tasks.length === 0 ? (
            <EmptyNote>No tasks assigned to you yet.</EmptyNote>
          ) : (
            <Group>
              {data.tasks.map((t, i) => (
                <TaskRow key={t.id} task={t} last={i === data.tasks.length - 1} onChange={(status) => changeTask(t, status)} />
              ))}
            </Group>
          )}
        </>
      ) : null}

      {data && !isAdmin && !isStaff ? (
        <>
          <SectionTitle>Your account</SectionTitle>
          <Group>
            <Row
              title="Invoices"
              detail={data.stats.unpaidInvoices > 0 ? `${data.stats.unpaidInvoices} to pay` : "Nothing to pay"}
              onPress={() => router.push("/invoices")}
            />
            <Row title="Support and revisions" detail="Ask for help or a change" onPress={() => router.push("/support")} last />
          </Group>
        </>
      ) : null}
    </ScrollView>
  );
}
