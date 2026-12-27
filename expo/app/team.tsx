import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Chips, Field } from "@/components/app/form";
import { EmptyNote, LineButton, LoadState } from "@/components/app/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { inviteTeamMember, type ListTeamOutput, listTeam, revokeInvitation } from "@/lib/api.gen";
import { isEmail, problemText } from "@/lib/format";
import { useMe } from "@/lib/me";
import { ROLE_LABEL } from "@/lib/stages";
import { useApi } from "@/lib/use-api";

type Member = ListTeamOutput["team"][number];
type Invitation = ListTeamOutput["invitations"][number];
type Item = { kind: "member"; member: Member } | { kind: "invitation"; invitation: Invitation };

export default function Team() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const me = useMe();
  const state = useApi(listTeam);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"staff" | "admin">("staff");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const items: Item[] = state.data
    ? [
        ...state.data.invitations.map((invitation) => ({ kind: "invitation" as const, invitation })),
        ...state.data.team.map((member) => ({ kind: "member" as const, member })),
      ]
    : [];

  function invite() {
    if (!isEmail(email)) return setProblem("Enter the person's email address.");
    setProblem(null);
    setSending(true);
    inviteTeamMember({ email: email.trim(), role })
      .then((invitation) => {
        if (state.data) state.setData({ ...state.data, invitations: [invitation, ...state.data.invitations] });
        setEmail("");
        toast.show({ message: "Invitation saved." });
      })
      .catch((error: unknown) =>
        setProblem(
          problemText(error, "The invitation could not be saved. Try again.", {
            403: "Only the super admin can add admins.",
            409: "This person already has a pending invitation.",
          }),
        ),
      )
      .finally(() => setSending(false));
  }

  function revoke(invitation: Invitation) {
    const before = state.data;
    if (!before) return;
    state.setData({ ...before, invitations: before.invitations.filter((i) => i.id !== invitation.id) });
    revokeInvitation({ id: invitation.id }).catch(() => {
      state.setData(before);
      toast.show({ message: "The invitation could not be removed." });
    });
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32 }}
        data={items}
        keyExtractor={(item) => (item.kind === "member" ? `m-${item.member.userId}-${item.member.role}` : `i-${item.invitation.id}`)}
        refreshing={state.loading && !!state.data}
        onRefresh={state.reload}
        renderItem={({ item }) =>
          item.kind === "member" ? (
            <View className="mb-stack rounded-card bg-card p-inset">
              <Text className="font-medium" numberOfLines={1}>
                {item.member.name ?? item.member.email ?? "Team member"}
              </Text>
              <Text variant="caption" numberOfLines={1}>
                {[ROLE_LABEL[item.member.role], item.member.name ? item.member.email : null].filter(Boolean).join(" · ")}
              </Text>
            </View>
          ) : (
            <View className="mb-stack flex-row items-center gap-item rounded-card bg-card py-stack pl-inset pr-stack">
              <View className="flex-1">
                <Text className="font-medium" numberOfLines={1}>
                  {item.invitation.email}
                </Text>
                <Text variant="caption">{`Invited as ${ROLE_LABEL[item.invitation.role].toLowerCase()} · not signed in yet`}</Text>
              </View>
              <Button variant="ghost" onPress={() => revoke(item.invitation)}>
                Remove
              </Button>
            </View>
          )
        }
        ListHeaderComponent={
          <View className="mb-group gap-item">
            <Field
              label="Invite by email"
              value={email}
              onChangeText={setEmail}
              placeholder="name@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={255}
            />
            <Chips
              options={[
                { label: "Staff", value: "staff" as const },
                ...(me?.role === "super_admin" ? [{ label: "Admin", value: "admin" as const }] : []),
              ]}
              value={role}
              onChange={setRole}
            />
            <Text variant="caption">
              They get this role the first time they sign in to the app or website with this email. Nobody can give themselves a
              role.
            </Text>
            {problem ? (
              <Text accessibilityRole="alert" className="text-[15px] text-destructive">
                {problem}
              </Text>
            ) : null}
            <LineButton label={sending ? "Saving…" : "Invite"} onPress={invite} disabled={sending} />
          </View>
        }
        ListEmptyComponent={state.data ? <EmptyNote>No team members yet.</EmptyNote> : <LoadState state={state} what="the team" />}
      />
    </KeyboardAvoidingView>
  );
}
