import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { TicketKindSchema, TicketSchema } from "@/lib/api-schemas/core";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { listTickets, toTicket } from "@/lib/data.server";

export const Route = createFileRoute("/api/public/tickets")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listTickets",
        output: z.object({ tickets: z.array(TicketSchema) }),
        handler: async ({ supabase }) => ({ tickets: await listTickets(supabase) }),
      }),
      apiPost({
        name: "createTicket",
        input: z.object({
          subject: z.string().trim().min(3).max(120),
          message: z.string().trim().min(5).max(2000),
          kind: TicketKindSchema,
        }),
        output: TicketSchema,
        handler: async ({ input, supabase, userId }) => {
          const { data: customer, error: customerError } = await supabase
            .from("customers")
            .select("id")
            .eq("user_id", userId)
            .maybeSingle();
          if (customerError) throw customerError;
          if (!customer) throw apiError(403, "Your account is not linked to a customer record yet");
          const { data, error } = await supabase
            .from("support_tickets")
            .insert({ ...input, customer_id: customer.id, created_by: userId })
            .select("id, subject, message, kind, status, created_at")
            .single();
          if (error) throw error;
          return toTicket(data);
        },
      }),
    ),
  },
});
