import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { TaskSchema } from "@/lib/api-schemas/core";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { getRole, listTasks, namesFor, requireAdmin, TASK_COLUMNS, toTask } from "@/lib/data.server";

export const Route = createFileRoute("/api/public/tasks")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listTasks",
        input: z.object({ show: z.enum(["open", "done"]) }),
        output: z.object({ tasks: z.array(TaskSchema) }),
        // Staff get the tasks assigned to them and admins every task; the database decides.
        handler: async ({ input, supabase, userId }) => {
          if ((await getRole(supabase, userId)) === "customer") return { tasks: [] };
          return { tasks: await listTasks(supabase, input.show === "done" ? { doneOnly: true } : { openOnly: true }) };
        },
      }),
      apiPost({
        name: "createTask",
        input: z.object({
          projectId: z.uuid(),
          title: z.string().trim().min(2).max(150),
          description: z.string().trim().max(2000),
          assignedTo: z.union([z.literal(""), z.uuid()]),
          dueDate: z.union([z.literal(""), z.iso.date()]),
        }),
        output: TaskSchema,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          if (input.assignedTo) {
            const member = await supabase.from("user_roles").select("role").eq("user_id", input.assignedTo).limit(1);
            if (member.error) throw member.error;
            if (member.data.length === 0) throw apiError(400, "Tasks can only be given to team members");
          }
          const { data, error } = await supabase
            .from("tasks")
            .insert({
              project_id: input.projectId,
              title: input.title,
              description: input.description || null,
              assigned_to: input.assignedTo || null,
              due_date: input.dueDate || null,
            })
            .select(TASK_COLUMNS)
            .single();
          if (error) throw error;
          if (input.assignedTo) {
            // Being given a task on a project also puts that person on the project.
            const { error: staffError } = await supabase
              .from("project_staff")
              .upsert(
                { project_id: input.projectId, user_id: input.assignedTo },
                { onConflict: "project_id,user_id", ignoreDuplicates: true },
              );
            if (staffError) throw staffError;
          }
          return toTask(data, await namesFor(supabase, [data.assigned_to]));
        },
      }),
    ),
  },
});
