import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";

import { Chips, Field, FormScreen } from "@/components/app/form";
import { Skeleton } from "@/components/app/parts";
import { useToast } from "@/components/ui/Toast";
import { createPortfolioItem, listManagedPortfolio, updatePortfolioItem } from "@/lib/api.gen";
import { isUrl, problemText } from "@/lib/format";

export default function PortfolioForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const toast = useToast();
  const [ready, setReady] = useState(!id);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [visible, setVisible] = useState<"shown" | "hidden">("shown");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    listManagedPortfolio()
      .then(({ items }) => {
        const found = items.find((item) => item.id === id);
        if (!found) return setProblem("This website could not be found.");
        setTitle(found.title);
        setCategory(found.category);
        setDescription(found.description ?? "");
        setUrl(found.url);
        setVisible(found.hidden ? "hidden" : "shown");
      })
      .catch((error: unknown) => setProblem(problemText(error, "This website could not be loaded.")))
      .finally(() => setReady(true));
  }, [id]);

  function save() {
    if (title.trim().length < 2) return setProblem("Enter the website's name.");
    if (category.trim().length < 2) return setProblem("Enter a category, such as Restaurant.");
    if (!isUrl(url)) return setProblem("The link must start with https://");
    setProblem(null);
    setSaving(true);
    const input = {
      title: title.trim(),
      category: category.trim(),
      description: description.trim(),
      url: url.trim(),
      hidden: visible === "hidden",
    };
    (id ? updatePortfolioItem({ id, ...input }) : createPortfolioItem(input))
      .then(() => {
        toast.show({ message: id ? "Website saved." : "Website added." });
        router.back();
      })
      .catch((error: unknown) => setProblem(problemText(error, "The website could not be saved. Try again.")))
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
    <FormScreen problem={problem} saving={saving} saveLabel={id ? "Save website" : "Add website"} onSave={save}>
      <Field label="Website name" value={title} onChangeText={setTitle} maxLength={120} />
      <Field label="Category" value={category} onChangeText={setCategory} maxLength={80} />
      <Field label="Short description" value={description} onChangeText={setDescription} maxLength={500} multiline />
      <Field
        label="Live demo link"
        value={url}
        onChangeText={setUrl}
        maxLength={500}
        placeholder="https://"
        keyboardType="url"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Chips
        label="Visibility"
        options={[
          { label: "Shown to visitors", value: "shown" as const },
          { label: "Hidden", value: "hidden" as const },
        ]}
        value={visible}
        onChange={setVisible}
      />
    </FormScreen>
  );
}
