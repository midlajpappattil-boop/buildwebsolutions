import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { CustomerSchema } from "@/lib/api-schemas/core";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { CUSTOMER_COLUMNS, listCustomers, requireAdmin, toCustomer } from "@/lib/data.server";

const CustomerInput = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.union([z.literal(""), z.email().max(255)]),
  phone: z.string().trim().max(30),
  businessType: z.string().trim().max(100),
  notes: z.string().trim().max(2000),
});

export const Route = createFileRoute("/api/public/customers")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listCustomers",
        output: z.object({ customers: z.array(CustomerSchema) }),
        handler: async ({ supabase, userId }) => {
          await requireAdmin(supabase, userId);
          return { customers: await listCustomers(supabase) };
        },
      }),
      apiPost({
        name: "createCustomer",
        input: CustomerInput,
        output: CustomerSchema,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const { data, error } = await supabase
            .from("customers")
            .insert({
              name: input.name,
              email: input.email ? input.email.toLowerCase() : null,
              phone: input.phone || null,
              business_type: input.businessType || null,
              notes: input.notes || null,
            })
            .select(CUSTOMER_COLUMNS)
            .single();
          if (error?.code === "23505") throw apiError(409, "A customer with this email already exists");
          if (error) throw error;
          return toCustomer(data);
        },
      }),
    ),
  },
});
