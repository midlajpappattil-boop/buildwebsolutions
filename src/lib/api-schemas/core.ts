// Schemas shared by the phone app's API routes. Installed phone builds depend on these shapes.
import { z } from "zod/v4";

export const RoleSchema = z.enum(["super_admin", "admin", "staff", "customer"]);
export const ProjectStatusSchema = z.enum(["active", "on_hold", "completed"]);
export const TaskStatusSchema = z.enum(["pending", "in_progress", "under_review", "completed"]);
export const EnquiryStatusSchema = z.enum(["new", "reviewed", "consultation", "quoted", "won", "lost"]);
export const InvoiceStatusSchema = z.enum(["unpaid", "partial", "paid", "cancelled"]);
export const TicketStatusSchema = z.enum(["open", "in_progress", "resolved", "closed"]);
export const TicketKindSchema = z.enum(["support", "revision"]);

export const ProjectSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  description: z.string().nullable(),
  category: z.string().nullable(),
  stage: z.number().int(),
  status: ProjectStatusSchema,
  previewUrl: z.string().nullable(),
  liveUrl: z.string().nullable(),
  deadline: z.string().nullable(),
  customerName: z.string().nullable(),
});

export const TaskSchema = z.object({
  id: z.uuid(),
  projectId: z.uuid(),
  projectTitle: z.string().nullable(),
  title: z.string(),
  description: z.string().nullable(),
  status: TaskStatusSchema,
  dueDate: z.string().nullable(),
});

export const EnquirySchema = z.object({
  id: z.uuid(),
  name: z.string(),
  phone: z.string(),
  email: z.string().nullable(),
  businessType: z.string().nullable(),
  requirements: z.string().nullable(),
  budgetRange: z.string().nullable(),
  message: z.string().nullable(),
  status: EnquiryStatusSchema,
  createdAt: z.iso.datetime({ offset: true }),
});

export const InvoiceSchema = z.object({
  id: z.uuid(),
  number: z.string(),
  amount: z.number(),
  currency: z.string(),
  status: InvoiceStatusSchema,
  issuedOn: z.string(),
  dueOn: z.string().nullable(),
  projectTitle: z.string().nullable(),
});

export const TicketSchema = z.object({
  id: z.uuid(),
  subject: z.string(),
  message: z.string(),
  kind: TicketKindSchema,
  status: TicketStatusSchema,
  createdAt: z.iso.datetime({ offset: true }),
});

export const PortfolioItemSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  category: z.string(),
  description: z.string().nullable(),
  url: z.string(),
  imageKey: z.string().nullable(),
});

export const StatsSchema = z.object({
  activeProjects: z.number().int(),
  completedProjects: z.number().int(),
  openTasks: z.number().int(),
  newEnquiries: z.number().int(),
  customers: z.number().int(),
  unpaidInvoices: z.number().int(),
});

export type Role = z.infer<typeof RoleSchema>;
export type Project = z.infer<typeof ProjectSchema>;
export type Task = z.infer<typeof TaskSchema>;
export type Enquiry = z.infer<typeof EnquirySchema>;
export type Invoice = z.infer<typeof InvoiceSchema>;
export type Ticket = z.infer<typeof TicketSchema>;
export type PortfolioItem = z.infer<typeof PortfolioItemSchema>;
export type Stats = z.infer<typeof StatsSchema>;
