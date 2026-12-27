import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { TaskSchema, TaskStatusSchema } from "@/lib/api-schemas/core";
import { apiHandlers, apiPatch } from "@/lib/api-route";
import { namesFor, TASK_COLUMNS, toTask } from "@/lib/data.server";

export const Route = createFileRoute("/api/public/tasks/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updateTaskStatus",
        input: z.object({ id: z.uuid(), status: TaskStatusSchema }),
        output: TaskSchema,
        // Only the status changes here; the database lets staff touch only tasks assigned to them.
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("tasks")
            .update({ status: input.status, updated_at: new Date().toISOString() })
            .eq("id", input.id)
            .select(TASK_COLUMNS)
            .single();
          if (error) throw error;
          return toTask(data, await namesFor(supabase, [data.assigned_to]));
        },
      }),
    ),
  },
});
