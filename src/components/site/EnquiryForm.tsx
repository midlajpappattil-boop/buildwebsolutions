import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { BUDGET_RANGES, type EnquiryInput, EnquiryInputSchema } from "@/lib/enquiry-schema";
import { submitEnquiry } from "@/lib/site.functions";

const empty: EnquiryInput = {
  name: "",
  phone: "",
  email: "",
  businessType: "",
  requirements: "",
  budgetRange: "",
  message: "",
  trap: "",
};

export function EnquiryForm({ requirements, onRequirementsChange }: { requirements: string; onRequirementsChange: (v: string) => void }) {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof EnquiryInput, string>>>({});
  const [sent, setSent] = useState(false);
  const send = useServerFn(submitEnquiry);
  const mutation = useMutation({
    mutationFn: (data: EnquiryInput) => send({ data }),
    onSuccess: (result) => {
      if (!result.ok) {
        toast.error("We could not save your enquiry. Please call or WhatsApp us.");
        return;
      }
      setSent(true);
      setForm(empty);
      onRequirementsChange("");
    },
    onError: () => toast.error("We could not send your enquiry. Please try again."),
  });

  const set = (key: keyof EnquiryInput) => (e: { target: { value: string } }) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = EnquiryInputSchema.safeParse({ ...form, requirements });
    if (!parsed.success) {
      const next: Partial<Record<keyof EnquiryInput, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof EnquiryInput | undefined;
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    mutation.mutate(parsed.data);
  }

  if (sent) {
    return (
      <div className="glass rounded-3xl p-8 text-center" role="status">
        <h3 className="text-xl font-semibold">Thank you — your enquiry is with us.</h3>
        <p className="mt-2 text-muted-foreground">We have saved your details and will get in touch.</p>
        <Button variant="outline" className="mt-6" onClick={() => setSent(false)}>
          Send another enquiry
        </Button>
      </div>
    );
  }

  const field = "mt-1.5 bg-background/40";
  return (
    <form onSubmit={submit} noValidate className="glass grid gap-4 rounded-3xl p-6 sm:grid-cols-2 sm:p-8">
      <div>
        <Label htmlFor="enq-name">Customer name</Label>
        <Input id="enq-name" className={field} value={form.name} onChange={set("name")} autoComplete="name" aria-invalid={!!errors.name} />
        {errors.name ? <p className="mt-1 text-sm text-destructive">{errors.name}</p> : null}
      </div>
      <div>
        <Label htmlFor="enq-phone">Phone number</Label>
        <Input id="enq-phone" className={field} type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" aria-invalid={!!errors.phone} />
        {errors.phone ? <p className="mt-1 text-sm text-destructive">{errors.phone}</p> : null}
      </div>
      <div>
        <Label htmlFor="enq-email">Email (optional)</Label>
        <Input id="enq-email" className={field} type="email" value={form.email} onChange={set("email")} autoComplete="email" aria-invalid={!!errors.email} />
        {errors.email ? <p className="mt-1 text-sm text-destructive">{errors.email}</p> : null}
      </div>
      <div>
        <Label htmlFor="enq-business">Business type</Label>
        <Input id="enq-business" className={field} value={form.businessType} onChange={set("businessType")} placeholder="Shop, restaurant, pharmacy…" />
      </div>
      <div>
        <Label htmlFor="enq-req">Website requirements</Label>
        <Input id="enq-req" className={field} value={requirements} onChange={(e) => onRequirementsChange(e.target.value)} placeholder="What should the website do?" />
      </div>
      <div>
        <Label htmlFor="enq-budget">Budget range</Label>
        <Select value={form.budgetRange} onValueChange={(v) => setForm((prev) => ({ ...prev, budgetRange: v }))}>
          <SelectTrigger id="enq-budget" className={`${field} w-full`}>
            <SelectValue placeholder="Choose a range" />
          </SelectTrigger>
          <SelectContent>
            {BUDGET_RANGES.map((range) => (
              <SelectItem key={range} value={range}>
                {range}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="sm:col-span-2">
        <Label htmlFor="enq-message">Message</Label>
        <Textarea id="enq-message" className={field} rows={4} value={form.message} onChange={set("message")} />
      </div>
      <input type="text" name="company_website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={form.trap} onChange={set("trap")} />
      <div className="sm:col-span-2">
        <Button type="submit" disabled={mutation.isPending} className="w-full bg-brand text-primary-foreground shadow-glow hover:opacity-90 sm:w-auto">
          {mutation.isPending ? "Sending…" : "Get a Free Quote"}
        </Button>
      </div>
    </form>
  );
}
