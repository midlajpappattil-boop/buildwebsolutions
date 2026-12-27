// The fifteen steps every BuildWeb Solutions project moves through.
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

export function stageName(stage: number): string {
  return PROJECT_STAGES[Math.min(Math.max(stage, 1), PROJECT_STAGES.length) - 1] ?? "";
}

export function stageProgress(stage: number): number {
  return Math.min(Math.max(stage, 1), PROJECT_STAGES.length) / PROJECT_STAGES.length;
}

export const TASK_STATUS_LABEL = {
  pending: "Pending",
  in_progress: "In Progress",
  under_review: "Under Review",
  completed: "Completed",
  __unknown__: "Other",
} as const;

export const ROLE_LABEL = {
  super_admin: "Super admin",
  admin: "Admin",
  staff: "Staff",
  customer: "Customer",
  __unknown__: "Member",
} as const;
