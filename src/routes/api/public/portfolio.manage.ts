import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { ManagedPortfolioItemSchema } from "@/lib/api-schemas/core";
import { apiGet, apiHandlers } from "@/lib/api-route";
import { listManagedPortfolio, requireAdmin } from "@/lib/data.server";

export const Route = createFileRoute("/api/public/portfolio/manage")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listManagedPortfolio",
        output: z.object({ items: z.array(ManagedPortfolioItemSchema) }),
        handler: async ({ supabase, userId }) => {
          await requireAdmin(supabase, userId);
          return { items: await listManagedPortfolio(supabase) };
        },
      }),
    ),
  },
});
