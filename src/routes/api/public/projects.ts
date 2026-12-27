import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { ProjectSchema } from "@/lib/api-schemas/core";
import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { listProjects, PROJECT_COLUMNS, requireAdmin, toProject } from "@/lib/data.server";

const url = z.union([z.literal(""), z.url().max(500)]);
const day = z.union([z.literal(""), z.iso.date()]);

export const Route = createFileRoute("/api/public/projects")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listProjects",
        output: z.object({ projects: z.array(ProjectSchema) }),
        handler: async ({ supabase }) => ({ projects: await listProjects(supabase) }),
      }),
      apiPost({
        name: "createProject",
        input: z.object({
          customerId: z.uuid(),
          title: z.string().trim().min(2).max(150),
          category: z.string().trim().max(100),
          description: z.string().trim().max(2000),
          deadline: day,
          previewUrl: url,
          liveUrl: url,
        }),
        output: ProjectSchema,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const { data, error } = await supabase
            .from("projects")
            .insert({
              customer_id: input.customerId,
              title: input.title,
              category: input.category || null,
              description: input.description || null,
              deadline: input.deadline || null,
              preview_url: input.previewUrl || null,
              live_url: input.liveUrl || null,
              // A project record starts at step 7, "Project created".
              stage: 7,
            })
            .select(PROJECT_COLUMNS)
            .single();
          if (error) throw error;
          return toProject(data);
        },
      }),
    ),
  },
});
