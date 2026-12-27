import { notifyOwner } from "@lovable.dev/email-js";
import { createServerFn } from "@tanstack/react-start";

import { EnquiryInputSchema } from "./enquiry-schema";

/** Saves a website enquiry and emails the project's owner about it. Open to visitors, so it only ever inserts. */
export const submitEnquiry = createServerFn({ method: "POST" })
  .inputValidator((data) => EnquiryInputSchema.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const id = crypto.randomUUID();
    const { error } = await supabaseAdmin.from("enquiries").insert({
      id,
      name: data.name,
      phone: data.phone,
      email: data.email ? data.email.toLowerCase() : null,
      business_type: data.businessType || null,
      requirements: data.requirements || null,
      budget_range: data.budgetRange || null,
      message: data.message || null,
    });
    if (error) {
      console.error("Could not save the enquiry", error);
      return { ok: false as const };
    }
    if (data.trap) return { ok: true as const };
    const result = await notifyOwner(
      {
        subject: "New website enquiry — BuildWeb Solutions",
        text: [
          `Name: ${data.name}`,
          `Phone: ${data.phone}`,
          `Email: ${data.email || "-"}`,
          `Business type: ${data.businessType || "-"}`,
          `Budget: ${data.budgetRange || "-"}`,
          "",
          `Requirements: ${data.requirements || "-"}`,
          "",
          data.message || "",
        ].join("\n"),
        ...(data.email ? { replyTo: data.email } : {}),
      },
      { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `enquiry-${id}` },
    );
    console.log("owner notification", JSON.stringify(result));
    return { ok: true as const };
  });

/** Public website content: visible services and portfolio projects. */
export const getSiteContent = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [services, portfolio] = await Promise.all([
    supabaseAdmin.from("services").select("id, slug, title, description, icon").eq("hidden", false).order("sort_order"),
    supabaseAdmin
      .from("portfolio")
      .select("id, title, category, description, url, image_key")
      .eq("hidden", false)
      .order("sort_order"),
  ]);
  if (services.error || portfolio.error) {
    console.error("Could not load site content", services.error ?? portfolio.error);
    return { services: [], portfolio: [] };
  }
  return { services: services.data, portfolio: portfolio.data };
});
