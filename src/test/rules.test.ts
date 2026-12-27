import { describe, expect, it } from "vitest";

import { EnquiryInputSchema } from "@/lib/enquiry-schema";
import { canSeeFinance, isAdminRole, PROJECT_STAGES, stageProgress, strongestRole, TASK_STATUSES } from "@/lib/roles";

describe("roles", () => {
  it("treats a person with no role as a customer", () => {
    expect(strongestRole([])).toBe("customer");
  });
  it("picks the strongest role", () => {
    expect(strongestRole(["staff", "super_admin"])).toBe("super_admin");
    expect(strongestRole(["customer", "staff"])).toBe("staff");
  });
  it("keeps staff out of finance and admin areas", () => {
    expect(canSeeFinance("staff")).toBe(false);
    expect(isAdminRole("staff")).toBe(false);
    expect(canSeeFinance("customer")).toBe(true);
    expect(isAdminRole("super_admin")).toBe(true);
  });
});

describe("project workflow", () => {
  it("has the 15 steps from enquiry to maintenance", () => {
    expect(PROJECT_STAGES).toHaveLength(15);
    expect(PROJECT_STAGES[0]).toBe("New enquiry");
    expect(PROJECT_STAGES[14]).toBe("Maintenance");
  });
  it("turns the saved stage into progress", () => {
    expect(stageProgress(15)).toBe(100);
    expect(stageProgress(9)).toBe(60);
  });
  it("uses the four task statuses", () => {
    expect([...TASK_STATUSES]).toEqual(["pending", "in_progress", "under_review", "completed"]);
  });
});

describe("enquiry form", () => {
  const base = { name: "Anu", phone: "+91 73561 41260", email: "", businessType: "", requirements: "", budgetRange: "", message: "", trap: "" };
  it("accepts a name and phone without an email", () => {
    expect(EnquiryInputSchema.safeParse(base).success).toBe(true);
  });
  it("rejects a bad phone number or email", () => {
    expect(EnquiryInputSchema.safeParse({ ...base, phone: "abc" }).success).toBe(false);
    expect(EnquiryInputSchema.safeParse({ ...base, email: "not-an-email" }).success).toBe(false);
  });
});
