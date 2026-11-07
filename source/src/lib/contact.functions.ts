import { createServerFn } from "@tanstack/react-start";
import { contactSchema } from "./contact-schema";

export const submitContact = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => contactSchema.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { website: _website, ...enquiry } = data;
    const { error } = await supabaseAdmin.from("contact_submissions").insert(enquiry);
    if (error) return { ok: false, error: "We couldn't save your enquiry. Please try again." };
    return { ok: true, error: null };
  });