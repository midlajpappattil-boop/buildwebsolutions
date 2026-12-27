// Runs for every signed-in person, on the website (sign-in hook) and on the phone (first API call): keeps the
// profile, gives invited people their role, links a customer record an admin made with this email, and gives a
// newly registered person with no team role their own customer record.
import type { GetSessionOptions } from "@lovable.dev/lovable-auth-js/server";

export type AccountIdentity = {
  id: string;
  email?: string | null | undefined;
  name?: string | null | undefined;
  image?: string | null | undefined;
  emailVerified?: boolean | undefined;
};

export async function setupAccount(user: AccountIdentity): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // An address the sign-in service marks unverified never matches an invitation or a customer record.
  const email = user.emailVerified === false ? null : (user.email?.toLowerCase() ?? null);
  const name = user.name ?? null;

  const { error: profileError } = await supabaseAdmin
    .from("profiles")
    .upsert(
      { user_id: user.id, display_name: name, email, avatar_url: user.image ?? null },
      { onConflict: "user_id", ignoreDuplicates: true },
    );
  if (profileError) console.error("Could not save the profile", profileError);
  if (email) await supabaseAdmin.from("profiles").update({ email }).eq("user_id", user.id).is("email", null);
  if (name) await supabaseAdmin.from("profiles").update({ display_name: name }).eq("user_id", user.id).is("display_name", null);

  if (email) {
    const { data: invites } = await supabaseAdmin
      .from("invitations")
      .select("id, role")
      .eq("email", email)
      .is("used_at", null);
    for (const invite of invites ?? []) {
      await supabaseAdmin
        .from("user_roles")
        .upsert({ user_id: user.id, role: invite.role }, { onConflict: "user_id,role", ignoreDuplicates: true });
      await supabaseAdmin.from("invitations").update({ used_at: new Date().toISOString() }).eq("id", invite.id);
    }
  }

  const { data: linked } = await supabaseAdmin.from("customers").select("id").eq("user_id", user.id).maybeSingle();
  if (linked) return;
  if (email) {
    const { data: waiting } = await supabaseAdmin
      .from("customers")
      .select("id")
      .eq("email", email)
      .is("user_id", null)
      .maybeSingle();
    if (waiting) {
      await supabaseAdmin.from("customers").update({ user_id: user.id }).eq("id", waiting.id).is("user_id", null);
      return;
    }
  }
  const { data: roles } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", user.id);
  if (roles && roles.length === 0) {
    const row = { user_id: user.id, name: name ?? email ?? "New customer" };
    const { error } = await supabaseAdmin.from("customers").insert({ ...row, email });
    // 23505: the address belongs to another record, or a parallel request already made this one.
    if (error?.code === "23505" && email) await supabaseAdmin.from("customers").insert(row);
  }
}

const seen = new Map<string, number>();
const FRESH_MS = 60_000;

/** The phone never passes the website's sign-in hook, so its first calls run the same setup. */
export async function ensureAccountForRequest(request: Request, userId: string): Promise<void> {
  const last = seen.get(userId);
  if (last && Date.now() - last < FRESH_MS) return;
  try {
    const { getAuth } = await import("@/integrations/auth/auth.server");
    const { requireAudience, requireClientId } = await import("@lovable.dev/lovable-auth-js/server");
    const token = /^Bearer\s+(\S+)$/i.exec(request.headers.get("Authorization") ?? "")?.[1];
    let options: GetSessionOptions = { request };
    if (token) {
      const audience = process.env["LOVABLE_AUTH_BACKEND_AUDIENCE"];
      const clientId = process.env["LOVABLE_AUTH_NATIVE_CLIENT_ID"];
      if (!audience || !clientId) return;
      options = { accessToken: token, accessTokenValidators: [requireAudience(audience), requireClientId(clientId)] };
    }
    const auth = getAuth();
    const session = await auth.getSession(options);
    if (!session || session.user.id !== userId) return;
    let user = session.user;
    if (!user.email) user = (await auth.getUser(options).catch(() => null)) ?? user;
    await setupAccount({ id: userId, email: user.email, name: user.name, image: user.image, emailVerified: user.emailVerified });
    if (seen.size > 5000) seen.clear();
    seen.set(userId, Date.now());
  } catch (error) {
    console.error("Account setup failed", error);
  }
}
