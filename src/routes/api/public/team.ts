import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { InvitationSchema, TeamMemberSchema } from "@/lib/api-schemas/core";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { listTeam, requireAdmin } from "@/lib/data.server";

export const Route = createFileRoute("/api/public/team")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listTeam",
        output: z.object({ team: z.array(TeamMemberSchema), invitations: z.array(InvitationSchema) }),
        handler: async ({ supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const [team, invitations] = await Promise.all([
            listTeam(supabase),
            supabase
              .from("invitations")
              .select("id, email, role")
              .is("used_at", null)
              .order("created_at", { ascending: false })
              .order("id")
              .limit(200),
          ]);
          if (invitations.error) throw invitations.error;
          return { team, invitations: invitations.data };
        },
      }),
      apiPost({
        name: "inviteTeamMember",
        input: z.object({ email: z.email().max(255), role: z.enum(["admin", "staff"]) }),
        output: InvitationSchema,
        handler: async ({ input, supabase, userId }) => {
          const role = await requireAdmin(supabase, userId);
          if (input.role === "admin" && role !== "super_admin") throw apiError(403, "Only the super admin can add admins");
          const email = input.email.toLowerCase();
          const existing = await supabase.from("invitations").select("id").eq("email", email).is("used_at", null).limit(1);
          if (existing.error) throw existing.error;
          if (existing.data.length > 0) throw apiError(409, "This person already has a pending invitation");
          const { data, error } = await supabase
            .from("invitations")
            .insert({ email, role: input.role })
            .select("id, email, role")
            .single();
          if (error) throw error;
          return data;
        },
      }),
    ),
  },
});
