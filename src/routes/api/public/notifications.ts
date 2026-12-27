import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { NotificationSchema } from "@/lib/api-schemas/core";
import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { listNotifications } from "@/lib/data.server";

const Output = z.object({ notifications: z.array(NotificationSchema) });

export const Route = createFileRoute("/api/public/notifications")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listNotifications",
        output: Output,
        handler: async ({ supabase, userId }) => ({ notifications: await listNotifications(supabase, userId) }),
      }),
      apiPost({
        name: "markNotificationsRead",
        // Without an id, every unread notification of this person is marked read.
        input: z.object({ id: z.uuid().optional() }),
        output: Output,
        handler: async ({ input, supabase, userId }) => {
          let query = supabase
            .from("notifications")
            .update({ read_at: new Date().toISOString() })
            .eq("user_id", userId)
            .is("read_at", null);
          if (input.id) query = query.eq("id", input.id);
          const { error } = await query;
          if (error) throw error;
          return { notifications: await listNotifications(supabase, userId) };
        },
      }),
    ),
  },
});
