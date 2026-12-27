import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { ProjectSchema, ProjectStatusSchema, ProjectUpdateSchema, RoleSchema, StaffRefSchema, TaskSchema } from "@/lib/api-schemas/core";
import { apiError, apiGet, apiHandlers, apiPatch } from "@/lib/api-route";
import {
  getProject,
  getRole,
  listProjectStaff,
  listProjectUpdates,
  listTasks,
  PROJECT_COLUMNS,
  requireAdmin,
  toProject,
} from "@/lib/data.server";
import { isAdminRole, PROJECT_STAGES } from "@/lib/roles";

const url = z.union([z.literal(""), z.url().max(500)]);
const day = z.union([z.literal(""), z.iso.date()]);

export const Route = createFileRoute("/api/public/projects/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getProject",
        input: z.object({ id: z.uuid() }),
        output: z.object({
          project: ProjectSchema,
          tasks: z.array(TaskSchema),
          role: RoleSchema.optional(),
          staff: z.array(StaffRefSchema).optional(),
          updates: z.array(ProjectUpdateSchema).optional(),
        }),
        handler: async ({ input, supabase, userId }) => {
          const [project, role] = await Promise.all([getProject(supabase, input.id), getRole(supabase, userId)]);
          if (!project) throw apiError(404, "Project not found");
          const [tasks, staff, updates] = await Promise.all([
            role === "customer" ? [] : listTasks(supabase, { projectId: input.id }),
            isAdminRole(role) ? listProjectStaff(supabase, input.id) : [],
            listProjectUpdates(supabase, input.id, userId),
          ]);
          return { project, tasks, role, staff, updates };
        },
      }),
      apiPatch({
        name: "updateProject",
        input: z.object({
          id: z.uuid(),
          title: z.string().trim().min(2).max(150).optional(),
          category: z.string().trim().max(100).optional(),
          description: z.string().trim().max(2000).optional(),
          deadline: day.optional(),
          previewUrl: url.optional(),
          liveUrl: url.optional(),
          stage: z.number().int().min(1).max(PROJECT_STAGES.length).optional(),
          status: ProjectStatusSchema.optional(),
          customerId: z.uuid().optional(),
        }),
        output: ProjectSchema,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const blank = (value: string | undefined) => (value === undefined ? undefined : value || null);
          const changes = {
            title: input.title,
            category: blank(input.category),
            description: blank(input.description),
            deadline: blank(input.deadline),
            preview_url: blank(input.previewUrl),
            live_url: blank(input.liveUrl),
            stage: input.stage,
            // Reaching "Website launch" completes the project unless the admin says otherwise.
            status: input.status ?? (input.stage === undefined ? undefined : input.stage >= 13 ? "completed" : "active"),
            customer_id: input.customerId,
          };
          const { data, error } = await supabase
            .from("projects")
            .update({
              ...Object.fromEntries(Object.entries(changes).filter(([, value]) => value !== undefined)),
              updated_at: new Date().toISOString(),
            })
            .eq("id", input.id)
            .select(PROJECT_COLUMNS)
            .single();
          if (error) throw error;
          return toProject(data);
        },
      }),
    ),
  },
});
