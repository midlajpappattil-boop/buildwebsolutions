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
  customerId: z.uuid().nullable().optional(),
});

export const TaskSchema = z.object({
  id: z.uuid(),
  projectId: z.uuid(),
  projectTitle: z.string().nullable(),
  title: z.string(),
  description: z.string().nullable(),
  status: TaskStatusSchema,
  dueDate: z.string().nullable(),
  assignedTo: z.uuid().nullable().optional(),
  assigneeName: z.string().nullable().optional(),
  updatedAt: z.iso.datetime({ offset: true }).optional(),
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
  customerId: z.uuid().optional(),
  customerName: z.string().nullable().optional(),
  paidAmount: z.number().optional(),
});

export const TicketSchema = z.object({
  id: z.uuid(),
  subject: z.string(),
  message: z.string(),
  kind: TicketKindSchema,
  status: TicketStatusSchema,
  createdAt: z.iso.datetime({ offset: true }),
  customerName: z.string().nullable().optional(),
  projectTitle: z.string().nullable().optional(),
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

export const ManagedPortfolioItemSchema = PortfolioItemSchema.extend({ hidden: z.boolean(), sortOrder: z.number().int() });

export const CustomerSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  businessType: z.string().nullable(),
  notes: z.string().nullable(),
  hasAccount: z.boolean(),
});

export const TeamMemberSchema = z.object({
  userId: z.uuid(),
  role: RoleSchema,
  name: z.string().nullable(),
  email: z.string().nullable(),
});

export const InvitationSchema = z.object({ id: z.uuid(), email: z.string(), role: RoleSchema });

export const ProjectUpdateSchema = z.object({
  id: z.uuid(),
  body: z.string(),
  authorName: z.string().nullable(),
  mine: z.boolean(),
  createdAt: z.iso.datetime({ offset: true }),
});

export const StaffRefSchema = z.object({ userId: z.uuid(), name: z.string().nullable() });

export const PaymentSchema = z.object({
  id: z.uuid(),
  amount: z.number(),
  method: z.string().nullable(),
  paidOn: z.string(),
  note: z.string().nullable(),
  invoiceNumber: z.string().nullable(),
  customerName: z.string().nullable(),
});

export const NotificationSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  body: z.string().nullable(),
  read: z.boolean(),
  createdAt: z.iso.datetime({ offset: true }),
});

const CountsSchema = z.record(z.string(), z.number());
export const ReportSchema = z.object({
  invoiced: z.number(),
  received: z.number(),
  outstanding: z.number(),
  expenses: z.number(),
  customers: z.number().int(),
  staff: z.number().int(),
  openTickets: z.number().int(),
  projects: CountsSchema,
  tasks: CountsSchema,
  enquiries: CountsSchema,
});

export type Role = z.infer<typeof RoleSchema>;
export type Project = z.infer<typeof ProjectSchema>;
export type Task = z.infer<typeof TaskSchema>;
export type Enquiry = z.infer<typeof EnquirySchema>;
export type Invoice = z.infer<typeof InvoiceSchema>;
export type Ticket = z.infer<typeof TicketSchema>;
export type PortfolioItem = z.infer<typeof PortfolioItemSchema>;
export type Stats = z.infer<typeof StatsSchema>;
export type ManagedPortfolioItem = z.infer<typeof ManagedPortfolioItemSchema>;
export type Customer = z.infer<typeof CustomerSchema>;
export type TeamMember = z.infer<typeof TeamMemberSchema>;
export type ProjectUpdate = z.infer<typeof ProjectUpdateSchema>;
export type StaffRef = z.infer<typeof StaffRefSchema>;
export type Payment = z.infer<typeof PaymentSchema>;
export type AppNotification = z.infer<typeof NotificationSchema>;
export type Report = z.infer<typeof ReportSchema>;
