import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Linking, Pressable, RefreshControl, ScrollView, View } from "react-native";

import { JourneyLine } from "@/components/app/JourneyLine";
import { EmptyNote, Group, LoadState, Row, SectionTitle, useTabScreenPadding } from "@/components/app/parts";
import { TaskRow, type TaskStatus } from "@/components/app/TaskRow";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { type GetHomeOutput, getHome, updateEnquiryStatus, updateTaskStatus } from "@/lib/api.gen";
import { tick } from "@/lib/haptics";
import { useLovableSession } from "@/lib/lovable-auth-phone";
import { PROJECT_STAGES, stageName } from "@/lib/stages";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";

type Home = GetHomeOutput;
type Task = Home["tasks"][number];
type Enquiry = Home["enquiries"][number];
type Project = Home["projects"][number];

const BUSINESS_PHONE = "+917356141260";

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

function ProjectHero({ project }: { project: Project }) {
  return (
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
  const unread = data?.unreadNotifications ?? 0;

  function changeTask(task: Task, status: TaskStatus) {
    if (!data) return;
    tick();
    const before = data;
    home.setData({ ...data, tasks: data.tasks.map((t) => (t.id === task.id ? { ...t, status } : t)) });
    updateTaskStatus({ id: task.id, status })
      .then(() => toast.show({ message: "Task updated." }))
      .catch(() => {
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
  const isCustomer = !!data && !isAdmin && !isStaff;
  const project = data?.projects[0];

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, ...padding }}
      refreshControl={<RefreshControl refreshing={home.loading && !!data} onRefresh={home.reload} tintColor={colors.primary} />}
    >
      <View className="mb-group mt-inset flex-row items-end gap-item">
        <View className="flex-1">
          <Text variant="caption">
            {new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
          </Text>
          <Text accessibilityRole="header" variant="title" numberOfLines={1}>
            {firstName ? `Today, ${firstName}` : "Today"}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
          onPress={() => router.push("/notifications")}
          className="min-h-[44px] min-w-[44px] flex-row items-center justify-center gap-inline rounded-control bg-card px-item active:bg-secondary"
        >
          <SymbolView {...symbolProps(unread > 0 ? "bell.badge" : "bell")} size={20} tintColor={unread > 0 ? colors.primary : colors.foreground} />
          {unread > 0 ? (
            <Text className="text-[15px] font-medium text-primary" style={{ fontVariant: ["tabular-nums"] }}>
              {unread > 99 ? "99+" : String(unread)}
            </Text>
          ) : null}
        </Pressable>
      </View>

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

      {isCustomer ? (
        project ? (
          <ProjectHero project={project} />
        ) : (
          <View className="gap-item rounded-card bg-card p-inset">
            <Text className="font-title">No project on your account yet</Text>
            <Text className="text-muted-foreground">
              Once BuildWeb Solutions sets up your website project, every step from design to launch shows here, with your
              preview link, invoices and updates.
            </Text>
            <View className="flex-row gap-stack">
              <Button variant="tinted" className="flex-1" onPress={() => router.push("/work")}>
                See our work
              </Button>
              <Button className="flex-1" onPress={() => void Linking.openURL(`tel:${BUSINESS_PHONE}`)}>
                Call us
              </Button>
            </View>
          </View>
        )
      ) : null}

      {isCustomer && data.projects.length > 1 ? (
        <>
          <SectionTitle>Your other projects</SectionTitle>
          <Group>
            {data.projects.slice(1).map((p, i, all) => (
              <Row
                key={p.id}
                title={p.title}
                detail={`Step ${p.stage} of ${PROJECT_STAGES.length} · ${stageName(p.stage)}`}
                onPress={() => router.push({ pathname: "/project/[id]", params: { id: p.id } })}
                last={i === all.length - 1}
              />
            ))}
          </Group>
        </>
      ) : null}

      {data && (isStaff || (isAdmin && data.tasks.length > 0)) ? (
        <>
          <SectionTitle>{isAdmin ? "Open tasks" : "My tasks"}</SectionTitle>
          {data.tasks.length === 0 ? (
            <EmptyNote>No open tasks. When an admin gives you a task, it shows here with its deadline.</EmptyNote>
          ) : (
            <Group>
              {data.tasks.map((t, i) => (
                <TaskRow key={t.id} task={t} last={i === data.tasks.length - 1} onChange={(status) => changeTask(t, status)} />
              ))}
            </Group>
          )}
        </>
      ) : null}

      {data && isStaff ? (
        <>
          <SectionTitle>My work</SectionTitle>
          <Group>
            <Row title="All my tasks" detail="Open tasks and deadlines" onPress={() => router.push("/tasks")} />
            <Row
              title="Work history"
              detail="Tasks you completed"
              onPress={() => router.push({ pathname: "/tasks", params: { show: "done" } })}
              last
            />
          </Group>
        </>
      ) : null}

      {data && isAdmin ? (
        <>
          <SectionTitle>Manage</SectionTitle>
          <Group>
            <Row title="Customers" detail={`${data.stats.customers} on record`} onPress={() => router.push("/customers")} />
            <Row title="Team" detail="Staff, admins and invitations" onPress={() => router.push("/team")} />
            <Row title="Tasks" detail={`${data.stats.openTasks} open`} onPress={() => router.push("/tasks")} />
            <Row title="Enquiries" detail="Every enquiry from the website" onPress={() => router.push("/enquiries")} />
            <Row
              title="Invoices and payments"
              detail={data.stats.unpaidInvoices > 0 ? `${data.stats.unpaidInvoices} to collect` : "Nothing to collect"}
              onPress={() => router.push("/invoices")}
            />
            <Row title="Support requests" detail="Support and revision requests" onPress={() => router.push("/support")} />
            <Row title="Portfolio" detail="Websites shown under Our work" onPress={() => router.push("/work")} />
            <Row title="Reports" detail="Money, projects and tasks" onPress={() => router.push("/reports")} last />
          </Group>
        </>
      ) : null}

      {isCustomer ? (
        <>
          <SectionTitle>Your account</SectionTitle>
          <Group>
            <Row
              title="Invoices and payments"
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
