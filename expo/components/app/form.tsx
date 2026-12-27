import { SymbolView } from "expo-symbols";
import { type ReactNode, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, type TextInputProps, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DateField } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { fromDayString, toDayString } from "@/lib/format";
import { symbolProps } from "@/lib/symbols";
import { fonts, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { LineButton } from "./parts";

export function useInputStyle() {
  const colors = useThemeColors();
  return {
    backgroundColor: colors.input,
    color: colors.foreground,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 17,
    fontFamily: fonts.body,
    minHeight: 48,
  } as const;
}

/** A labelled text field. */
export function Field({ label, multiline, style, ...props }: TextInputProps & { label: string }) {
  const colors = useThemeColors();
  const input = useInputStyle();
  return (
    <View className="gap-inline">
      <Text variant="caption">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.mutedForeground}
        multiline={multiline}
        style={[input, multiline ? { minHeight: 104, textAlignVertical: "top" } : null, style]}
        {...props}
      />
    </View>
  );
}

type Option<T extends string> = { label: string; value: T; detail?: string | undefined };

/** A few choices, all visible. */
export function Chips<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label?: string;
  options: Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  return (
    <View className="gap-inline">
      {label ? <Text variant="caption">{label}</Text> : null}
      <View className="flex-row flex-wrap gap-stack">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityLabel={option.label}
              accessibilityState={{ selected }}
              onPress={() => onChange(option.value)}
              className={cn(
                "min-h-[44px] min-w-[44px] items-center justify-center rounded-control px-inset active:opacity-80",
                selected ? "bg-primary" : "bg-secondary",
              )}
            >
              <Text className={cn("text-[15px] font-medium", selected ? "text-primary-foreground" : "text-foreground")}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** One choice out of a longer list: closed it shows the pick, open it lists the options, with a search past seven. */
export function Picker<T extends string>({
  label,
  options,
  value,
  onChange,
  placeholder = "Choose",
  empty = "Nothing to choose from yet.",
}: {
  label: string;
  options: Option<T>[];
  value: T | "";
  onChange: (value: T) => void;
  placeholder?: string;
  empty?: string;
}) {
  const colors = useThemeColors();
  const input = useInputStyle();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const current = options.find((option) => option.value === value);
  const needle = search.trim().toLowerCase();
  const shown = (needle ? options.filter((o) => `${o.label} ${o.detail ?? ""}`.toLowerCase().includes(needle)) : options).slice(0, 30);
  return (
    <View className="gap-inline">
      <Text variant="caption">{label}</Text>
      <View className="overflow-hidden rounded-control bg-input">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${current?.label ?? placeholder}`}
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen((v) => !v)}
          className="min-h-[48px] flex-row items-center gap-item px-inset active:opacity-80"
        >
          <Text className={cn("flex-1", !current && "text-muted-foreground")} numberOfLines={1}>
            {current?.label ?? placeholder}
          </Text>
          <SymbolView {...symbolProps(open ? "chevron.up" : "chevron.down")} size={16} tintColor={colors.mutedForeground} />
        </Pressable>
        {open ? (
          <View className="pb-stack">
            {options.length > 7 ? (
              <View className="px-stack pb-stack">
                <TextInput
                  accessibilityLabel={`Search ${label}`}
                  placeholder="Search"
                  placeholderTextColor={colors.mutedForeground}
                  value={search}
                  onChangeText={setSearch}
                  style={{ ...input, backgroundColor: colors.background, minHeight: 44, paddingVertical: 8 }}
                />
              </View>
            ) : null}
            {shown.length === 0 ? (
              <Text variant="caption" className="px-inset py-item">
                {options.length === 0 ? empty : "No match."}
              </Text>
            ) : null}
            {shown.map((option) => (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityState={{ selected: option.value === value }}
                onPress={() => {
                  onChange(option.value);
                  setOpen(false);
                  setSearch("");
                }}
                className="min-h-[48px] flex-row items-center gap-item px-inset py-stack active:bg-secondary"
              >
                <View className="flex-1">
                  <Text className={cn(option.value === value && "font-title text-primary")} numberOfLines={1}>
                    {option.label}
                  </Text>
                  {option.detail ? (
                    <Text variant="caption" numberOfLines={1}>
                      {option.detail}
                    </Text>
                  ) : null}
                </View>
                {option.value === value ? <SymbolView {...symbolProps("checkmark")} size={16} tintColor={colors.primary} /> : null}
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

/** A date that may be left out. The value is "" or a calendar day, "2027-02-01". */
export function OptionalDate({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  if (!value) {
    return (
      <View className="min-h-[48px] flex-row items-center justify-between rounded-control bg-input pl-inset">
        <Text className="flex-1 text-muted-foreground">{label}</Text>
        <Button variant="ghost" onPress={() => onChange(toDayString(new Date()))}>
          Add date
        </Button>
      </View>
    );
  }
  return (
    <View className="rounded-control bg-input pl-inset">
      <View className="flex-row items-center">
        <View className="flex-1">
          <DateField label={label} value={fromDayString(value)} onChange={(date) => onChange(toDayString(date))} />
        </View>
        <Button variant="ghost" onPress={() => onChange("")}>
          Remove
        </Button>
      </View>
    </View>
  );
}

/** A screen that is one form: fields, what is wrong in plain words, and the save action at the end. */
export function FormScreen({
  children,
  problem,
  saving,
  saveLabel,
  savingLabel = "Saving…",
  onSave,
}: {
  children: ReactNode;
  problem: string | null;
  saving: boolean;
  saveLabel: string;
  savingLabel?: string;
  onSave: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32, gap: 12 }}
      >
        {children}
        {problem ? (
          <Text accessibilityRole="alert" className="text-[15px] text-destructive">
            {problem}
          </Text>
        ) : null}
        <View className="mt-item">
          <LineButton label={saving ? savingLabel : saveLabel} onPress={onSave} disabled={saving} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
