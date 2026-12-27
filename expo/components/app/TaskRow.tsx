import { useState } from "react";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { day } from "@/lib/format";
import { TASK_STATUS_LABEL } from "@/lib/stages";
import { cn } from "@/lib/utils";

import { Chips } from "./form";

export const TASK_STATUSES = ["pending", "in_progress", "under_review", "completed"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

type TaskLike = {
  title: string;
  projectTitle?: string | null | undefined;
  dueDate: string | null;
  assigneeName?: string | null | undefined;
  status: TaskStatus | "__unknown__";
};

/** A task: tapping it opens the four statuses. Without onChange it only shows. */
export function TaskRow({
  task,
  last,
  onChange,
  showProject = true,
}: {
  task: TaskLike;
  last: boolean;
  onChange?: ((status: TaskStatus) => void) | undefined;
  showProject?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const detail = [showProject ? task.projectTitle : null, task.assigneeName, task.dueDate ? `Due ${day(task.dueDate)}` : null]
    .filter(Boolean)
    .join(" · ");
  return (
    <View className={cn(!last && "border-b-hairline border-border")}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${task.title}, ${TASK_STATUS_LABEL[task.status]}${onChange ? ". Change status" : ""}`}
        disabled={!onChange}
        onPress={() => setOpen((v) => !v)}
        className="min-h-[56px] flex-row items-center gap-item px-inset py-item active:bg-secondary"
      >
        <View className="flex-1">
          <Text className="font-medium" numberOfLines={2}>
            {task.title}
          </Text>
          <Text variant="caption" numberOfLines={1}>
            {detail || "Task"}
          </Text>
        </View>
        <Text variant="caption" className="font-medium text-primary">
          {TASK_STATUS_LABEL[task.status]}
        </Text>
      </Pressable>
      {open && onChange ? (
        <View className="px-inset pb-item">
          <Chips
            options={TASK_STATUSES.map((status) => ({ label: TASK_STATUS_LABEL[status], value: status }))}
            value={task.status === "__unknown__" ? null : task.status}
            onChange={(status) => {
              setOpen(false);
              if (status !== task.status) onChange(status);
            }}
          />
        </View>
      ) : null}
    </View>
  );
}
