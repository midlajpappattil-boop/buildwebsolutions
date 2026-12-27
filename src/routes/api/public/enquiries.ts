import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { EnquirySchema } from "@/lib/api-schemas/core";
import { apiGet, apiHandlers } from "@/lib/api-route";
import { listEnquiries, requireAdmin } from "@/lib/data.server";

export const Route = createFileRoute("/api/public/enquiries")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listEnquiries",
        output: z.object({ enquiries: z.array(EnquirySchema) }),
        handler: async ({ supabase, userId }) => {
          await requireAdmin(supabase, userId);
          return { enquiries: await listEnquiries(supabase) };
        },
      }),
    ),
  },
});
