import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { ManagedPortfolioItemSchema } from "@/lib/api-schemas/core";
import { apiHandlers, apiPatch } from "@/lib/api-route";
import { requireAdmin, toManagedPortfolio } from "@/lib/data.server";

export const Route = createFileRoute("/api/public/portfolio/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updatePortfolioItem",
        input: z.object({ id: z.uuid(), ...{
  title: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500),
  url: z.url().max(500),
  hidden: z.boolean(),
} }),
        output: ManagedPortfolioItemSchema,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const { data, error } = await supabase
            .from("portfolio")
            .update({
              title: input.title,
              category: input.category,
              description: input.description || null,
              url: input.url,
              hidden: input.hidden,
            })
            .eq("id", input.id)
            .select("id, title, category, description, url, image_key, hidden, sort_order")
            .single();
          if (error) throw error;
          return toManagedPortfolio(data);
        },
      }),
    ),
  },
});
