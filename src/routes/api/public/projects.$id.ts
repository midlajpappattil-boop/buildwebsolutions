import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { ProjectSchema, TaskSchema } from "@/lib/api-schemas/core";
import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { getProject, getRole, listTasks } from "@/lib/data.server";

export const Route = createFileRoute("/api/public/projects/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getProject",
        input: z.object({ id: z.uuid() }),
        output: z.object({ project: ProjectSchema, tasks: z.array(TaskSchema) }),
        handler: async ({ input, supabase, userId }) => {
          const [project, role] = await Promise.all([getProject(supabase, input.id), getRole(supabase, userId)]);
          if (!project) throw apiError(404, "Project not found");
          const tasks = role === "customer" ? [] : await listTasks(supabase, { projectId: input.id });
          return { project, tasks };
        },
      }),
    ),
  },
});
