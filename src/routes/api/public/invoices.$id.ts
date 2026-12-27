import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { InvoiceSchema } from "@/lib/api-schemas/core";
import { apiHandlers, apiPatch } from "@/lib/api-route";
import { INVOICE_COLUMNS, requireAdmin, toInvoice } from "@/lib/data.server";

export const Route = createFileRoute("/api/public/invoices/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "setInvoiceCancelled",
        input: z.object({ id: z.uuid(), cancelled: z.boolean() }),
        output: InvoiceSchema,
        // Paid and part paid come from recorded payments; an admin only cancels or restores an invoice.
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          let status = "cancelled";
          if (!input.cancelled) {
            const { data: row, error: readError } = await supabase
              .from("invoices")
              .select("amount, payments(amount)")
              .eq("id", input.id)
              .single();
            if (readError) throw readError;
            const paid = row.payments.reduce((sum, p) => sum + Number(p.amount), 0);
            status = paid >= Number(row.amount) ? "paid" : paid > 0 ? "partial" : "unpaid";
          }
          const { data, error } = await supabase
            .from("invoices")
            .update({ status })
            .eq("id", input.id)
            .select(INVOICE_COLUMNS)
            .single();
          if (error) throw error;
          return toInvoice(data);
        },
      }),
    ),
  },
});
