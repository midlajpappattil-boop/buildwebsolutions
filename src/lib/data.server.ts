// Reads shared by the website's server functions and the phone API. Every call runs as the signed-in person,
// so the database's access rules decide which rows come back.
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import type {
  AppNotification,
  Customer,
  Enquiry,
  Invoice,
  ManagedPortfolioItem,
  Payment,
  PortfolioItem,
  Project,
  ProjectUpdate,
  Report,
  StaffRef,
  Stats,
  Task,
  TeamMember,
  Ticket,
} from "./api-schemas/core";
import { type AppRole, isAdminRole, strongestRole } from "./roles";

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
    .select("display_name, email, phone, language")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return {
    name: data?.display_name ?? null,
    email: data?.email ?? null,
    phone: data?.phone ?? null,
    language: data?.language ?? "en",
  };
}

export const PROJECT_COLUMNS =
  "id, title, description, category, stage, status, preview_url, live_url, deadline, customer_id, customers(name)" as const;

type ProjectRow = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  stage: number;
  status: string;
  preview_url: string | null;
  live_url: string | null;
  deadline: string | null;
  customer_id: string;
  customers: { name: string } | null;
};

export const toProject = (row: ProjectRow): Project => ({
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
  customerId: row.customer_id,
});

export async function listProjects(db: Db, opts: { activeOnly?: boolean; limit?: number } = {}): Promise<Project[]> {
  let query = db
    .from("projects")
    .select(PROJECT_COLUMNS)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(opts.limit ?? 100);
  if (opts.activeOnly) query = query.neq("status", "completed");
  const { data, error } = await query;
  if (error) throw error;
  return data.map(toProject);
}

export async function getProject(db: Db, id: string): Promise<Project | null> {
  const { data, error } = await db.from("projects").select(PROJECT_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? toProject(data) : null;
}

/** Names for a set of people; the database only returns the profiles this person may read. */
export async function namesFor(db: Db, ids: (string | null)[]): Promise<Map<string, string | null>> {
  const unique = [...new Set(ids.filter((id): id is string => !!id))];
  if (unique.length === 0) return new Map();
  const { data, error } = await db.from("profiles").select("user_id, display_name, email").in("user_id", unique);
  if (error) throw error;
  return new Map(data.map((p) => [p.user_id, p.display_name ?? p.email]));
}

type TaskRow = {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: string;
  due_date: string | null;
  assigned_to: string | null;
  updated_at: string;
  projects: { title: string } | null;
};

export const TASK_COLUMNS =
  "id, project_id, title, description, status, due_date, assigned_to, updated_at, projects(title)" as const;

export const toTask = (row: TaskRow, names?: Map<string, string | null>): Task => ({
  id: row.id,
  projectId: row.project_id,
  projectTitle: row.projects?.title ?? null,
  title: row.title,
  description: row.description,
  status: row.status as Task["status"],
  dueDate: row.due_date,
  assignedTo: row.assigned_to,
  assigneeName: row.assigned_to ? (names?.get(row.assigned_to) ?? null) : null,
  updatedAt: iso(row.updated_at),
});

export async function listTasks(
  db: Db,
  opts: { projectId?: string; openOnly?: boolean; doneOnly?: boolean; limit?: number } = {},
): Promise<Task[]> {
  let query = db.from("tasks").select(TASK_COLUMNS).limit(opts.limit ?? 100);
  query = opts.doneOnly
    ? query.order("updated_at", { ascending: false }).order("id")
    : query.order("due_date", { ascending: true, nullsFirst: false }).order("id");
  if (opts.projectId) query = query.eq("project_id", opts.projectId);
  if (opts.openOnly) query = query.neq("status", "completed");
  if (opts.doneOnly) query = query.eq("status", "completed");
  const { data, error } = await query;
  if (error) throw error;
  const names = await namesFor(
    db,
    data.map((row) => row.assigned_to),
  );
  return data.map((row) => toTask(row, names));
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

export const INVOICE_COLUMNS =
  "id, number, amount, currency, status, issued_on, due_on, customer_id, projects(title), customers(name), payments(amount)" as const;

type InvoiceRow = {
  id: string;
  number: string;
  amount: number;
  currency: string;
  status: string;
  issued_on: string;
  due_on: string | null;
  customer_id: string;
  projects: { title: string } | null;
  customers: { name: string } | null;
  payments: { amount: number }[];
};

export const toInvoice = (row: InvoiceRow): Invoice => ({
  id: row.id,
  number: row.number,
  amount: Number(row.amount),
  currency: row.currency,
  status: row.status as Invoice["status"],
  issuedOn: row.issued_on,
  dueOn: row.due_on,
  projectTitle: row.projects?.title ?? null,
  customerId: row.customer_id,
  customerName: row.customers?.name ?? null,
  paidAmount: row.payments.reduce((sum, p) => sum + Number(p.amount), 0),
});

export async function listInvoices(db: Db): Promise<Invoice[]> {
  const { data, error } = await db
    .from("invoices")
    .select(INVOICE_COLUMNS)
    .order("issued_on", { ascending: false })
    .order("id")
    .limit(100);
  if (error) throw error;
  return data.map(toInvoice);
}

export async function listPayments(db: Db): Promise<Payment[]> {
  const { data, error } = await db
    .from("payments")
    .select("id, amount, method, paid_on, note, invoices(number), customers(name)")
    .order("paid_on", { ascending: false })
    .order("id")
    .limit(100);
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    amount: Number(row.amount),
    method: row.method,
    paidOn: row.paid_on,
    note: row.note,
    invoiceNumber: row.invoices?.number ?? null,
    customerName: row.customers?.name ?? null,
  }));
}

type TicketRow = {
  id: string;
  subject: string;
  message: string;
  kind: string;
  status: string;
  created_at: string;
  customers: { name: string } | null;
  projects: { title: string } | null;
};

export const TICKET_COLUMNS = "id, subject, message, kind, status, created_at, customers(name), projects(title)" as const;

export const toTicket = (row: TicketRow): Ticket => ({
  id: row.id,
  subject: row.subject,
  message: row.message,
  kind: row.kind as Ticket["kind"],
  status: row.status as Ticket["status"],
  createdAt: iso(row.created_at),
  customerName: row.customers?.name ?? null,
  projectTitle: row.projects?.title ?? null,
});

export async function listTickets(db: Db): Promise<Ticket[]> {
  const { data, error } = await db
    .from("support_tickets")
    .select(TICKET_COLUMNS)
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

export async function listManagedPortfolio(db: Db): Promise<ManagedPortfolioItem[]> {
  const { data, error } = await db
    .from("portfolio")
    .select("id, title, category, description, url, image_key, hidden, sort_order")
    .order("sort_order")
    .order("id");
  if (error) throw error;
  return data.map(toManagedPortfolio);
}

export const toManagedPortfolio = (row: {
  id: string;
  title: string;
  category: string;
  description: string | null;
  url: string;
  image_key: string | null;
  hidden: boolean;
  sort_order: number;
}): ManagedPortfolioItem => ({
  id: row.id,
  title: row.title,
  category: row.category,
  description: row.description,
  url: row.url,
  imageKey: row.image_key,
  hidden: row.hidden,
  sortOrder: row.sort_order,
});

type CustomerRow = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  business_type: string | null;
  notes: string | null;
  user_id: string | null;
};

export const CUSTOMER_COLUMNS = "id, name, email, phone, business_type, notes, user_id" as const;

export const toCustomer = (row: CustomerRow): Customer => ({
  id: row.id,
  name: row.name,
  email: row.email,
  phone: row.phone,
  businessType: row.business_type,
  notes: row.notes,
  hasAccount: row.user_id !== null,
});

export async function listCustomers(db: Db): Promise<Customer[]> {
  const { data, error } = await db
    .from("customers")
    .select(CUSTOMER_COLUMNS)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(500);
  if (error) throw error;
  return data.map(toCustomer);
}

export async function listTeam(db: Db): Promise<TeamMember[]> {
  const { data, error } = await db.from("user_roles").select("user_id, role").order("user_id").limit(500);
  if (error) throw error;
  const profiles = await db
    .from("profiles")
    .select("user_id, display_name, email")
    .in("user_id", [...new Set(data.map((row) => row.user_id))]);
  if (profiles.error) throw profiles.error;
  const byId = new Map(profiles.data.map((p) => [p.user_id, p]));
  return data.map((row) => ({
    userId: row.user_id,
    role: row.role,
    name: byId.get(row.user_id)?.display_name ?? null,
    email: byId.get(row.user_id)?.email ?? null,
  }));
}

export async function listProjectStaff(db: Db, projectId: string): Promise<StaffRef[]> {
  const { data, error } = await db.from("project_staff").select("user_id").eq("project_id", projectId).order("created_at");
  if (error) throw error;
  const names = await namesFor(
    db,
    data.map((row) => row.user_id),
  );
  return data.map((row) => ({ userId: row.user_id, name: names.get(row.user_id) ?? null }));
}

/** Progress updates on a project, newest first. People a viewer may not look up show without a name. */
export async function listProjectUpdates(db: Db, projectId: string, viewerId: string): Promise<ProjectUpdate[]> {
  const { data, error } = await db
    .from("project_comments")
    .select("id, body, author_id, created_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(50);
  if (error) throw error;
  const names = await namesFor(
    db,
    data.map((row) => row.author_id),
  );
  return data.map((row) => ({
    id: row.id,
    body: row.body,
    authorName: names.get(row.author_id) ?? null,
    mine: row.author_id === viewerId,
    createdAt: iso(row.created_at),
  }));
}

export async function listNotifications(db: Db, userId: string): Promise<AppNotification[]> {
  const { data, error } = await db
    .from("notifications")
    .select("id, title, body, read_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(100);
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    title: row.title,
    body: row.body,
    read: row.read_at !== null,
    createdAt: iso(row.created_at),
  }));
}

export async function countUnread(db: Db, userId: string): Promise<number> {
  return count(db.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).is("read_at", null));
}

const counts = (value: unknown): Record<string, number> =>
  Object.fromEntries(
    Object.entries(value && typeof value === "object" ? value : {}).map(([key, n]) => [key, Number(n) || 0]),
  );

/** Totals worked out in the database over every row an admin may see. */
export async function getReport(db: Db): Promise<Report> {
  const { data, error } = await db.rpc("report_summary");
  if (error) throw error;
  const raw = (data ?? {}) as Record<string, unknown>;
  const invoiced = Number(raw["invoiced"]) || 0;
  const received = Number(raw["received"]) || 0;
  return {
    invoiced,
    received,
    outstanding: Math.max(0, invoiced - received),
    expenses: Number(raw["expenses"]) || 0,
    customers: Number(raw["customers"]) || 0,
    staff: Number(raw["staff"]) || 0,
    openTickets: Number(raw["openTickets"]) || 0,
    projects: counts(raw["projects"]),
    tasks: counts(raw["tasks"]),
    enquiries: counts(raw["enquiries"]),
  };
}

export async function requireAdmin(db: Db, userId: string): Promise<AppRole> {
  const role = await getRole(db, userId);
  if (!isAdminRole(role)) {
    const { apiError } = await import("./api-route");
    throw apiError(403, "Only admins can do this");
  }
  return role;
}
