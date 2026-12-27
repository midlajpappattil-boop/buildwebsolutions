import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { ensureAccountForRequest } from "@/lib/account.server";
import { EnquirySchema, ProjectSchema, RoleSchema, StatsSchema, TaskSchema } from "@/lib/api-schemas/core";
import { apiGet, apiHandlers } from "@/lib/api-route";
import { countUnread, getRole, getStats, listEnquiries, listProjects, listTasks } from "@/lib/data.server";
import { isAdminRole } from "@/lib/roles";

export const Route = createFileRoute("/api/public/home")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getHome",
        output: z.object({
          role: RoleSchema,
          stats: StatsSchema,
          projects: z.array(ProjectSchema),
          tasks: z.array(TaskSchema),
          enquiries: z.array(EnquirySchema),
          unreadNotifications: z.number().int().optional(),
        }),
        handler: async ({ supabase, userId, request }) => {
          await ensureAccountForRequest(request, userId);
          const role = await getRole(supabase, userId);
          const [stats, projects, tasks, enquiries, unreadNotifications] = await Promise.all([
            getStats(supabase),
            listProjects(supabase, { activeOnly: true, limit: 5 }),
            role === "customer" ? [] : listTasks(supabase, { openOnly: true, limit: 20 }),
            isAdminRole(role) ? listEnquiries(supabase, { newOnly: true, limit: 10 }) : [],
            countUnread(supabase, userId),
          ]);
          return { role, stats, projects, tasks, enquiries, unreadNotifications };
        },
      }),
    ),
  },
});
