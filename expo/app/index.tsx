import { Image } from "expo-image";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LineButton } from "@/components/app/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { LovableAuthError, signIn, useLovableSession } from "@/lib/lovable-auth-phone";
import { useThemeColors } from "@/lib/theme";

function messageFor(error: unknown): string {
  if (!(error instanceof LovableAuthError)) return "Something went wrong. Try again.";
  switch (error.code) {
    case "web_preview":
      return "Your browser blocked the sign-in window. Allow pop-ups, then try again.";
    case "native_module_missing":
      return "This version of the app is older than sign-in. Install the latest version, then try again.";
    case "not_configured":
      return "Sign-in is not set up in this version of the app.";
    case "network":
      return "Could not reach the sign-in service. Check your connection, then try again.";
    default:
      return "Sign-in did not complete. Try again.";
  }
}

/** The door: the logo, the name once as a wordmark, sign in, and a way to look around without an account. */
export default function Welcome() {
  const session = useLovableSession();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  if (session.status === "signedIn") return <Redirect href="/home" />;

  const shownError = error ?? (session.status === "signedOut" ? session.error : null);

  function start() {
    // signIn runs straight from the tap so the browser allows its window.
    const pending = signIn();
    setBusy(true);
    setError(null);
    pending.catch((caught: unknown) => setError(caught)).finally(() => setBusy(false));
  }

  return (
    <View className="flex-1 bg-background px-margin" style={{ paddingTop: insets.top + 48, paddingBottom: insets.bottom + 20 }}>
      <View className="flex-1 items-center justify-center">
        <Image
          source={require("../assets/logo.png")}
          accessibilityLabel="BuildWeb Solutions logo"
          contentFit="cover"
          style={{ width: 220, height: 220, borderRadius: 110 }}
        />
        <Text accessibilityRole="header" className="mt-group text-center font-title text-[28px] leading-[34px]">
          BuildWeb Solutions
        </Text>
        <Text className="mt-stack text-center text-muted-foreground">We Build Your Digital Future.</Text>
      </View>
      {session.status === "loading" ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <View className="gap-item">
          {shownError ? (
            <Text accessibilityRole="alert" className="text-center text-destructive">
              {messageFor(shownError)}
            </Text>
          ) : null}
          <LineButton label={busy ? "Opening sign-in…" : "Sign in"} onPress={start} disabled={busy} />
          <Button variant="ghost" onPress={() => router.push("/work")}>
            See our work
          </Button>
        </View>
      )}
    </View>
  );
}
