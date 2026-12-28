import { router } from "expo-router";
import { useEffect, useState } from "react";

import { Field, FormScreen, OptionalDate, Picker } from "@/components/app/form";
import { Skeleton } from "@/components/app/parts";
import { useToast } from "@/components/ui/Toast";
import { createInvoice, type ListCustomersOutput, type ListProjectsOutput, listCustomers, listProjects } from "@/lib/api.gen";
import { problemText } from "@/lib/format";

export default function InvoiceForm() {
  const toast = useToast();
  const [ready, setReady] = useState(false);
  const [customers, setCustomers] = useState<ListCustomersOutput["customers"]>([]);
  const [projects, setProjects] = useState<ListProjectsOutput["projects"]>([]);
  const [customerId, setCustomerId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [amount, setAmount] = useState("");
  const [dueOn, setDueOn] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([listCustomers(), listProjects()])
      .then(([c, p]) => {
        setCustomers(c.customers);
        setProjects(p.projects);
      })
      .catch((error: unknown) => setProblem(problemText(error, "The form could not be loaded. Go back and try again.")))
      .finally(() => setReady(true));
  }, []);

  function save() {
    const value = Number(amount.replace(/[,\s]/g, ""));
    if (!customerId) return setProblem("Choose the customer to invoice.");
    if (!Number.isFinite(value) || value <= 0) return setProblem("Enter the invoice amount.");
    setProblem(null);
    setSaving(true);
    createInvoice({ customerId, projectId, amount: value, dueOn, notes: notes.trim() })
      .then((invoice) => {
        toast.show({ message: `Invoice ${invoice.number} created.` });
        router.back();
      })
      .catch((error: unknown) => setProblem(problemText(error, "The invoice could not be saved. Try again.")))
      .finally(() => setSaving(false));
  }

  if (!ready) {
    return (
      <FormScreen problem={null} saving saveLabel="Save" savingLabel="Loading…" onSave={() => undefined}>
        <Skeleton />
      </FormScreen>
    );
  }

  const own = projects.filter((p) => p.customerId === customerId);
  return (
    <FormScreen problem={problem} saving={saving} saveLabel="Create invoice" onSave={save}>
      <Picker
        label="Customer"
        options={customers.map((c) => ({ label: c.name, value: c.id, detail: c.email ?? c.phone ?? undefined }))}
        value={customerId}
        onChange={(next) => {
          setCustomerId(next);
          setProjectId("");
        }}
        placeholder="Choose a customer"
        empty="No customers yet. Add one under Customers first."
      />
      {customerId ? (
        <Picker
          label="Project (optional)"
          options={own.map((p) => ({ label: p.title, value: p.id }))}
          value={projectId}
          onChange={setProjectId}
          placeholder="No project"
          empty="This customer has no projects yet."
        />
      ) : null}
      <Field label="Amount in rupees" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" maxLength={14} placeholder="0" />
      <OptionalDate label="Due date" value={dueOn} onChange={setDueOn} />
      <Field label="Notes" value={notes} onChangeText={setNotes} maxLength={2000} multiline />
    </FormScreen>
  );
}
