import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { ProjectSchema } from "@/lib/api-schemas/core";
import { apiGet, apiHandlers } from "@/lib/api-route";
import { listProjects } from "@/lib/data.server";

export const Route = createFileRoute("/api/public/projects")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listProjects",
        output: z.object({ projects: z.array(ProjectSchema) }),
        handler: async ({ supabase }) => ({ projects: await listProjects(supabase) }),
      }),
    ),
  },
});
