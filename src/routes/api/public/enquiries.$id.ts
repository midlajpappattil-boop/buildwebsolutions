import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { EnquirySchema, EnquiryStatusSchema } from "@/lib/api-schemas/core";
import { apiHandlers, apiPatch } from "@/lib/api-route";
import { toEnquiry } from "@/lib/data.server";

export const Route = createFileRoute("/api/public/enquiries/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updateEnquiryStatus",
        input: z.object({ id: z.uuid(), status: EnquiryStatusSchema }),
        output: EnquirySchema,
        // Admin-only by the database's access rules: anyone else matches no row.
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("enquiries")
            .update({ status: input.status })
            .eq("id", input.id)
            .select("*")
            .single();
          if (error) throw error;
          return toEnquiry(data);
        },
      }),
    ),
  },
});
