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

export interface CreateTicketInput {
  subject: string;
  message: string;
  kind: "support" | "revision";
}
export interface CreateTicketOutput {
  id: string;
  subject: string;
  message: string;
  kind: "support" | "revision" | "__unknown__";
  status: "open" | "in_progress" | "resolved" | "closed" | "__unknown__";
  createdAt: string;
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
  }[];
  tasks: {
    id: string;
    projectId: string;
    projectTitle: string | null;
    title: string;
    description: string | null;
    status: "pending" | "in_progress" | "under_review" | "completed" | "__unknown__";
    dueDate: string | null;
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
}
export function getHome(): Promise<GetHomeOutput> {
  return api.get<GetHomeOutput>(`/api/public/home`).then((data) => _knownEnums(data, {"props":{"role":{"enum":["super_admin","admin","staff","customer"]},"projects":{"items":{"props":{"status":{"enum":["active","on_hold","completed"]}}}},"tasks":{"items":{"props":{"status":{"enum":["pending","in_progress","under_review","completed"]}}}},"enquiries":{"items":{"props":{"status":{"enum":["new","reviewed","consultation","quoted","won","lost"]}}}}}}) as GetHomeOutput);
}

export interface GetMeOutput {
  role: "super_admin" | "admin" | "staff" | "customer" | "__unknown__";
  name: string | null;
  email: string | null;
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
  };
  tasks: {
    id: string;
    projectId: string;
    projectTitle: string | null;
    title: string;
    description: string | null;
    status: "pending" | "in_progress" | "under_review" | "completed" | "__unknown__";
    dueDate: string | null;
  }[];
}
export function getProject(input: GetProjectInput): Promise<GetProjectOutput> {
  const { id, ...rest } = input;
  return api.get<GetProjectOutput>(`/api/public/projects/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"project":{"props":{"status":{"enum":["active","on_hold","completed"]}}},"tasks":{"items":{"props":{"status":{"enum":["pending","in_progress","under_review","completed"]}}}}}}) as GetProjectOutput);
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
  }[];
}
export function listInvoices(): Promise<ListInvoicesOutput> {
  return api.get<ListInvoicesOutput>(`/api/public/invoices`).then((data) => _knownEnums(data, {"props":{"invoices":{"items":{"props":{"status":{"enum":["unpaid","partial","paid","cancelled"]}}}}}}) as ListInvoicesOutput);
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
  }[];
}
export function listProjects(): Promise<ListProjectsOutput> {
  return api.get<ListProjectsOutput>(`/api/public/projects`).then((data) => _knownEnums(data, {"props":{"projects":{"items":{"props":{"status":{"enum":["active","on_hold","completed"]}}}}}}) as ListProjectsOutput);
}

export interface ListTicketsOutput {
  tickets: {
    id: string;
    subject: string;
    message: string;
    kind: "support" | "revision" | "__unknown__";
    status: "open" | "in_progress" | "resolved" | "closed" | "__unknown__";
    createdAt: string;
  }[];
}
export function listTickets(): Promise<ListTicketsOutput> {
  return api.get<ListTicketsOutput>(`/api/public/tickets`).then((data) => _knownEnums(data, {"props":{"tickets":{"items":{"props":{"kind":{"enum":["support","revision"]},"status":{"enum":["open","in_progress","resolved","closed"]}}}}}}) as ListTicketsOutput);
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
}
export function updateTaskStatus(input: UpdateTaskStatusInput): Promise<UpdateTaskStatusOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateTaskStatusOutput>(`/api/public/tasks/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"status":{"enum":["pending","in_progress","under_review","completed"]}}}) as UpdateTaskStatusOutput);
}
