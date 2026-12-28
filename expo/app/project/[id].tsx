import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { FlatList, KeyboardAvoidingView, Linking, Platform, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Chips, Picker, useInputStyle } from "@/components/app/form";
import { JourneyLine } from "@/components/app/JourneyLine";
import { EmptyNote, Group, LineButton, LoadState, Row, SectionTitle } from "@/components/app/parts";
import { TaskRow, type TaskStatus } from "@/components/app/TaskRow";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import {
  addProjectUpdate,
  assignProjectStaff,
  type GetProjectOutput,
  getProject,
  type ListTeamOutput,
  listTeam,
  removeProjectStaff,
  updateProject,
  updateTaskStatus,
} from "@/lib/api.gen";
import { day, problemText } from "@/lib/format";
import { tick } from "@/lib/haptics";
import { PROJECT_STAGES, stageName } from "@/lib/stages";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";

type Detail = GetProjectOutput;
type Task = Detail["tasks"][number];
const STATUS_OPTIONS = [
  { label: "Active", value: "active" as const },
  { label: "On hold", value: "on_hold" as const },
  { label: "Completed", value: "completed" as const },
];

export default function ProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const input = useInputStyle();
  const toast = useToast();
  const state = useApi(() => getProject({ id }));
  const data = state.data;
  const project = data?.project;
  const admin = data?.role === "admin" || data?.role === "super_admin";
  const staff = data?.role === "staff";
  const customer = !!data && !admin && !staff;
  const [team, setTeam] = useState<ListTeamOutput["team"]>([]);
  const [note, setNote] = useState("");
  const [posting, setPosting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!admin) return;
    listTeam()
      .then((next) => setTeam(next.team))
      .catch(() => undefined);
  }, [admin]);

  function patch(next: Partial<Detail>) {
    if (data) state.setData({ ...data, ...next });
  }

  function change(changes: { stage?: number; status?: "active" | "on_hold" | "completed" }, done: string) {
    if (!data || !project) return;
    tick();
    const before = data;
    patch({ project: { ...project, ...changes } });
    updateProject({ id, ...changes })
      .then((saved) => {
        state.setData({ ...before, project: saved });
        toast.show({ message: done });
      })
      .catch(() => {
        state.setData(before);
        toast.show({ message: "The project could not be updated." });
      });
  }

  function changeTask(task: Task, status: TaskStatus) {
    if (!data) return;
    tick();
    const before = data;
    patch({ tasks: data.tasks.map((t) => (t.id === task.id ? { ...t, status } : t)) });
    updateTaskStatus({ id: task.id, status })
      .then(() => toast.show({ message: "Task updated." }))
      .catch(() => {
        state.setData(before);
        toast.show({ message: "The task could not be updated." });
      });
  }

  function assign(userId: string) {
    assignProjectStaff({ id, userId })
      .then((next) => {
        patch({ staff: next.staff });
        toast.show({ message: "Added to the project." });
      })
      .catch(() => toast.show({ message: "That person could not be added." }));
  }

  function unassign(userId: string) {
    removeProjectStaff({ id, userId })
      .then((next) => patch({ staff: next.staff }))
      .catch(() => toast.show({ message: "That person could not be removed." }));
  }

  function post() {
    if (note.trim().length < 3) return setProblem("Write a few words first.");
    setProblem(null);
    setPosting(true);
    addProjectUpdate({ id, body: note.trim() })
      .then((next) => {
        patch({ updates: next.updates });
        setNote("");
        toast.show({ message: "Update posted." });
      })
      .catch((error: unknown) => setProblem(problemText(error, "Your update could not be posted. Try again.")))
      .finally(() => setPosting(false));
  }

  const assigned = new Set((data?.staff ?? []).map((s) => s.userId));
  const candidates = team
    .filter((m, i, all) => !assigned.has(m.userId) && all.findIndex((x) => x.userId === m.userId) === i)
    .map((m) => ({ label: m.name ?? m.email ?? "Team member", value: m.userId, detail: m.name ? (m.email ?? undefined) : undefined }));

  const header = project ? (
    <View>
      <Text variant="caption">{[project.customerName, project.category].filter(Boolean).join(" · ") || "Project"}</Text>
      <Text accessibilityRole="header" variant="title">
        {project.title}
      </Text>
      <Text className="mt-group font-title text-[34px] leading-[40px]">{stageName(project.stage)}</Text>
      <Text className="mt-inline text-muted-foreground">
        Step {project.stage} of {PROJECT_STAGES.length}
        {project.deadline ? ` · Due ${day(project.deadline)}` : ""}
        {project.status === "on_hold" ? " · On hold" : ""}
      </Text>
      <View className="mt-inset">
        <JourneyLine stage={project.stage} />
      </View>
      {project.description ? <Text className="mt-inset text-muted-foreground">{project.description}</Text> : null}

      {project.previewUrl || project.liveUrl ? (
        <View className="mt-inset flex-row gap-stack">
          {project.previewUrl ? (
            <Button variant="tinted" className="flex-1" onPress={() => void Linking.openURL(project.previewUrl ?? "")}>
              Website preview
            </Button>
          ) : null}
          {project.liveUrl ? (
            <Button className="flex-1" onPress={() => void Linking.openURL(project.liveUrl ?? "")}>
              Live website
            </Button>
          ) : null}
        </View>
      ) : customer ? (
        <Text variant="caption" className="mt-inset">
          Your preview link and live website link appear here as soon as they are ready.
        </Text>
      ) : null}

      {customer ? (
        <View className="mt-inset">
          <Button
            variant="tinted"
            onPress={() => router.push({ pathname: "/support", params: { projectId: project.id, kind: "revision" } })}
          >
            Request a revision
          </Button>
        </View>
      ) : null}

      {admin ? (
        <>
          <SectionTitle>Manage</SectionTitle>
          <View className="gap-item">
            <View className="flex-row gap-stack">
              <Button
                variant="tinted"
                className="flex-1"
                disabled={project.stage <= 1}
                onPress={() => change({ stage: project.stage - 1 }, `Moved back to step ${project.stage - 1}.`)}
              >
                Previous step
              </Button>
              <Button
                className="flex-1"
                disabled={project.stage >= PROJECT_STAGES.length}
                onPress={() => change({ stage: project.stage + 1 }, `Moved to step ${project.stage + 1}. The customer is notified.`)}
              >
                Next step
              </Button>
            </View>
            <Chips
              label="Status"
              options={STATUS_OPTIONS}
              value={project.status === "__unknown__" ? null : project.status}
              onChange={(status) => (status === project.status ? undefined : change({ status }, "Status saved."))}
            />
            <Group>
              <Row
                title="Edit details"
                detail="Title, customer, deadline, preview and live links"
                onPress={() => router.push({ pathname: "/project-form", params: { id: project.id } })}
                last
              />
            </Group>
          </View>

          <SectionTitle>Staff on this project</SectionTitle>
          <View className="gap-item">
            {(data?.staff ?? []).length > 0 ? (
              <Group>
                {(data?.staff ?? []).map((member, i, all) => (
                  <Row
                    key={member.userId}
                    title={member.name ?? "Team member"}
                    trailing={
                      <Button variant="ghost" onPress={() => unassign(member.userId)}>
                        Remove
                      </Button>
                    }
                    last={i === all.length - 1}
                  />
                ))}
              </Group>
            ) : (
              <EmptyNote>Nobody is assigned yet. Staff only see the projects they are assigned to.</EmptyNote>
            )}
            <Picker
              label="Assign a team member"
              options={candidates}
              value=""
              onChange={assign}
              placeholder="Choose a team member"
              empty="Everyone on the team is already assigned. Invite staff under Team."
            />
          </View>
        </>
      ) : null}

      {admin || staff ? (
        <>
          <SectionTitle>Tasks</SectionTitle>
          <View className="gap-item">
            {data && data.tasks.length > 0 ? (
              <Group>
                {data.tasks.map((task, i, all) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    showProject={false}
                    last={i === all.length - 1}
                    onChange={(status) => changeTask(task, status)}
                  />
                ))}
              </Group>
            ) : (
              <EmptyNote>{admin ? "No tasks on this project yet." : "You have no tasks on this project."}</EmptyNote>
            )}
            {admin ? (
              <Button variant="tinted" onPress={() => router.push({ pathname: "/task-form", params: { projectId: project.id } })}>
                Add task
              </Button>
            ) : null}
          </View>
        </>
      ) : null}

      <SectionTitle>The journey</SectionTitle>
      <Group>
        {PROJECT_STAGES.map((name, index) => {
          const step = index + 1;
          const done = step < project.stage;
          const current = step === project.stage;
          return (
            <View
              key={name}
              accessible
              accessibilityLabel={`Step ${step}, ${name}, ${done ? "done" : current ? "current" : "to come"}`}
              className={cn("min-h-[48px] flex-row items-center gap-item px-inset", index < PROJECT_STAGES.length - 1 && "border-b-hairline border-border")}
            >
              <View className="w-[24px] items-center">
                {done ? (
                  <SymbolView {...symbolProps("checkmark")} size={16} tintColor={colors.primary} />
                ) : (
                  <Text variant="caption" className={cn(current && "font-title text-primary")}>
                    {String(step)}
                  </Text>
                )}
              </View>
              <Text className={cn("flex-1", current ? "font-title text-primary" : done ? "text-foreground" : "text-muted-foreground")}>{name}</Text>
            </View>
          );
        })}
      </Group>

      <SectionTitle>{staff ? "Progress reports" : "Updates"}</SectionTitle>
      <View className="mb-inset gap-item">
        <TextInput
          accessibilityLabel={staff ? "Progress report" : "Write an update"}
          placeholder={staff ? "What did you finish? What is next?" : customer ? "Write a message to the team" : "Write an update for the customer and team"}
          placeholderTextColor={colors.mutedForeground}
          value={note}
          onChangeText={setNote}
          maxLength={2000}
          multiline
          style={{ ...input, minHeight: 88, textAlignVertical: "top" }}
        />
        {problem ? (
          <Text accessibilityRole="alert" className="text-[15px] text-destructive">
            {problem}
          </Text>
        ) : null}
        <LineButton label={posting ? "Posting…" : staff ? "Post progress report" : "Post update"} onPress={post} disabled={posting} />
      </View>
    </View>
  ) : (
    <LoadState state={state} what="this project" />
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32 }}
        data={project ? (data?.updates ?? []) : []}
        keyExtractor={(item) => item.id}
        refreshing={state.loading && !!data}
        onRefresh={state.reload}
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <View className="mb-stack rounded-card bg-card p-inset">
            <Text variant="caption">
              {`${item.mine ? "You" : (item.authorName ?? (customer ? "BuildWeb Solutions" : "Project member"))} · ${new Date(item.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}`}
            </Text>
            <Text className="mt-inline">{item.body}</Text>
          </View>
        )}
        ListEmptyComponent={project ? <EmptyNote>No updates yet. Progress on this project is posted here.</EmptyNote> : undefined}
      />
    </KeyboardAvoidingView>
  );
}
