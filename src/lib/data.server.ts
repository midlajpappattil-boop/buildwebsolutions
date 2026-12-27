// Reads shared by the website's server functions and the phone API. Every call runs as the signed-in person,
// so the database's access rules decide which rows come back.
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import type { Enquiry, Invoice, PortfolioItem, Project, Stats, Task, Ticket } from "./api-schemas/core";
import { type AppRole, strongestRole } from "./roles";

type Db = SupabaseClient<Database>;

const iso = (value: string) => new Date(value).toISOString();

export async function getRole(db: Db, userId: string): Promise<AppRole> {
  const { data, error } = await db.from("user_roles").select("role").eq("user_id", userId);
  if (error) throw error;
  return strongestRole(data.map((row) => row.role));
}

export async function getProfile(db: Db, userId: string) {
  const { data, error } = await db
    .from("profiles")
    .select("display_name, email, language")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return { name: data?.display_name ?? null, email: data?.email ?? null, language: data?.language ?? "en" };
}

export async function listProjects(db: Db, opts: { activeOnly?: boolean; limit?: number } = {}): Promise<Project[]> {
  let query = db
    .from("projects")
    .select("id, title, description, category, stage, status, preview_url, live_url, deadline, customers(name)")
    .order("created_at", { ascending: false })
    .order("id")
    .limit(opts.limit ?? 100);
  if (opts.activeOnly) query = query.neq("status", "completed");
  const { data, error } = await query;
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    stage: row.stage,
    status: row.status as Project["status"],
    previewUrl: row.preview_url,
    liveUrl: row.live_url,
    deadline: row.deadline,
    customerName: row.customers?.name ?? null,
  }));
}

export async function getProject(db: Db, id: string): Promise<Project | null> {
  const { data, error } = await db
    .from("projects")
    .select("id, title, description, category, stage, status, preview_url, live_url, deadline, customers(name)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    id: data.id,
    title: data.title,
    description: data.description,
    category: data.category,
    stage: data.stage,
    status: data.status as Project["status"],
    previewUrl: data.preview_url,
    liveUrl: data.live_url,
    deadline: data.deadline,
    customerName: data.customers?.name ?? null,
  };
}

type TaskRow = {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: string;
  due_date: string | null;
  projects: { title: string } | null;
};

export const toTask = (row: TaskRow): Task => ({
  id: row.id,
  projectId: row.project_id,
  projectTitle: row.projects?.title ?? null,
  title: row.title,
  description: row.description,
  status: row.status as Task["status"],
  dueDate: row.due_date,
});

export async function listTasks(db: Db, opts: { projectId?: string; openOnly?: boolean; limit?: number } = {}) {
  let query = db
    .from("tasks")
    .select("id, project_id, title, description, status, due_date, projects(title)")
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("id")
    .limit(opts.limit ?? 100);
  if (opts.projectId) query = query.eq("project_id", opts.projectId);
  if (opts.openOnly) query = query.neq("status", "completed");
  const { data, error } = await query;
  if (error) throw error;
  return data.map(toTask);
}

type EnquiryRow = Database["public"]["Tables"]["enquiries"]["Row"];

export const toEnquiry = (row: EnquiryRow): Enquiry => ({
  id: row.id,
  name: row.name,
  phone: row.phone,
  email: row.email,
  businessType: row.business_type,
  requirements: row.requirements,
  budgetRange: row.budget_range,
  message: row.message,
  status: row.status as Enquiry["status"],
  createdAt: iso(row.created_at),
});

export async function listEnquiries(db: Db, opts: { newOnly?: boolean; limit?: number } = {}): Promise<Enquiry[]> {
  let query = db
    .from("enquiries")
    .select("*")
    .order("created_at", { ascending: false })
    .order("id")
    .limit(opts.limit ?? 100);
  if (opts.newOnly) query = query.eq("status", "new");
  const { data, error } = await query;
  if (error) throw error;
  return data.map(toEnquiry);
}

export async function listInvoices(db: Db): Promise<Invoice[]> {
  const { data, error } = await db
    .from("invoices")
    .select("id, number, amount, currency, status, issued_on, due_on, projects(title)")
    .order("issued_on", { ascending: false })
    .order("id")
    .limit(100);
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    number: row.number,
    amount: Number(row.amount),
    currency: row.currency,
    status: row.status as Invoice["status"],
    issuedOn: row.issued_on,
    dueOn: row.due_on,
    projectTitle: row.projects?.title ?? null,
  }));
}

type TicketRow = { id: string; subject: string; message: string; kind: string; status: string; created_at: string };

export const toTicket = (row: TicketRow): Ticket => ({
  id: row.id,
  subject: row.subject,
  message: row.message,
  kind: row.kind as Ticket["kind"],
  status: row.status as Ticket["status"],
  createdAt: iso(row.created_at),
});

export async function listTickets(db: Db): Promise<Ticket[]> {
  const { data, error } = await db
    .from("support_tickets")
    .select("id, subject, message, kind, status, created_at")
    .order("created_at", { ascending: false })
    .order("id")
    .limit(100);
  if (error) throw error;
  return data.map(toTicket);
}

export async function listPortfolio(db: Db): Promise<PortfolioItem[]> {
  const { data, error } = await db
    .from("portfolio")
    .select("id, title, category, description, url, image_key")
    .eq("hidden", false)
    .order("sort_order")
    .order("id");
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    title: row.title,
    category: row.category,
    description: row.description,
    url: row.url,
    imageKey: row.image_key,
  }));
}

async function count(query: PromiseLike<{ count: number | null; error: unknown }>): Promise<number> {
  const { count: total, error } = await query;
  if (error) throw error;
  return total ?? 0;
}

/** Counts over the rows this person may see; the database's access rules do the scoping. */
export async function getStats(db: Db): Promise<Stats> {
  const head = { count: "exact", head: true } as const;
  const [activeProjects, completedProjects, openTasks, newEnquiries, customers, unpaidInvoices] = await Promise.all([
    count(db.from("projects").select("id", head).neq("status", "completed")),
    count(db.from("projects").select("id", head).eq("status", "completed")),
    count(db.from("tasks").select("id", head).neq("status", "completed")),
    count(db.from("enquiries").select("id", head).eq("status", "new")),
    count(db.from("customers").select("id", head)),
    count(db.from("invoices").select("id", head).in("status", ["unpaid", "partial"])),
  ]);
  return { activeProjects, completedProjects, openTasks, newEnquiries, customers, unpaidInvoices };
}
