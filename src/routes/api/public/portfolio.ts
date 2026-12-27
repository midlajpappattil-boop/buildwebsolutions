import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { PortfolioItemSchema } from "@/lib/api-schemas/core";
import { apiGet, apiHandlers } from "@/lib/api-route";
import { listPortfolio } from "@/lib/data.server";

export const Route = createFileRoute("/api/public/portfolio")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listPortfolio",
        public: true,
        output: z.object({ items: z.array(PortfolioItemSchema) }),
        handler: async ({ supabase }) => ({ items: await listPortfolio(supabase) }),
      }),
    ),
  },
});
