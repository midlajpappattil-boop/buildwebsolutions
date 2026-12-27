import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { InvoiceSchema } from "@/lib/api-schemas/core";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { getRole, INVOICE_COLUMNS, listInvoices, requireAdmin, toInvoice } from "@/lib/data.server";
import { canSeeFinance } from "@/lib/roles";

export const Route = createFileRoute("/api/public/invoices")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listInvoices",
        output: z.object({ invoices: z.array(InvoiceSchema) }),
        handler: async ({ supabase, userId }) => {
          if (!canSeeFinance(await getRole(supabase, userId))) throw apiError(403, "Staff cannot see invoices");
          return { invoices: await listInvoices(supabase) };
        },
      }),
      apiPost({
        name: "createInvoice",
        input: z.object({
          customerId: z.uuid(),
          projectId: z.union([z.literal(""), z.uuid()]),
          amount: z.number().positive().max(1_000_000_000),
          dueOn: z.union([z.literal(""), z.iso.date()]),
          notes: z.string().trim().max(2000),
        }),
        output: InvoiceSchema,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const year = new Date().getFullYear();
          const { count, error: countError } = await supabase
            .from("invoices")
            .select("id", { count: "exact", head: true })
            .like("number", `INV-${year}-%`);
          if (countError) throw countError;
          const { data, error } = await supabase
            .from("invoices")
            .insert({
              customer_id: input.customerId,
              project_id: input.projectId || null,
              number: `INV-${year}-${String((count ?? 0) + 1).padStart(4, "0")}`,
              amount: input.amount,
              due_on: input.dueOn || null,
              notes: input.notes || null,
            })
            .select(INVOICE_COLUMNS)
            .single();
          if (error) throw error;
          return toInvoice(data);
        },
      }),
    ),
  },
});
