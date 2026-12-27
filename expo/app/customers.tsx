import { router } from "expo-router";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useInputStyle } from "@/components/app/form";
import { EmptyNote, LineButton, LoadState, Row } from "@/components/app/parts";
import { listCustomers } from "@/lib/api.gen";
import { useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

export default function Customers() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const input = useInputStyle();
  const state = useApi(listCustomers);
  const [search, setSearch] = useState("");
  const needle = search.trim().toLowerCase();
  const all = state.data?.customers ?? [];
  const shown = needle
    ? all.filter((c) => `${c.name} ${c.email ?? ""} ${c.phone ?? ""} ${c.businessType ?? ""}`.toLowerCase().includes(needle))
    : all;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32 }}
        data={shown}
        keyExtractor={(item) => item.id}
        refreshing={state.loading && !!state.data}
        onRefresh={state.reload}
        renderItem={({ item }) => (
          <View className="mb-stack overflow-hidden rounded-card bg-card">
            <Row
              title={item.name}
              detail={[item.businessType, item.email ?? item.phone, item.hasAccount ? "Uses the app" : "No app account yet"]
                .filter(Boolean)
                .join(" · ")}
              onPress={() => router.push({ pathname: "/customer-form", params: { id: item.id } })}
              last
            />
          </View>
        )}
        ListHeaderComponent={
          <View className="mb-inset gap-item">
            <LineButton label="Add customer" onPress={() => router.push("/customer-form")} />
            {all.length > 5 ? (
              <TextInput
                accessibilityLabel="Search customers"
                placeholder="Search customers"
                placeholderTextColor={colors.mutedForeground}
                value={search}
                onChangeText={setSearch}
                style={input}
              />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          state.data ? (
            <EmptyNote>
              {needle
                ? "No customer matches that search."
                : "No customers yet. Add one with their email, and their projects appear in their app when they sign in with it."}
            </EmptyNote>
          ) : (
            <LoadState state={state} what="the customers" />
          )
        }
      />
    </KeyboardAvoidingView>
  );
}
