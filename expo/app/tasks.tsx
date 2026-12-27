import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyNote, LoadState } from "@/components/app/parts";
import { TaskRow, type TaskStatus } from "@/components/app/TaskRow";
import { SegmentedControl } from "@/components/native";
import { useToast } from "@/components/ui/Toast";
import { type ListTasksOutput, listTasks, updateTaskStatus } from "@/lib/api.gen";
import { tick } from "@/lib/haptics";
import { useApi } from "@/lib/use-api";

type Task = ListTasksOutput["tasks"][number];

export default function Tasks() {
  const params = useLocalSearchParams<{ show?: string }>();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [show, setShow] = useState<"open" | "done">(params.show === "done" ? "done" : "open");
  const state = useApi(() => listTasks({ show }));
  const { reload } = state;

  useEffect(() => {
    reload();
  }, [show, reload]);

  function change(task: Task, status: TaskStatus) {
    const before = state.data;
    if (!before) return;
    tick();
    const leaves = (status === "completed") !== (show === "done");
    state.setData({
      tasks: leaves ? before.tasks.filter((t) => t.id !== task.id) : before.tasks.map((t) => (t.id === task.id ? { ...t, status } : t)),
    });
    updateTaskStatus({ id: task.id, status })
      .then(() => toast.show({ message: status === "completed" ? "Task completed. It is now in work history." : "Task updated." }))
      .catch(() => {
        state.setData(before);
        toast.show({ message: "The task could not be updated." });
      });
  }

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32 }}
      data={state.data?.tasks ?? []}
      keyExtractor={(item) => item.id}
      refreshing={state.loading && !!state.data}
      onRefresh={state.reload}
      renderItem={({ item }) => (
        <View className="mb-stack overflow-hidden rounded-card bg-card">
          <TaskRow task={item} last onChange={(status) => change(item, status)} />
        </View>
      )}
      ListHeaderComponent={
        <View className="mb-inset">
          <SegmentedControl
            options={[
              { label: "Open", value: "open" },
              { label: "Work history", value: "done" },
            ]}
            value={show}
            onChange={setShow}
          />
        </View>
      }
      ListEmptyComponent={
        state.data ? (
          <EmptyNote>
            {show === "open"
              ? "No open tasks. Admins add tasks from a project's page."
              : "No completed tasks yet. Tasks marked Completed are kept here."}
          </EmptyNote>
        ) : (
          <LoadState state={state} what="the tasks" />
        )
      }
    />
  );
}
