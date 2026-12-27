import { useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Linking, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { JourneyLine } from "@/components/app/JourneyLine";
import { Group, LoadState, Row, SectionTitle } from "@/components/app/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { getProject } from "@/lib/api.gen";
import { PROJECT_STAGES, stageName, TASK_STATUS_LABEL } from "@/lib/stages";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";

export default function ProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const state = useApi(() => getProject({ id }));
  const project = state.data?.project;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32 }}
    >
      <LoadState state={state} what="this project" />
      {project ? (
        <>
          <Text variant="caption">{[project.customerName, project.category].filter(Boolean).join(" · ") || "Project"}</Text>
          <Text accessibilityRole="header" variant="title">
            {project.title}
          </Text>
          <Text className="mt-group font-title text-[34px] leading-[40px]">{stageName(project.stage)}</Text>
          <Text className="mt-inline text-muted-foreground">
            Step {project.stage} of {PROJECT_STAGES.length}
            {project.deadline ? ` · Due ${project.deadline}` : ""}
          </Text>
          <View className="mt-inset">
            <JourneyLine stage={project.stage} />
          </View>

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

          {state.data && state.data.tasks.length > 0 ? (
            <>
              <SectionTitle>Tasks</SectionTitle>
              <Group>
                {state.data.tasks.map((task, i, all) => (
                  <Row
                    key={task.id}
                    title={task.title}
                    detail={task.dueDate ? `Due ${task.dueDate}` : undefined}
                    trailing={<Text variant="caption">{TASK_STATUS_LABEL[task.status]}</Text>}
                    last={i === all.length - 1}
                  />
                ))}
              </Group>
            </>
          ) : null}
        </>
      ) : null}
    </ScrollView>
  );
}
