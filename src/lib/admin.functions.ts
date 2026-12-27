import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { getRole } from "./data.server";
import { isAdminRole, PROJECT_STAGES } from "./roles";

type Ctx = { supabase: Parameters<typeof getRole>[0]; userId: string };

async function requireAdmin(context: Ctx) {
  const role = await getRole(context.supabase, context.userId);
  if (!isAdminRole(role)) throw new Error("Only admins can do this");
  return role;
}

/** Customers, team members and pending invitations, for admins only. */
export const getAdminData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context);
    const db = context.supabase;
    const [customers, roles, invitations] = await Promise.all([
      db.from("customers").select("id, name, email, phone, business_type, user_id").order("created_at", { ascending: false }).limit(500),
      db.from("user_roles").select("user_id, role").limit(500),
      db.from("invitations").select("id, email, role").is("used_at", null).order("created_at", { ascending: false }).limit(200),
    ]);
    if (customers.error || roles.error || invitations.error) throw new Error("Could not load admin data");
    const ids = [...new Set(roles.data.map((row) => row.user_id))];
    const profiles = ids.length
      ? await db.from("profiles").select("user_id, display_name, email").in("user_id", ids)
      : { data: [], error: null };
    if (profiles.error) throw new Error("Could not load the team");
    const byId = new Map(profiles.data.map((p) => [p.user_id, p]));
    return {
      customers: customers.data.map((c) => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        businessType: c.business_type,
        hasAccount: c.user_id !== null,
      })),
      team: roles.data.map((row) => ({
        userId: row.user_id,
        role: row.role,
        name: byId.get(row.user_id)?.display_name ?? null,
        email: byId.get(row.user_id)?.email ?? null,
      })),
      invitations: invitations.data,
    };
  });

export const createCustomer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        name: z.string().trim().min(2).max(120),
        email: z.union([z.literal(""), z.email().max(255)]),
        phone: z.string().trim().max(30),
        businessType: z.string().trim().max(100),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { error } = await context.supabase.from("customers").insert({
      name: data.name,
      email: data.email ? data.email.toLowerCase() : null,
      phone: data.phone || null,
      business_type: data.businessType || null,
    });
    if (error) throw new Error("Could not add the customer");
    return { ok: true };
  });

export const createProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        customerId: z.uuid(),
        title: z.string().trim().min(2).max(150),
        category: z.string().trim().max(100),
        deadline: z.union([z.literal(""), z.iso.date()]),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { error } = await context.supabase.from("projects").insert({
      customer_id: data.customerId,
      title: data.title,
      category: data.category || null,
      deadline: data.deadline || null,
      stage: 7,
    });
    if (error) throw new Error("Could not create the project");
    return { ok: true };
  });

export const setProjectStage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.uuid(), stage: z.number().int().min(1).max(PROJECT_STAGES.length) }).parse(data))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { error } = await context.supabase
      .from("projects")
      .update({
        stage: data.stage,
        status: data.stage >= 13 ? "completed" : "active",
        updated_at: new Date().toISOString(),
      })
      .eq("id", data.id);
    if (error) throw new Error("Could not update the project");
    return { ok: true };
  });

export const createTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        projectId: z.uuid(),
        title: z.string().trim().min(2).max(150),
        assignedTo: z.union([z.literal(""), z.uuid()]),
        dueDate: z.union([z.literal(""), z.iso.date()]),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const db = context.supabase;
    const { error } = await db.from("tasks").insert({
      project_id: data.projectId,
      title: data.title,
      assigned_to: data.assignedTo || null,
      due_date: data.dueDate || null,
    });
    if (error) throw new Error("Could not create the task");
    if (data.assignedTo) {
      // Being given a task on a project also puts that person on the project.
      await db
        .from("project_staff")
        .upsert({ project_id: data.projectId, user_id: data.assignedTo }, { onConflict: "project_id,user_id", ignoreDuplicates: true });
    }
    return { ok: true };
  });

export const inviteTeamMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ email: z.email().max(255), role: z.enum(["admin", "staff"]) }).parse(data))
  .handler(async ({ data, context }) => {
    const role = await requireAdmin(context);
    if (data.role === "admin" && role !== "super_admin") throw new Error("Only the super admin can add admins");
    const { error } = await context.supabase.from("invitations").insert({ email: data.email.toLowerCase(), role: data.role });
    if (error) throw new Error("Could not save the invitation");
    return { ok: true };
  });
