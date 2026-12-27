import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { InvoiceSchema } from "@/lib/api-schemas/core";
import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { getRole, listInvoices } from "@/lib/data.server";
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
    ),
  },
});
