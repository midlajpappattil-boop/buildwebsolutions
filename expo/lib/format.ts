import { ApiError } from "./api.gen";
import { BackendUnavailableError } from "./lovable-api";

export function money(amount: number, currency = "INR"): string {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

/** "2027-02-01" as "1 Feb 2027", read as a calendar day, never shifted by the time zone. */
export function day(value: string | null | undefined): string {
  if (!value) return "";
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return value;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export function toDayString(date: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export function fromDayString(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : new Date();
}

/** A plain sentence for a failed save: one per status the screen expects, otherwise the fallback. */
export function problemText(error: unknown, fallback: string, byStatus: Record<number, string> = {}): string {
  if (error instanceof BackendUnavailableError) return "This preview is not connected to the backend.";
  if (error instanceof ApiError) {
    if (byStatus[error.status]) return byStatus[error.status] ?? fallback;
    if (error.status === 401) return "Your sign-in has ended. Sign in again.";
    if (error.status === 403) return "Your account is not allowed to do this.";
    if (error.status === 400) return "Some of the details are not valid. Check them and try again.";
  }
  return fallback;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isEmail = (value: string) => EMAIL.test(value.trim());
export const isUrl = (value: string) => /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(value.trim());
