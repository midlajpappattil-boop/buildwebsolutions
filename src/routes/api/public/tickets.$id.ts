import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { TicketSchema, TicketStatusSchema } from "@/lib/api-schemas/core";
import { apiHandlers, apiPatch } from "@/lib/api-route";
import { requireAdmin, TICKET_COLUMNS, toTicket } from "@/lib/data.server";

export const Route = createFileRoute("/api/public/tickets/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updateTicketStatus",
        input: z.object({ id: z.uuid(), status: TicketStatusSchema }),
        output: TicketSchema,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const { data, error } = await supabase
            .from("support_tickets")
            .update({ status: input.status })
            .eq("id", input.id)
            .select(TICKET_COLUMNS)
            .single();
          if (error) throw error;
          return toTicket(data);
        },
      }),
    ),
  },
});
