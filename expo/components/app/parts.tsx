import { LinearGradient } from "expo-linear-gradient";
import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { symbolProps } from "@/lib/symbols";
import { line, useThemeColors } from "@/lib/theme";
import type { ApiState } from "@/lib/use-api";
import { cn } from "@/lib/utils";

/** Padding for a tab screen's scroll content, per platform (the native iOS tab bar insets it itself). */
export function useTabScreenPadding(): { paddingTop?: number; paddingBottom?: number } {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  if (Platform.OS === "ios") return {};
  if (Platform.OS === "android") return { paddingTop: insets.top };
  return { paddingTop: insets.top, paddingBottom: clearance };
}

export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <View className="gap-item" accessibilityLabel="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} className="h-[64px] rounded-card bg-muted" />
      ))}
    </View>
  );
}

/** What a screen shows while its request waits or after it fails; returns null once there is data. */
export function LoadState<T>({ state, what }: { state: ApiState<T>; what: string }) {
  if (state.data) return null;
  if (state.loading) return <Skeleton />;
  return (
    <View className="items-center gap-item rounded-card bg-card p-inset">
      <Text className="text-center">
        {state.error === "unavailable" ? "This preview is not connected to the backend." : `We could not load ${what}.`}
      </Text>
      {state.error === "failed" ? (
        <Button variant="tinted" onPress={state.reload}>
          Try again
        </Button>
      ) : null}
    </View>
  );
}

export function EmptyNote({ children }: { children: string }) {
  return (
    <View className="rounded-card bg-card p-inset">
      <Text className="text-center text-muted-foreground">{children}</Text>
    </View>
  );
}

export function SectionTitle({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" variant="subtitle" className="mb-item mt-group">
      {children}
    </Text>
  );
}

/** A list row: the whole row is the target. */
export function Row({
  title,
  detail,
  trailing,
  onPress,
  last,
}: {
  title: string;
  detail?: string | undefined;
  trailing?: ReactNode;
  onPress?: (() => void) | undefined;
  last?: boolean;
}) {
  const colors = useThemeColors();
  const body = (
    <View className={cn("min-h-[56px] flex-row items-center gap-item px-inset py-item", !last && "border-b-hairline border-border")}>
      <View className="flex-1">
        <Text className="font-medium" numberOfLines={2}>
          {title}
        </Text>
        {detail ? (
          <Text variant="caption" numberOfLines={2}>
            {detail}
          </Text>
        ) : null}
      </View>
      {trailing ?? (onPress ? <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={colors.mutedForeground} /> : null)}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="active:bg-secondary">
      {body}
    </Pressable>
  );
}

export function Group({ children }: { children: ReactNode }) {
  return <View className="overflow-hidden rounded-card bg-card">{children}</View>;
}

/** The primary action wears the logo line's blue-to-cyan. */
export function LineButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      className={cn("overflow-hidden rounded-control active:opacity-80", disabled && "opacity-60")}
    >
      <LinearGradient
        colors={[line.blue, line.cyan]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={{ minHeight: 52, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 }}
      >
        <Text className="font-title text-primary-foreground">{label}</Text>
      </LinearGradient>
    </Pressable>
  );
}
