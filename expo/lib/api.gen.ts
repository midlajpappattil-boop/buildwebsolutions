// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface AddProjectUpdateInput {
  id: string;
  body: string;
}
export interface AddProjectUpdateOutput {
  updates: {
    id: string;
    body: string;
    authorName: string | null;
    mine: boolean;
    createdAt: string;
  }[];
}
export function addProjectUpdate(input: AddProjectUpdateInput): Promise<AddProjectUpdateOutput> {
  const { id, ...rest } = input;
  return api.post<AddProjectUpdateOutput>(`/api/public/projects/${encodeURIComponent(String(id))}/updates`, rest);
}

export interface AssignProjectStaffInput {
  id: string;
  userId: string;
}
export interface AssignProjectStaffOutput {
  staff: {
    userId: string;
    name: string | null;
  }[];
}
export function assignProjectStaff(input: AssignProjectStaffInput): Promise<AssignProjectStaffOutput> {
  const { id, ...rest } = input;
  return api.post<AssignProjectStaffOutput>(`/api/public/projects/${encodeURIComponent(String(id))}/staff`, rest);
}

export interface CreateCustomerInput {
  name: string;
  email: "" | string;
  phone: string;
  businessType: string;
  notes: string;
}
export interface CreateCustomerOutput {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  businessType: string | null;
  notes: string | null;
  hasAccount: boolean;
}
export function createCustomer(input: CreateCustomerInput): Promise<CreateCustomerOutput> {
  return api.post<CreateCustomerOutput>(`/api/public/customers`, input);
}

export interface CreateInvoiceInput {
  customerId: string;
  projectId: "" | string;
  amount: number;
  dueOn: "" | string;
  notes: string;
}
export interface CreateInvoiceOutput {
  id: string;
  number: string;
  amount: number;
  currency: string;
  status: "unpaid" | "partial" | "paid" | "cancelled" | "__unknown__";
  issuedOn: string;
  dueOn: string | null;
  projectTitle: string | null;
  customerId?: string;
  customerName?: string | null;
  paidAmount?: number;
}
export function createInvoice(input: CreateInvoiceInput): Promise<CreateInvoiceOutput> {
  return api.post<CreateInvoiceOutput>(`/api/public/invoices`, input).then((data) => _knownEnums(data, {"props":{"status":{"enum":["unpaid","partial","paid","cancelled"]}}}) as CreateInvoiceOutput);
}

export interface CreatePortfolioItemInput {
  title: string;
  category: string;
  description: string;
  url: string;
  hidden: boolean;
}
export interface CreatePortfolioItemOutput {
  id: string;
  title: string;
  category: string;
  description: string | null;
  url: string;
  imageKey: string | null;
  hidden: boolean;
  sortOrder: number;
}
export function createPortfolioItem(input: CreatePortfolioItemInput): Promise<CreatePortfolioItemOutput> {
  return api.post<CreatePortfolioItemOutput>(`/api/public/portfolio`, input);
}

export interface CreateProjectInput {
  customerId: string;
  title: string;
  category: string;
  description: string;
  deadline: "" | string;
  previewUrl: "" | string;
  liveUrl: "" | string;
}
export interface CreateProjectOutput {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  stage: number;
  status: "active" | "on_hold" | "completed" | "__unknown__";
  previewUrl: string | null;
  liveUrl: string | null;
  deadline: string | null;
  customerName: string | null;
  customerId?: string | null;
}
export function createProject(input: CreateProjectInput): Promise<CreateProjectOutput> {
  return api.post<CreateProjectOutput>(`/api/public/projects`, input).then((data) => _knownEnums(data, {"props":{"status":{"enum":["active","on_hold","completed"]}}}) as CreateProjectOutput);
}

export interface CreateTaskInput {
  projectId: string;
  title: string;
  description: string;
  assignedTo: "" | string;
  dueDate: "" | string;
}
export interface CreateTaskOutput {
  id: string;
  projectId: string;
  projectTitle: string | null;
  title: string;
  description: string | null;
  status: "pending" | "in_progress" | "under_review" | "completed" | "__unknown__";
  dueDate: string | null;
  assignedTo?: string | null;
  assigneeName?: string | null;
  updatedAt?: string;
}
export function createTask(input: CreateTaskInput): Promise<CreateTaskOutput> {
  return api.post<CreateTaskOutput>(`/api/public/tasks`, input).then((data) => _knownEnums(data, {"props":{"status":{"enum":["pending","in_progress","under_review","completed"]}}}) as CreateTaskOutput);
}

export interface CreateTicketInput {
  subject: string;
  message: string;
  kind: "support" | "revision";
  projectId?: string;
}
export interface CreateTicketOutput {
  id: string;
  subject: string;
  message: string;
  kind: "support" | "revision" | "__unknown__";
  status: "open" | "in_progress" | "resolved" | "closed" | "__unknown__";
  createdAt: string;
  customerName?: string | null;
  projectTitle?: string | null;
}
export function createTicket(input: CreateTicketInput): Promise<CreateTicketOutput> {
  return api.post<CreateTicketOutput>(`/api/public/tickets`, input).then((data) => _knownEnums(data, {"props":{"kind":{"enum":["support","revision"]},"status":{"enum":["open","in_progress","resolved","closed"]}}}) as CreateTicketOutput);
}

export interface GetHomeOutput {
  role: "super_admin" | "admin" | "staff" | "customer" | "__unknown__";
  stats: {
    activeProjects: number;
    completedProjects: number;
    openTasks: number;
    newEnquiries: number;
    customers: number;
    unpaidInvoices: number;
  };
  projects: {
    id: string;
    title: string;
    description: string | null;
    category: string | null;
    stage: number;
    status: "active" | "on_hold" | "completed" | "__unknown__";
    previewUrl: string | null;
    liveUrl: string | null;
    deadline: string | null;
    customerName: string | null;
    customerId?: string | null;
  }[];
  tasks: {
    id: string;
    projectId: string;
    projectTitle: string | null;
    title: string;
    description: string | null;
    status: "pending" | "in_progress" | "under_review" | "completed" | "__unknown__";
    dueDate: string | null;
    assignedTo?: string | null;
    assigneeName?: string | null;
    updatedAt?: string;
  }[];
  enquiries: {
    id: string;
    name: string;
    phone: string;
    email: string | null;
    businessType: string | null;
    requirements: string | null;
    budgetRange: string | null;
    message: string | null;
    status: "new" | "reviewed" | "consultation" | "quoted" | "won" | "lost" | "__unknown__";
    createdAt: string;
  }[];
  unreadNotifications?: number;
}
export function getHome(): Promise<GetHomeOutput> {
  return api.get<GetHomeOutput>(`/api/public/home`).then((data) => _knownEnums(data, {"props":{"role":{"enum":["super_admin","admin","staff","customer"]},"projects":{"items":{"props":{"status":{"enum":["active","on_hold","completed"]}}}},"tasks":{"items":{"props":{"status":{"enum":["pending","in_progress","under_review","completed"]}}}},"enquiries":{"items":{"props":{"status":{"enum":["new","reviewed","consultation","quoted","won","lost"]}}}}}}) as GetHomeOutput);
}

export interface GetMeOutput {
  role: "super_admin" | "admin" | "staff" | "customer" | "__unknown__";
  name: string | null;
  email: string | null;
  phone?: string | null;
  unreadNotifications?: number;
}
export function getMe(): Promise<GetMeOutput> {
  return api.get<GetMeOutput>(`/api/public/me`).then((data) => _knownEnums(data, {"props":{"role":{"enum":["super_admin","admin","staff","customer"]}}}) as GetMeOutput);
}

export interface GetProjectInput {
  id: string;
}
export interface GetProjectOutput {
  project: {
    id: string;
    title: string;
    description: string | null;
    category: string | null;
    stage: number;
    status: "active" | "on_hold" | "completed" | "__unknown__";
    previewUrl: string | null;
    liveUrl: string | null;
    deadline: string | null;
    customerName: string | null;
    customerId?: string | null;
  };
  tasks: {
    id: string;
    projectId: string;
    projectTitle: string | null;
    title: string;
    description: string | null;
    status: "pending" | "in_progress" | "under_review" | "completed" | "__unknown__";
    dueDate: string | null;
    assignedTo?: string | null;
    assigneeName?: string | null;
    updatedAt?: string;
  }[];
  role?: "super_admin" | "admin" | "staff" | "customer" | "__unknown__";
  staff?: {
    userId: string;
    name: string | null;
  }[];
  updates?: {
    id: string;
    body: string;
    authorName: string | null;
    mine: boolean;
    createdAt: string;
  }[];
}
export function getProject(input: GetProjectInput): Promise<GetProjectOutput> {
  const { id, ...rest } = input;
  return api.get<GetProjectOutput>(`/api/public/projects/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"project":{"props":{"status":{"enum":["active","on_hold","completed"]}}},"tasks":{"items":{"props":{"status":{"enum":["pending","in_progress","under_review","completed"]}}}},"role":{"enum":["super_admin","admin","staff","customer"]}}}) as GetProjectOutput);
}

export interface GetReportOutput {
  report: {
    invoiced: number;
    received: number;
    outstanding: number;
    expenses: number;
    customers: number;
    staff: number;
    openTickets: number;
    projects: {
      [k: string]: number | undefined;
    };
    tasks: {
      [k: string]: number | undefined;
    };
    enquiries: {
      [k: string]: number | undefined;
    };
  };
}
export function getReport(): Promise<GetReportOutput> {
  return api.get<GetReportOutput>(`/api/public/reports`);
}

export interface InviteTeamMemberInput {
  email: string;
  role: "admin" | "staff";
}
export interface InviteTeamMemberOutput {
  id: string;
  email: string;
  role: "super_admin" | "admin" | "staff" | "customer" | "__unknown__";
}
export function inviteTeamMember(input: InviteTeamMemberInput): Promise<InviteTeamMemberOutput> {
  return api.post<InviteTeamMemberOutput>(`/api/public/team`, input).then((data) => _knownEnums(data, {"props":{"role":{"enum":["super_admin","admin","staff","customer"]}}}) as InviteTeamMemberOutput);
}

export interface ListCustomersOutput {
  customers: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    businessType: string | null;
    notes: string | null;
    hasAccount: boolean;
  }[];
}
export function listCustomers(): Promise<ListCustomersOutput> {
  return api.get<ListCustomersOutput>(`/api/public/customers`);
}

export interface ListEnquiriesOutput {
  enquiries: {
    id: string;
    name: string;
    phone: string;
    email: string | null;
    businessType: string | null;
    requirements: string | null;
    budgetRange: string | null;
    message: string | null;
    status: "new" | "reviewed" | "consultation" | "quoted" | "won" | "lost" | "__unknown__";
    createdAt: string;
  }[];
}
export function listEnquiries(): Promise<ListEnquiriesOutput> {
  return api.get<ListEnquiriesOutput>(`/api/public/enquiries`).then((data) => _knownEnums(data, {"props":{"enquiries":{"items":{"props":{"status":{"enum":["new","reviewed","consultation","quoted","won","lost"]}}}}}}) as ListEnquiriesOutput);
}

export interface ListInvoicesOutput {
  invoices: {
    id: string;
    number: string;
    amount: number;
    currency: string;
    status: "unpaid" | "partial" | "paid" | "cancelled" | "__unknown__";
    issuedOn: string;
    dueOn: string | null;
    projectTitle: string | null;
    customerId?: string;
    customerName?: string | null;
    paidAmount?: number;
  }[];
}
export function listInvoices(): Promise<ListInvoicesOutput> {
  return api.get<ListInvoicesOutput>(`/api/public/invoices`).then((data) => _knownEnums(data, {"props":{"invoices":{"items":{"props":{"status":{"enum":["unpaid","partial","paid","cancelled"]}}}}}}) as ListInvoicesOutput);
}

export interface ListManagedPortfolioOutput {
  items: {
    id: string;
    title: string;
    category: string;
    description: string | null;
    url: string;
    imageKey: string | null;
    hidden: boolean;
    sortOrder: number;
  }[];
}
export function listManagedPortfolio(): Promise<ListManagedPortfolioOutput> {
  return api.get<ListManagedPortfolioOutput>(`/api/public/portfolio/manage`);
}

export interface ListNotificationsOutput {
  notifications: {
    id: string;
    title: string;
    body: string | null;
    read: boolean;
    createdAt: string;
  }[];
}
export function listNotifications(): Promise<ListNotificationsOutput> {
  return api.get<ListNotificationsOutput>(`/api/public/notifications`);
}

export interface ListPaymentsOutput {
  payments: {
    id: string;
    amount: number;
    method: string | null;
    paidOn: string;
    note: string | null;
    invoiceNumber: string | null;
    customerName: string | null;
  }[];
}
export function listPayments(): Promise<ListPaymentsOutput> {
  return api.get<ListPaymentsOutput>(`/api/public/payments`);
}

export interface ListPortfolioOutput {
  items: {
    id: string;
    title: string;
    category: string;
    description: string | null;
    url: string;
    imageKey: string | null;
  }[];
}
export function listPortfolio(): Promise<ListPortfolioOutput> {
  return api.get<ListPortfolioOutput>(`/api/public/portfolio`);
}

export interface ListProjectsOutput {
  projects: {
    id: string;
    title: string;
    description: string | null;
    category: string | null;
    stage: number;
    status: "active" | "on_hold" | "completed" | "__unknown__";
    previewUrl: string | null;
    liveUrl: string | null;
    deadline: string | null;
    customerName: string | null;
    customerId?: string | null;
  }[];
}
export function listProjects(): Promise<ListProjectsOutput> {
  return api.get<ListProjectsOutput>(`/api/public/projects`).then((data) => _knownEnums(data, {"props":{"projects":{"items":{"props":{"status":{"enum":["active","on_hold","completed"]}}}}}}) as ListProjectsOutput);
}

export interface ListTasksInput {
  show: "open" | "done";
}
export interface ListTasksOutput {
  tasks: {
    id: string;
    projectId: string;
    projectTitle: string | null;
    title: string;
    description: string | null;
    status: "pending" | "in_progress" | "under_review" | "completed" | "__unknown__";
    dueDate: string | null;
    assignedTo?: string | null;
    assigneeName?: string | null;
    updatedAt?: string;
  }[];
}
export function listTasks(input: ListTasksInput): Promise<ListTasksOutput> {
  return api.get<ListTasksOutput>(`/api/public/tasks` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"tasks":{"items":{"props":{"status":{"enum":["pending","in_progress","under_review","completed"]}}}}}}) as ListTasksOutput);
}

export interface ListTeamOutput {
  team: {
    userId: string;
    role: "super_admin" | "admin" | "staff" | "customer" | "__unknown__";
    name: string | null;
    email: string | null;
  }[];
  invitations: {
    id: string;
    email: string;
    role: "super_admin" | "admin" | "staff" | "customer" | "__unknown__";
  }[];
}
export function listTeam(): Promise<ListTeamOutput> {
  return api.get<ListTeamOutput>(`/api/public/team`).then((data) => _knownEnums(data, {"props":{"team":{"items":{"props":{"role":{"enum":["super_admin","admin","staff","customer"]}}}},"invitations":{"items":{"props":{"role":{"enum":["super_admin","admin","staff","customer"]}}}}}}) as ListTeamOutput);
}

export interface ListTicketsOutput {
  tickets: {
    id: string;
    subject: string;
    message: string;
    kind: "support" | "revision" | "__unknown__";
    status: "open" | "in_progress" | "resolved" | "closed" | "__unknown__";
    createdAt: string;
    customerName?: string | null;
    projectTitle?: string | null;
  }[];
}
export function listTickets(): Promise<ListTicketsOutput> {
  return api.get<ListTicketsOutput>(`/api/public/tickets`).then((data) => _knownEnums(data, {"props":{"tickets":{"items":{"props":{"kind":{"enum":["support","revision"]},"status":{"enum":["open","in_progress","resolved","closed"]}}}}}}) as ListTicketsOutput);
}

export interface MarkNotificationsReadInput {
  id?: string;
}
export interface MarkNotificationsReadOutput {
  notifications: {
    id: string;
    title: string;
    body: string | null;
    read: boolean;
    createdAt: string;
  }[];
}
export function markNotificationsRead(input: MarkNotificationsReadInput = {}): Promise<MarkNotificationsReadOutput> {
  return api.post<MarkNotificationsReadOutput>(`/api/public/notifications`, input);
}

export interface RecordPaymentInput {
  invoiceId: string;
  amount: number;
  method: string;
  note: string;
}
export interface RecordPaymentOutput {
  invoice: {
    id: string;
    number: string;
    amount: number;
    currency: string;
    status: "unpaid" | "partial" | "paid" | "cancelled" | "__unknown__";
    issuedOn: string;
    dueOn: string | null;
    projectTitle: string | null;
    customerId?: string;
    customerName?: string | null;
    paidAmount?: number;
  };
}
export function recordPayment(input: RecordPaymentInput): Promise<RecordPaymentOutput> {
  return api.post<RecordPaymentOutput>(`/api/public/payments`, input).then((data) => _knownEnums(data, {"props":{"invoice":{"props":{"status":{"enum":["unpaid","partial","paid","cancelled"]}}}}}) as RecordPaymentOutput);
}

export interface RemoveProjectStaffInput {
  id: string;
  userId: string;
}
export interface RemoveProjectStaffOutput {
  staff: {
    userId: string;
    name: string | null;
  }[];
}
export function removeProjectStaff(input: RemoveProjectStaffInput): Promise<RemoveProjectStaffOutput> {
  const { id, ...rest } = input;
  return api.delete<RemoveProjectStaffOutput>(`/api/public/projects/${encodeURIComponent(String(id))}/staff` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface RevokeInvitationInput {
  id: string;
}
export interface RevokeInvitationOutput {
  ok: boolean;
}
export function revokeInvitation(input: RevokeInvitationInput): Promise<RevokeInvitationOutput> {
  const { id, ...rest } = input;
  return api.delete<RevokeInvitationOutput>(`/api/public/invitations/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface SetInvoiceCancelledInput {
  id: string;
  cancelled: boolean;
}
export interface SetInvoiceCancelledOutput {
  id: string;
  number: string;
  amount: number;
  currency: string;
  status: "unpaid" | "partial" | "paid" | "cancelled" | "__unknown__";
  issuedOn: string;
  dueOn: string | null;
  projectTitle: string | null;
  customerId?: string;
  customerName?: string | null;
  paidAmount?: number;
}
export function setInvoiceCancelled(input: SetInvoiceCancelledInput): Promise<SetInvoiceCancelledOutput> {
  const { id, ...rest } = input;
  return api.patch<SetInvoiceCancelledOutput>(`/api/public/invoices/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"status":{"enum":["unpaid","partial","paid","cancelled"]}}}) as SetInvoiceCancelledOutput);
}

export interface UpdateCustomerInput {
  id: string;
  name: string;
  email: "" | string;
  phone: string;
  businessType: string;
  notes: string;
}
export interface UpdateCustomerOutput {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  businessType: string | null;
  notes: string | null;
  hasAccount: boolean;
}
export function updateCustomer(input: UpdateCustomerInput): Promise<UpdateCustomerOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateCustomerOutput>(`/api/public/customers/${encodeURIComponent(String(id))}`, rest);
}

export interface UpdateEnquiryStatusInput {
  id: string;
  status: "new" | "reviewed" | "consultation" | "quoted" | "won" | "lost";
}
export interface UpdateEnquiryStatusOutput {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  businessType: string | null;
  requirements: string | null;
  budgetRange: string | null;
  message: string | null;
  status: "new" | "reviewed" | "consultation" | "quoted" | "won" | "lost" | "__unknown__";
  createdAt: string;
}
export function updateEnquiryStatus(input: UpdateEnquiryStatusInput): Promise<UpdateEnquiryStatusOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateEnquiryStatusOutput>(`/api/public/enquiries/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"status":{"enum":["new","reviewed","consultation","quoted","won","lost"]}}}) as UpdateEnquiryStatusOutput);
}

export interface UpdatePortfolioItemInput {
  id: string;
  title: string;
  category: string;
  description: string;
  url: string;
  hidden: boolean;
}
export interface UpdatePortfolioItemOutput {
  id: string;
  title: string;
  category: string;
  description: string | null;
  url: string;
  imageKey: string | null;
  hidden: boolean;
  sortOrder: number;
}
export function updatePortfolioItem(input: UpdatePortfolioItemInput): Promise<UpdatePortfolioItemOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdatePortfolioItemOutput>(`/api/public/portfolio/${encodeURIComponent(String(id))}`, rest);
}

export interface UpdateProfileInput {
  name: string;
  phone: string;
}
export interface UpdateProfileOutput {
  role: "super_admin" | "admin" | "staff" | "customer" | "__unknown__";
  name: string | null;
  email: string | null;
  phone?: string | null;
  unreadNotifications?: number;
}
export function updateProfile(input: UpdateProfileInput): Promise<UpdateProfileOutput> {
  return api.patch<UpdateProfileOutput>(`/api/public/me`, input).then((data) => _knownEnums(data, {"props":{"role":{"enum":["super_admin","admin","staff","customer"]}}}) as UpdateProfileOutput);
}

export interface UpdateProjectInput {
  id: string;
  title?: string;
  category?: string;
  description?: string;
  deadline?: "" | string;
  previewUrl?: "" | string;
  liveUrl?: "" | string;
  stage?: number;
  status?: "active" | "on_hold" | "completed";
  customerId?: string;
}
export interface UpdateProjectOutput {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  stage: number;
  status: "active" | "on_hold" | "completed" | "__unknown__";
  previewUrl: string | null;
  liveUrl: string | null;
  deadline: string | null;
  customerName: string | null;
  customerId?: string | null;
}
export function updateProject(input: UpdateProjectInput): Promise<UpdateProjectOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateProjectOutput>(`/api/public/projects/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"status":{"enum":["active","on_hold","completed"]}}}) as UpdateProjectOutput);
}

export interface UpdateTaskStatusInput {
  id: string;
  status: "pending" | "in_progress" | "under_review" | "completed";
}
export interface UpdateTaskStatusOutput {
  id: string;
  projectId: string;
  projectTitle: string | null;
  title: string;
  description: string | null;
  status: "pending" | "in_progress" | "under_review" | "completed" | "__unknown__";
  dueDate: string | null;
  assignedTo?: string | null;
  assigneeName?: string | null;
  updatedAt?: string;
}
export function updateTaskStatus(input: UpdateTaskStatusInput): Promise<UpdateTaskStatusOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateTaskStatusOutput>(`/api/public/tasks/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"status":{"enum":["pending","in_progress","under_review","completed"]}}}) as UpdateTaskStatusOutput);
}

export interface UpdateTicketStatusInput {
  id: string;
  status: "open" | "in_progress" | "resolved" | "closed";
}
export interface UpdateTicketStatusOutput {
  id: string;
  subject: string;
  message: string;
  kind: "support" | "revision" | "__unknown__";
  status: "open" | "in_progress" | "resolved" | "closed" | "__unknown__";
  createdAt: string;
  customerName?: string | null;
  projectTitle?: string | null;
}
export function updateTicketStatus(input: UpdateTicketStatusInput): Promise<UpdateTicketStatusOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateTicketStatusOutput>(`/api/public/tickets/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"kind":{"enum":["support","revision"]},"status":{"enum":["open","in_progress","resolved","closed"]}}}) as UpdateTicketStatusOutput);
}
