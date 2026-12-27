import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { ManagedPortfolioItemSchema, PortfolioItemSchema } from "@/lib/api-schemas/core";
import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { listPortfolio, requireAdmin, toManagedPortfolio } from "@/lib/data.server";

export const Route = createFileRoute("/api/public/portfolio")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listPortfolio",
        public: true,
        output: z.object({ items: z.array(PortfolioItemSchema) }),
        handler: async ({ supabase }) => ({ items: await listPortfolio(supabase) }),
      }),
      apiPost({
        name: "createPortfolioItem",
        input: z.object({
  title: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500),
  url: z.url().max(500),
  hidden: z.boolean(),
}),
        output: ManagedPortfolioItemSchema,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const last = await supabase.from("portfolio").select("sort_order").order("sort_order", { ascending: false }).limit(1);
          if (last.error) throw last.error;
          const { data, error } = await supabase
            .from("portfolio")
            .insert({
              title: input.title,
              category: input.category,
              description: input.description || null,
              url: input.url,
              hidden: input.hidden,
              sort_order: (last.data[0]?.sort_order ?? 0) + 1,
            })
            .select("id, title, category, description, url, image_key, hidden, sort_order")
            .single();
          if (error) throw error;
          return toManagedPortfolio(data);
        },
      }),
    ),
  },
});
