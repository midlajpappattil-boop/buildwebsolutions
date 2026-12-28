import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";

import { Field, FormScreen, OptionalDate, Picker } from "@/components/app/form";
import { Skeleton } from "@/components/app/parts";
import { useToast } from "@/components/ui/Toast";
import { createProject, getProject, type ListCustomersOutput, listCustomers, updateProject } from "@/lib/api.gen";
import { isUrl, problemText } from "@/lib/format";

export default function ProjectForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const toast = useToast();
  const [ready, setReady] = useState(false);
  const [customers, setCustomers] = useState<ListCustomersOutput["customers"]>([]);
  const [customerId, setCustomerId] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [liveUrl, setLiveUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([listCustomers(), id ? getProject({ id }) : null])
      .then(([list, detail]) => {
        setCustomers(list.customers);
        if (!detail) return;
        const p = detail.project;
        setCustomerId(p.customerId ?? "");
        setTitle(p.title);
        setCategory(p.category ?? "");
        setDescription(p.description ?? "");
        setDeadline(p.deadline ?? "");
        setPreviewUrl(p.previewUrl ?? "");
        setLiveUrl(p.liveUrl ?? "");
      })
      .catch((error: unknown) => setProblem(problemText(error, "The form could not be loaded. Go back and try again.")))
      .finally(() => setReady(true));
  }, [id]);

  function save() {
    if (!customerId) return setProblem("Choose the customer this project is for.");
    if (title.trim().length < 2) return setProblem("Give the project a title.");
    if (previewUrl.trim() && !isUrl(previewUrl)) return setProblem("The preview link must start with https://");
    if (liveUrl.trim() && !isUrl(liveUrl)) return setProblem("The live website link must start with https://");
    setProblem(null);
    setSaving(true);
    const input = {
      customerId,
      title: title.trim(),
      category: category.trim(),
      description: description.trim(),
      deadline,
      previewUrl: previewUrl.trim(),
      liveUrl: liveUrl.trim(),
    };
    (id ? updateProject({ id, ...input }) : createProject(input))
      .then((project) => {
        toast.show({ message: id ? "Project saved." : "Project created. The customer can see it now." });
        if (id) router.back();
        else router.replace({ pathname: "/project/[id]", params: { id: project.id } });
      })
      .catch((error: unknown) => setProblem(problemText(error, "The project could not be saved. Try again.")))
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
    <FormScreen problem={problem} saving={saving} saveLabel={id ? "Save project" : "Create project"} onSave={save}>
      <Picker
        label="Customer"
        options={customers.map((c) => ({ label: c.name, value: c.id, detail: c.email ?? c.phone ?? undefined }))}
        value={customerId}
        onChange={setCustomerId}
        placeholder="Choose a customer"
        empty="No customers yet. Add one under Customers first."
      />
      <Field label="Project title" value={title} onChangeText={setTitle} maxLength={150} />
      <Field label="Category" value={category} onChangeText={setCategory} maxLength={100} placeholder="Shop, restaurant, clinic…" />
      <Field label="Description" value={description} onChangeText={setDescription} maxLength={2000} multiline />
      <OptionalDate label="Deadline" value={deadline} onChange={setDeadline} />
      <Field
        label="Website preview link"
        value={previewUrl}
        onChangeText={setPreviewUrl}
        maxLength={500}
        placeholder="https://"
        keyboardType="url"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Field
        label="Live website link"
        value={liveUrl}
        onChangeText={setLiveUrl}
        maxLength={500}
        placeholder="https://"
        keyboardType="url"
        autoCapitalize="none"
        autoCorrect={false}
      />
    </FormScreen>
  );
}
