import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyNote, LineButton, LoadState } from "@/components/app/parts";
import { SegmentedControl } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { ApiError, createTicket, listTickets } from "@/lib/api.gen";
import { fonts, useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

const STATUS = { open: "Open", in_progress: "In progress", resolved: "Resolved", closed: "Closed", __unknown__: "Other" } as const;
const KIND = { support: "Support", revision: "Revision", __unknown__: "Request" } as const;

export default function Support() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const toast = useToast();
  const tickets = useApi(listTickets);
  const [kind, setKind] = useState<"support" | "revision">("support");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  function send() {
    if (subject.trim().length < 3 || message.trim().length < 5) {
      setProblem("Add a short subject and a few words about what you need.");
      return;
    }
    setProblem(null);
    setSending(true);
    createTicket({ subject: subject.trim(), message: message.trim(), kind })
      .then((ticket) => {
        tickets.setData({ tickets: [ticket, ...(tickets.data?.tickets ?? [])] });
        setSubject("");
        setMessage("");
        toast.show({ message: "Your request was sent." });
      })
      .catch((caught: unknown) => {
        setProblem(
          caught instanceof ApiError && caught.status === 403
            ? "Your account is not linked to a customer record yet. Ask BuildWeb Solutions to add your email."
            : "Your request could not be sent. Try again.",
        );
      })
      .finally(() => setSending(false));
  }

  const input = {
    backgroundColor: colors.input,
    color: colors.foreground,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 17,
    fontFamily: fonts.body,
    minHeight: 48,
  } as const;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32 }}
        data={tickets.data?.tickets ?? []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View className="mb-item rounded-card bg-card p-inset">
            <View className="flex-row items-center gap-item">
              <Text className="flex-1 font-medium" numberOfLines={2}>
                {item.subject}
              </Text>
              <Text variant="caption" className="text-primary">
                {STATUS[item.status]}
              </Text>
            </View>
            <Text variant="caption" className="mt-inline">
              {KIND[item.kind]} · {new Date(item.createdAt).toLocaleDateString()}
            </Text>
            <Text className="mt-stack text-[15px] text-muted-foreground">{item.message}</Text>
          </View>
        )}
        ListHeaderComponent={
          <View className="mb-group gap-item">
            <SegmentedControl
              options={[
                { label: "Support", value: "support" },
                { label: "Revision", value: "revision" },
              ]}
              value={kind}
              onChange={setKind}
            />
            <TextInput
              accessibilityLabel="Subject"
              placeholder="Subject"
              placeholderTextColor={colors.mutedForeground}
              value={subject}
              onChangeText={setSubject}
              maxLength={120}
              style={input}
            />
            <TextInput
              accessibilityLabel="What do you need?"
              placeholder="What do you need?"
              placeholderTextColor={colors.mutedForeground}
              value={message}
              onChangeText={setMessage}
              maxLength={2000}
              multiline
              style={{ ...input, minHeight: 112, textAlignVertical: "top" }}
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
        }
        ListEmptyComponent={tickets.data ? <EmptyNote>No requests yet.</EmptyNote> : <LoadState state={tickets} what="your requests" />}
      />
    </KeyboardAvoidingView>
  );
}
