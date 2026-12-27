import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { CustomerSchema } from "@/lib/api-schemas/core";
import { apiError, apiHandlers, apiPatch } from "@/lib/api-route";
import { CUSTOMER_COLUMNS, requireAdmin, toCustomer } from "@/lib/data.server";

export const Route = createFileRoute("/api/public/customers/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updateCustomer",
        input: z.object({
          id: z.uuid(),
          name: z.string().trim().min(2).max(120),
          email: z.union([z.literal(""), z.email().max(255)]),
          phone: z.string().trim().max(30),
          businessType: z.string().trim().max(100),
          notes: z.string().trim().max(2000),
        }),
        output: CustomerSchema,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const email = input.email ? input.email.toLowerCase() : null;
          const { data: before, error: readError } = await supabase
            .from("customers")
            .select("email, user_id")
            .eq("id", input.id)
            .maybeSingle();
          if (readError) throw readError;
          if (!before) throw apiError(404, "Customer not found");
          const { data, error } = await supabase
            .from("customers")
            .update({
              name: input.name,
              email,
              phone: input.phone || null,
              business_type: input.businessType || null,
              notes: input.notes || null,
              // A changed address belongs to someone else: the old account must not keep this customer's records.
              ...(before.email !== email && before.email !== null ? { user_id: null } : {}),
            })
            .eq("id", input.id)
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
