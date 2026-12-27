import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { ReportSchema } from "@/lib/api-schemas/core";
import { apiGet, apiHandlers } from "@/lib/api-route";
import { getReport, requireAdmin } from "@/lib/data.server";

export const Route = createFileRoute("/api/public/reports")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getReport",
        output: z.object({ report: ReportSchema }),
        handler: async ({ supabase, userId }) => {
          await requireAdmin(supabase, userId);
          return { report: await getReport(supabase) };
        },
      }),
    ),
  },
});
