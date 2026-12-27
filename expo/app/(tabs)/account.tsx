import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";

import { Group, Row, SectionTitle, useTabScreenPadding } from "@/components/app/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { signOut, useLovableSession } from "@/lib/lovable-auth-phone";
import { forgetMe, isAdmin, useMe } from "@/lib/me";
import { ROLE_LABEL } from "@/lib/stages";

const ISSUER = (process.env.EXPO_PUBLIC_LOVABLE_AUTH_ISSUER ?? "").replace(/\/+$/, "");

export default function Account() {
  const padding = useTabScreenPadding();
  const session = useLovableSession();
  const me = useMe();
  const [accountURL, setAccountURL] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!ISSUER) return;
    fetch(`${ISSUER}/.well-known/openid-configuration`)
      .then((response) => response.json())
      .then((discovery: { account_endpoint?: unknown }) =>
        setAccountURL(typeof discovery.account_endpoint === "string" ? discovery.account_endpoint : null),
      )
      .catch(() => setAccountURL(null));
  }, []);

  const user = session.status === "signedIn" ? session.user : null;
  const role = me?.role;
  const unread = me?.unreadNotifications ?? 0;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, ...padding }}
    >
      <View className="mb-group mt-inset">
        <Text accessibilityRole="header" variant="title" numberOfLines={2}>
          {me?.name ?? user?.name ?? "Account"}
        </Text>
        <Text className="text-muted-foreground" numberOfLines={1}>
          {[me?.email ?? user?.email, role ? ROLE_LABEL[role] : null].filter(Boolean).join(" · ")}
        </Text>
      </View>

      <Group>
        <Row title="Profile" detail="Your name and phone number" onPress={() => router.push("/profile")} />
        <Row
          title="Notifications"
          detail={unread > 0 ? `${unread} unread` : "Nothing new"}
          onPress={() => router.push("/notifications")}
          last
        />
      </Group>

      <SectionTitle>{role === "staff" ? "My work" : "Records"}</SectionTitle>
      <Group>
        {role === "staff" || isAdmin(role) ? <Row title="Tasks" onPress={() => router.push("/tasks")} /> : null}
        {role !== "staff" ? <Row title="Invoices and payments" onPress={() => router.push("/invoices")} /> : null}
        {role !== "staff" ? (
          <Row title={isAdmin(role) ? "Support requests" : "Support and revisions"} onPress={() => router.push("/support")} />
        ) : null}
        <Row title="Our work" detail="Live demo websites" onPress={() => router.push("/work")} last />
      </Group>

      <SectionTitle>Sign-in</SectionTitle>
      <Group>
        {accountURL ? (
          <Row
            title="Manage account"
            detail="Change your password or sign-in details, or delete your account"
            onPress={() => void WebBrowser.openBrowserAsync(accountURL)}
          />
        ) : null}
        <View className="p-inset">
          <Button
            variant="tinted"
            disabled={busy}
            onPress={() => {
              setBusy(true);
              forgetMe();
              signOut().finally(() => setBusy(false));
            }}
          >
            {busy ? "Signing out…" : "Sign out"}
          </Button>
        </View>
      </Group>
    </ScrollView>
  );
}
