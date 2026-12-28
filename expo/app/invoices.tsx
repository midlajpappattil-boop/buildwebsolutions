import { router } from "expo-router";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Chips, Field } from "@/components/app/form";
import { EmptyNote, LineButton, LoadState } from "@/components/app/parts";
import { SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import {
  type ListInvoicesOutput,
  type ListPaymentsOutput,
  listInvoices,
  listPayments,
  recordPayment,
  setInvoiceCancelled,
} from "@/lib/api.gen";
import { day, money, problemText } from "@/lib/format";
import { isAdmin, useMe } from "@/lib/me";
import { useApi } from "@/lib/use-api";

type Invoice = ListInvoicesOutput["invoices"][number];
type Payment = ListPaymentsOutput["payments"][number];
type Item = { kind: "invoice"; invoice: Invoice } | { kind: "payment"; payment: Payment };
const STATUS = { unpaid: "To pay", partial: "Part paid", paid: "Paid", cancelled: "Cancelled", __unknown__: "Other" } as const;
const METHODS = ["UPI", "Bank transfer", "Cash", "Card"] as const;

function InvoiceCard({ invoice, admin, onChanged }: { invoice: Invoice; admin: boolean; onChanged: (next: Invoice) => void }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const remaining = Math.max(0, invoice.amount - (invoice.paidAmount ?? 0));
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<(typeof METHODS)[number]>("UPI");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  function pay() {
    const value = Number((amount || String(remaining)).replace(/[,\s]/g, ""));
    if (!Number.isFinite(value) || value <= 0) return setProblem("Enter the amount received.");
    setProblem(null);
    setBusy(true);
    recordPayment({ invoiceId: invoice.id, amount: value, method, note: "" })
      .then((next) => {
        onChanged(next.invoice);
        setAmount("");
        setOpen(false);
        toast.show({ message: "Payment recorded. The customer is notified." });
      })
      .catch((error: unknown) => setProblem(problemText(error, "The payment could not be recorded. Try again.")))
      .finally(() => setBusy(false));
  }

  function cancel(cancelled: boolean) {
    setBusy(true);
    setInvoiceCancelled({ id: invoice.id, cancelled })
      .then((next) => {
        onChanged(next);
        toast.show({ message: cancelled ? "Invoice cancelled." : "Invoice restored." });
      })
      .catch(() => toast.show({ message: "The invoice could not be changed." }))
      .finally(() => setBusy(false));
  }

  return (
    <View className="mb-item overflow-hidden rounded-card bg-card">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Invoice ${invoice.number}, ${money(invoice.amount, invoice.currency)}, ${STATUS[invoice.status]}`}
        disabled={!admin}
        onPress={() => setOpen((v) => !v)}
        className="flex-row items-center gap-item p-inset active:bg-secondary"
      >
        <View className="flex-1">
          <Text className="font-medium">Invoice {invoice.number}</Text>
          <Text variant="caption" numberOfLines={2}>
            {[admin ? invoice.customerName : null, invoice.projectTitle, `Issued ${day(invoice.issuedOn)}`, invoice.dueOn ? `Due ${day(invoice.dueOn)}` : null]
              .filter(Boolean)
              .join(" · ")}
          </Text>
        </View>
        <View className="items-end">
          <Text className="font-title" style={{ fontVariant: ["tabular-nums"] }}>
            {money(invoice.amount, invoice.currency)}
          </Text>
          <Text variant="caption" className={invoice.status === "paid" ? "text-primary" : undefined}>
            {invoice.status === "partial" ? `${money(remaining, invoice.currency)} left` : STATUS[invoice.status]}
          </Text>
        </View>
      </Pressable>
      {open && admin ? (
        <View className="gap-item px-inset pb-inset">
          {invoice.status === "cancelled" ? (
            <Button variant="tinted" disabled={busy} onPress={() => cancel(false)}>
              Restore invoice
            </Button>
          ) : (
            <>
              {remaining > 0 ? (
                <>
                  <Field
                    label="Amount received"
                    value={amount}
                    onChangeText={setAmount}
                    placeholder={String(remaining)}
                    keyboardType="decimal-pad"
                    maxLength={14}
                  />
                  <Chips options={METHODS.map((m) => ({ label: m, value: m }))} value={method} onChange={setMethod} />
                  {problem ? (
                    <Text accessibilityRole="alert" className="text-[15px] text-destructive">
                      {problem}
                    </Text>
                  ) : null}
                  <Button disabled={busy} onPress={pay}>
                    {busy ? "Saving…" : "Record payment"}
                  </Button>
                </>
              ) : null}
              <Button variant="ghost" disabled={busy} onPress={() => cancel(true)}>
                Cancel invoice
              </Button>
            </>
          )}
        </View>
      ) : null}
    </View>
  );
}

export default function Invoices() {
  const insets = useSafeAreaInsets();
  const me = useMe();
  const admin = isAdmin(me?.role);
  const [show, setShow] = useState<"invoices" | "payments">("invoices");
  const invoices = useApi(listInvoices);
  const payments = useApi(listPayments);
  const state = show === "invoices" ? invoices : payments;

  const items: Item[] =
    show === "invoices"
      ? (invoices.data?.invoices ?? []).map((invoice) => ({ kind: "invoice" as const, invoice }))
      : (payments.data?.payments ?? []).map((payment) => ({ kind: "payment" as const, payment }));

  function changed(next: Invoice) {
    if (invoices.data) invoices.setData({ invoices: invoices.data.invoices.map((i) => (i.id === next.id ? next : i)) });
    payments.reload();
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32 }}
        data={items}
        keyExtractor={(item) => (item.kind === "invoice" ? item.invoice.id : item.payment.id)}
        refreshing={state.loading && !!state.data}
        onRefresh={() => {
          invoices.reload();
          payments.reload();
        }}
        renderItem={({ item }) =>
          item.kind === "invoice" ? (
            <InvoiceCard invoice={item.invoice} admin={admin} onChanged={changed} />
          ) : (
            <View className="mb-item flex-row items-center gap-item rounded-card bg-card p-inset">
              <View className="flex-1">
                <Text className="font-medium">{day(item.payment.paidOn)}</Text>
                <Text variant="caption" numberOfLines={2}>
                  {[admin ? item.payment.customerName : null, item.payment.invoiceNumber ? `Invoice ${item.payment.invoiceNumber}` : null, item.payment.method]
                    .filter(Boolean)
                    .join(" · ") || "Payment"}
                </Text>
              </View>
              <Text className="font-title" style={{ fontVariant: ["tabular-nums"] }}>
                {money(item.payment.amount)}
              </Text>
            </View>
          )
        }
        ListHeaderComponent={
          <View className="mb-inset gap-item">
            {admin ? <LineButton label="New invoice" onPress={() => router.push("/invoice-form")} /> : null}
            <SegmentedControl
              options={[
                { label: "Invoices", value: "invoices" },
                { label: admin ? "Payments" : "Payment history", value: "payments" },
              ]}
              value={show}
              onChange={setShow}
            />
          </View>
        }
        ListEmptyComponent={
          state.data ? (
            <EmptyNote>
              {show === "invoices"
                ? admin
                  ? "No invoices yet. Create one for a customer and it appears in their app."
                  : "No invoices yet. Invoices from BuildWeb Solutions appear here."
                : admin
                  ? "No payments recorded yet. Open an invoice to record one."
                  : "No payments yet. Each payment we receive from you is listed here."}
            </EmptyNote>
          ) : (
            <LoadState state={state} what={show === "invoices" ? "the invoices" : "the payments"} />
          )
        }
      />
    </KeyboardAvoidingView>
  );
}
