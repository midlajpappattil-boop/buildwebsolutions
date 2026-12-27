import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { ProjectUpdateSchema } from "@/lib/api-schemas/core";
import { apiHandlers, apiPost } from "@/lib/api-route";
import { listProjectUpdates } from "@/lib/data.server";

export const Route = createFileRoute("/api/public/projects/$id/updates")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "addProjectUpdate",
        input: z.object({ id: z.uuid(), body: z.string().trim().min(3).max(2000) }),
        output: z.object({ updates: z.array(ProjectUpdateSchema) }),
        // The database only accepts an update from an admin or someone on this project.
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase
            .from("project_comments")
            .insert({ project_id: input.id, author_id: userId, body: input.body });
          if (error) throw error;
          return { updates: await listProjectUpdates(supabase, input.id, userId) };
        },
      }),
    ),
  },
});
