import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";

import { Field, FormScreen } from "@/components/app/form";
import { Skeleton } from "@/components/app/parts";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { createCustomer, listCustomers, updateCustomer } from "@/lib/api.gen";
import { isEmail, problemText } from "@/lib/format";

export default function CustomerForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const toast = useToast();
  const [ready, setReady] = useState(!id);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    listCustomers()
      .then(({ customers }) => {
        const found = customers.find((c) => c.id === id);
        if (!found) return setProblem("This customer could not be found.");
        setName(found.name);
        setEmail(found.email ?? "");
        setPhone(found.phone ?? "");
        setBusinessType(found.businessType ?? "");
        setNotes(found.notes ?? "");
      })
      .catch((error: unknown) => setProblem(problemText(error, "This customer could not be loaded.")))
      .finally(() => setReady(true));
  }, [id]);

  function save() {
    if (name.trim().length < 2) return setProblem("Enter the customer's name.");
    if (email.trim() && !isEmail(email)) return setProblem("That email address does not look right.");
    setProblem(null);
    setSaving(true);
    const input = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      businessType: businessType.trim(),
      notes: notes.trim(),
    };
    (id ? updateCustomer({ id, ...input }) : createCustomer(input))
      .then(() => {
        toast.show({ message: id ? "Customer saved." : "Customer added." });
        router.back();
      })
      .catch((error: unknown) =>
        setProblem(
          problemText(error, "The customer could not be saved. Try again.", {
            409: "A customer with this email already exists.",
          }),
        ),
      )
      .finally(() => setSaving(false));
  }

  if (!ready) {
    return (
      <FormScreen problem={null} saving saveLabel="Save" savingLabel="Loading…" onSave={() => undefined}>
        <Skeleton />
      </FormScreen>
    );
  }

  return (
    <FormScreen problem={problem} saving={saving} saveLabel={id ? "Save customer" : "Add customer"} onSave={save}>
      <Field label="Name" value={name} onChangeText={setName} maxLength={120} />
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        maxLength={255}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Text variant="caption">The customer sees their projects when they sign in to the app with this email.</Text>
      <Field label="Phone" value={phone} onChangeText={setPhone} maxLength={30} keyboardType="phone-pad" />
      <Field label="Business type" value={businessType} onChangeText={setBusinessType} maxLength={100} />
      <Field label="Notes" value={notes} onChangeText={setNotes} maxLength={2000} multiline />
    </FormScreen>
  );
}
