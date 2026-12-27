// The enquiry form's rules, shared by the form and the server.
import { z } from "zod";

export const BUDGET_RANGES = ["Under ₹10,000", "₹10,000 – ₹25,000", "₹25,000 – ₹50,000", "Above ₹50,000", "Not sure yet"] as const;

export const EnquiryInputSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(100),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s-]{7,20}$/, "Enter a valid phone number"),
  email: z.union([z.literal(""), z.email("Enter a valid email").max(255)]),
  businessType: z.string().trim().max(100),
  requirements: z.string().trim().max(1000),
  budgetRange: z.string().trim().max(50),
  message: z.string().trim().max(2000),
  // Hidden field a person leaves empty.
  trap: z.string().max(200),
});

export type EnquiryInput = z.infer<typeof EnquiryInputSchema>;
