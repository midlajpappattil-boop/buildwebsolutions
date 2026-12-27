import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { TicketKindSchema, TicketSchema } from "@/lib/api-schemas/core";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { getRole, listTickets, TICKET_COLUMNS, toTicket } from "@/lib/data.server";

export const Route = createFileRoute("/api/public/tickets")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listTickets",
        output: z.object({ tickets: z.array(TicketSchema) }),
        handler: async ({ supabase, userId }) => {
          if ((await getRole(supabase, userId)) === "staff") return { tickets: [] };
          return { tickets: await listTickets(supabase) };
        },
      }),
      apiPost({
        name: "createTicket",
        input: z.object({
          subject: z.string().trim().min(3).max(120),
          message: z.string().trim().min(5).max(2000),
          kind: TicketKindSchema,
          projectId: z.uuid().optional(),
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
          if (input.projectId) {
            // Only one of this customer's own projects can be named.
            const own = await supabase
              .from("projects")
              .select("id")
              .eq("id", input.projectId)
              .eq("customer_id", customer.id)
              .maybeSingle();
            if (own.error) throw own.error;
            if (!own.data) throw apiError(400, "That project is not on your account");
          }
          const { data, error } = await supabase
            .from("support_tickets")
            .insert({
              subject: input.subject,
              message: input.message,
              kind: input.kind,
              project_id: input.projectId ?? null,
              customer_id: customer.id,
              created_by: userId,
            })
            .select(TICKET_COLUMNS)
            .single();
          if (error) throw error;
          return toTicket(data);
        },
      }),
    ),
  },
});
