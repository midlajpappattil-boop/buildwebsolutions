import { router } from "expo-router";
import { FlatList, Pressable, View } from "react-native";

import { LineButton, LoadState, useTabScreenPadding } from "@/components/app/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { type ListProjectsOutput, listProjects } from "@/lib/api.gen";
import { day } from "@/lib/format";
import { isAdmin, useMe } from "@/lib/me";
import { PROJECT_STAGES, stageName, stageProgress } from "@/lib/stages";
import { line } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

type Project = ListProjectsOutput["projects"][number];

function ProjectRow({ project }: { project: Project }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${project.title}, step ${project.stage} of ${PROJECT_STAGES.length}`}
      onPress={() => router.push({ pathname: "/project/[id]", params: { id: project.id } })}
      className="mb-item rounded-card bg-card p-inset active:bg-secondary"
    >
      <Text className="font-title" numberOfLines={2}>
        {project.title}
      </Text>
      <Text variant="caption" numberOfLines={1}>
        {[project.customerName, project.category, project.deadline ? `Due ${day(project.deadline)}` : null].filter(Boolean).join(" · ") ||
          "Project"}
      </Text>
      <View className="mt-item h-[4px] overflow-hidden rounded-full bg-muted">
        <View style={{ width: `${stageProgress(project.stage) * 100}%`, height: 4, backgroundColor: line.cyan }} />
      </View>
      <Text variant="caption" className="mt-stack text-foreground">
        Step {project.stage} of {PROJECT_STAGES.length} · {stageName(project.stage)}
      </Text>
    </Pressable>
  );
}

export default function Projects() {
  const padding = useTabScreenPadding();
  const projects = useApi(listProjects);
  const me = useMe();
  const admin = isAdmin(me?.role);
  const staff = me?.role === "staff";
  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, ...padding }}
      data={projects.data?.projects ?? []}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <ProjectRow project={item} />}
      refreshing={projects.loading && !!projects.data}
      onRefresh={projects.reload}
      ListHeaderComponent={
        <View className="mb-group mt-inset gap-inset">
          <Text accessibilityRole="header" variant="title">
            Projects
          </Text>
          {admin ? <LineButton label="New project" onPress={() => router.push("/project-form")} /> : null}
        </View>
      }
      ListEmptyComponent={
        projects.data ? (
          <View className="gap-item rounded-card bg-card p-inset">
            <Text className="font-title">No projects yet</Text>
            <Text className="text-muted-foreground">
              {admin
                ? "Create a project for a customer. It appears in that customer's app as soon as it is saved."
                : staff
                  ? "Projects you are assigned to show here, with their tasks and deadlines."
                  : "Your website project shows here once BuildWeb Solutions sets it up, with every step from design to launch."}
            </Text>
            {admin ? null : (
              <Button variant="tinted" onPress={() => router.push("/work")}>
                See our work
              </Button>
            )}
          </View>
        ) : (
          <LoadState state={projects} what="your projects" />
        )
      }
    />
  );
}
