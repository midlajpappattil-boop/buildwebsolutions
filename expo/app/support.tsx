import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Chips, Field, Picker } from "@/components/app/form";
import { EmptyNote, LineButton, LoadState, Row } from "@/components/app/parts";
import { SegmentedControl } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import {
  createTicket,
  type ListProjectsOutput,
  type ListTicketsOutput,
  listProjects,
  listTickets,
  updateTicketStatus,
} from "@/lib/api.gen";
import { problemText } from "@/lib/format";
import { isAdmin, useMe } from "@/lib/me";
import { useApi } from "@/lib/use-api";

type Ticket = ListTicketsOutput["tickets"][number];
const STATUSES = ["open", "in_progress", "resolved", "closed"] as const;
const STATUS = { open: "Open", in_progress: "In progress", resolved: "Resolved", closed: "Closed", __unknown__: "Other" } as const;
const KIND = { support: "Support", revision: "Revision", __unknown__: "Request" } as const;

function TicketCard({ ticket, admin, onStatus }: { ticket: Ticket; admin: boolean; onStatus: (status: (typeof STATUSES)[number]) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <View className="mb-item overflow-hidden rounded-card bg-card">
      <Row
        title={ticket.subject}
        detail={[admin ? ticket.customerName : null, KIND[ticket.kind], ticket.projectTitle, new Date(ticket.createdAt).toLocaleDateString()]
          .filter(Boolean)
          .join(" · ")}
        trailing={
          <Text variant="caption" className="font-medium text-primary">
            {STATUS[ticket.status]}
          </Text>
        }
        onPress={() => setOpen((v) => !v)}
        last
      />
      {open ? (
        <View className="gap-item px-inset pb-inset">
          <Text className="text-[15px] text-muted-foreground">{ticket.message}</Text>
          {admin ? (
            <Chips
              label="Status"
              options={STATUSES.map((status) => ({ label: STATUS[status], value: status }))}
              value={ticket.status === "__unknown__" ? null : ticket.status}
              onChange={onStatus}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export default function Support() {
  const params = useLocalSearchParams<{ projectId?: string; kind?: string }>();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const me = useMe();
  const admin = isAdmin(me?.role);
  const tickets = useApi(listTickets);
  const [projects, setProjects] = useState<ListProjectsOutput["projects"]>([]);
  const [kind, setKind] = useState<"support" | "revision">(params.kind === "revision" ? "revision" : "support");
  const [projectId, setProjectId] = useState(params.projectId ?? "");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!me || admin) return;
    listProjects()
      .then((next) => setProjects(next.projects))
      .catch(() => undefined);
  }, [me, admin]);

  function send() {
    if (subject.trim().length < 3 || message.trim().length < 5) {
      setProblem("Add a short subject and a few words about what you need.");
      return;
    }
    setProblem(null);
    setSending(true);
    createTicket({ subject: subject.trim(), message: message.trim(), kind, ...(projectId ? { projectId } : {}) })
      .then((ticket) => {
        tickets.setData({ tickets: [ticket, ...(tickets.data?.tickets ?? [])] });
        setSubject("");
        setMessage("");
        toast.show({ message: "Your request was sent. We are notified." });
      })
      .catch((error: unknown) =>
        setProblem(
          problemText(error, "Your request could not be sent. Try again.", {
            403: "Your account has no customer record yet. Pull down on Today to refresh, then try again.",
          }),
        ),
      )
      .finally(() => setSending(false));
  }

  function setStatus(ticket: Ticket, status: (typeof STATUSES)[number]) {
    const before = tickets.data;
    if (!before || status === ticket.status) return;
    tickets.setData({ tickets: before.tickets.map((t) => (t.id === ticket.id ? { ...t, status } : t)) });
    updateTicketStatus({ id: ticket.id, status })
      .then(() => toast.show({ message: "Status saved. The customer is notified." }))
      .catch(() => {
        tickets.setData(before);
        toast.show({ message: "The request could not be updated." });
      });
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32 }}
        data={tickets.data?.tickets ?? []}
        keyExtractor={(item) => item.id}
        refreshing={tickets.loading && !!tickets.data}
        onRefresh={tickets.reload}
        renderItem={({ item }) => <TicketCard ticket={item} admin={admin} onStatus={(status) => setStatus(item, status)} />}
        ListHeaderComponent={
          !me || admin ? undefined : (
            <View className="mb-group gap-item">
              <SegmentedControl
                options={[
                  { label: "Support", value: "support" },
                  { label: "Revision", value: "revision" },
                ]}
                value={kind}
                onChange={setKind}
              />
              {projects.length > 0 ? (
                <Picker
                  label="Project (optional)"
                  options={projects.map((p) => ({ label: p.title, value: p.id }))}
                  value={projectId}
                  onChange={setProjectId}
                  placeholder="No project"
                />
              ) : null}
              <Field label="Subject" value={subject} onChangeText={setSubject} maxLength={120} />
              <Field
                label={kind === "revision" ? "What should we change?" : "What do you need?"}
                value={message}
                onChangeText={setMessage}
                maxLength={2000}
                multiline
              />
              {problem ? (
                <Text accessibilityRole="alert" className="text-[15px] text-destructive">
                  {problem}
                </Text>
              ) : null}
              <LineButton label={sending ? "Sending…" : "Send request"} onPress={send} disabled={sending} />
              <Text accessibilityRole="header" variant="subtitle" className="mt-group">
                Your requests
              </Text>
            </View>
          )
        }
        ListEmptyComponent={
          tickets.data ? (
            <EmptyNote>
              {admin ? "No requests yet. Support and revision requests from customers appear here." : "No requests yet."}
            </EmptyNote>
          ) : (
            <LoadState state={tickets} what="the requests" />
          )
        }
      />
    </KeyboardAvoidingView>
  );
}
