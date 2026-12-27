import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { StaffRefSchema } from "@/lib/api-schemas/core";
import { apiDelete, apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { listProjectStaff, requireAdmin } from "@/lib/data.server";

const Output = z.object({ staff: z.array(StaffRefSchema) });

export const Route = createFileRoute("/api/public/projects/$id/staff")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "assignProjectStaff",
        input: z.object({ id: z.uuid(), userId: z.uuid() }),
        output: Output,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const member = await supabase.from("user_roles").select("role").eq("user_id", input.userId).limit(1);
          if (member.error) throw member.error;
          if (member.data.length === 0) throw apiError(400, "Only team members can be assigned to a project");
          const { error } = await supabase
            .from("project_staff")
            .upsert({ project_id: input.id, user_id: input.userId }, { onConflict: "project_id,user_id", ignoreDuplicates: true });
          if (error) throw error;
          return { staff: await listProjectStaff(supabase, input.id) };
        },
      }),
      apiDelete({
        name: "removeProjectStaff",
        input: z.object({ id: z.uuid(), userId: z.uuid() }),
        output: Output,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const { error } = await supabase.from("project_staff").delete().eq("project_id", input.id).eq("user_id", input.userId);
          if (error) throw error;
          return { staff: await listProjectStaff(supabase, input.id) };
        },
      }),
    ),
  },
});
