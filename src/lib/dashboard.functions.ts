import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import {
  getProfile,
  getRole,
  getStats,
  listEnquiries,
  listInvoices,
  listProjects,
  listTasks,
  listTickets,
  toEnquiry,
  toTask,
} from "./data.server";
import { canSeeFinance, isAdminRole, TASK_STATUSES } from "./roles";

/** Everything the signed-in person's dashboard shows; the database's access rules scope every list. */
export const getDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [role, profile] = await Promise.all([getRole(supabase, userId), getProfile(supabase, userId)]);
    const [stats, projects, tasks, enquiries, invoices, tickets] = await Promise.all([
      getStats(supabase),
      listProjects(supabase),
      role === "customer" ? [] : listTasks(supabase),
      isAdminRole(role) ? listEnquiries(supabase) : [],
      canSeeFinance(role) ? listInvoices(supabase) : [],
      role === "staff" ? [] : listTickets(supabase),
    ]);
    return { role, name: profile.name, email: profile.email, stats, projects, tasks, enquiries, invoices, tickets };
  });

export const setTaskStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.uuid(), status: z.enum(TASK_STATUSES) }).parse(data))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("tasks")
      .update({ status: data.status, updated_at: new Date().toISOString() })
      .eq("id", data.id)
      .select("id, project_id, title, description, status, due_date, projects(title)")
      .single();
    if (error) throw new Error("Could not update the task");
    return toTask(row);
  });

export const setEnquiryStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({ id: z.uuid(), status: z.enum(["new", "reviewed", "consultation", "quoted", "won", "lost"]) }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("enquiries")
      .update({ status: data.status })
      .eq("id", data.id)
      .select("*")
      .single();
    if (error) throw new Error("Could not update the enquiry");
    return toEnquiry(row);
  });
