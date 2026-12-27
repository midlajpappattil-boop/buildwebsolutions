// Role rules shared by the website and the phone API.
export type AppRole = "super_admin" | "admin" | "staff" | "customer";

const ORDER: AppRole[] = ["super_admin", "admin", "staff", "customer"];

/** The strongest role a person holds; someone with no role yet is a customer. */
export function strongestRole(roles: readonly string[]): AppRole {
  return ORDER.find((role) => roles.includes(role)) ?? "customer";
}

export function isAdminRole(role: AppRole): boolean {
  return role === "admin" || role === "super_admin";
}

/** Staff may not see finance, user management or admin settings. */
export function canSeeFinance(role: AppRole): boolean {
  return role !== "staff";
}

export const TASK_STATUSES = ["pending", "in_progress", "under_review", "completed"] as const;

export const PROJECT_STAGES = [
  "New enquiry",
  "Enquiry review",
  "Consultation",
  "Proposal and quotation",
  "Customer approval",
  "Advance payment",
  "Project created",
  "Staff assigned",
  "Design and development",
  "Customer review",
  "Revisions",
  "Final approval",
  "Website launch",
  "Final payment",
  "Maintenance",
] as const;

/** Progress shown to customers, from the saved stage (1 to 15). */
export function stageProgress(stage: number): number {
  const clamped = Math.min(Math.max(Math.round(stage), 1), PROJECT_STAGES.length);
  return Math.round((clamped / PROJECT_STAGES.length) * 100);
}
