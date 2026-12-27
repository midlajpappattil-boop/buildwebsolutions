import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { InvoiceSchema, PaymentSchema } from "@/lib/api-schemas/core";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { getRole, INVOICE_COLUMNS, listPayments, requireAdmin, toInvoice } from "@/lib/data.server";
import { canSeeFinance } from "@/lib/roles";

export const Route = createFileRoute("/api/public/payments")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listPayments",
        output: z.object({ payments: z.array(PaymentSchema) }),
        handler: async ({ supabase, userId }) => {
          if (!canSeeFinance(await getRole(supabase, userId))) throw apiError(403, "Staff cannot see payments");
          return { payments: await listPayments(supabase) };
        },
      }),
      apiPost({
        name: "recordPayment",
        input: z.object({
          invoiceId: z.uuid(),
          amount: z.number().positive().max(1_000_000_000),
          method: z.string().trim().max(60),
          note: z.string().trim().max(500),
        }),
        output: z.object({ invoice: InvoiceSchema }),
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const { data: invoice, error: invoiceError } = await supabase
            .from("invoices")
            .select("customer_id, status")
            .eq("id", input.invoiceId)
            .maybeSingle();
          if (invoiceError) throw invoiceError;
          if (!invoice) throw apiError(404, "Invoice not found");
          if (invoice.status === "cancelled") throw apiError(400, "This invoice is cancelled");
          const { error } = await supabase.from("payments").insert({
            invoice_id: input.invoiceId,
            customer_id: invoice.customer_id,
            amount: input.amount,
            method: input.method || null,
            note: input.note || null,
          });
          if (error) throw error;
          // The database marks the invoice part paid or paid as the payment lands.
          const { data, error: readError } = await supabase
            .from("invoices")
            .select(INVOICE_COLUMNS)
            .eq("id", input.invoiceId)
            .single();
          if (readError) throw readError;
          return { invoice: toInvoice(data) };
        },
      }),
    ),
  },
});
