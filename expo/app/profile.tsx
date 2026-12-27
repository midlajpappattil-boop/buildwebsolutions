import { router } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { Field, FormScreen } from "@/components/app/form";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { updateProfile } from "@/lib/api.gen";
import { problemText } from "@/lib/format";
import { rememberMe, useMe } from "@/lib/me";
import { ROLE_LABEL } from "@/lib/stages";

export default function Profile() {
  const me = useMe();
  const toast = useToast();
  const [name, setName] = useState(me?.name ?? "");
  const [phone, setPhone] = useState(me?.phone ?? "");
  const [loaded, setLoaded] = useState(!!me);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!me || loaded) return;
    setName(me.name ?? "");
    setPhone(me.phone ?? "");
    setLoaded(true);
  }, [me, loaded]);

  function save() {
    if (name.trim().length < 2) return setProblem("Enter your name.");
    setProblem(null);
    setSaving(true);
    updateProfile({ name: name.trim(), phone: phone.trim() })
      .then((next) => {
        rememberMe(next);
        toast.show({ message: "Profile saved." });
        router.back();
      })
      .catch((error: unknown) => setProblem(problemText(error, "Your profile could not be saved. Try again.")))
      .finally(() => setSaving(false));
  }

  return (
    <FormScreen problem={problem} saving={saving} saveLabel="Save profile" onSave={save}>
      <View className="mb-item">
        <Text variant="caption">Signed in as</Text>
        <Text>{me?.email ?? "No email on this account"}</Text>
        {me ? <Text variant="caption">{ROLE_LABEL[me.role]}</Text> : null}
      </View>
      <Field label="Name" value={name} onChangeText={setName} maxLength={120} autoComplete="name" textContentType="name" />
      <Field
        label="Phone"
        value={phone}
        onChangeText={setPhone}
        maxLength={30}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
      />
    </FormScreen>
  );
}
