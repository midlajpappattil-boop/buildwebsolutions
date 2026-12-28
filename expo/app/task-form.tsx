import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";

import { Field, FormScreen, OptionalDate, Picker } from "@/components/app/form";
import { useToast } from "@/components/ui/Toast";
import { createTask, type ListTeamOutput, listTeam } from "@/lib/api.gen";
import { problemText } from "@/lib/format";
import { ROLE_LABEL } from "@/lib/stages";

export default function TaskForm() {
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const toast = useToast();
  const [team, setTeam] = useState<ListTeamOutput["team"]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    listTeam()
      .then((next) => setTeam(next.team.filter((m, i, all) => all.findIndex((x) => x.userId === m.userId) === i)))
      .catch(() => undefined);
  }, []);

  function save() {
    if (title.trim().length < 2) return setProblem("Give the task a title.");
    setProblem(null);
    setSaving(true);
    createTask({ projectId, title: title.trim(), description: description.trim(), assignedTo, dueDate })
      .then(() => {
        toast.show({ message: assignedTo ? "Task added. The assignee is notified." : "Task added." });
        router.back();
      })
      .catch((error: unknown) => setProblem(problemText(error, "The task could not be saved. Try again.")))
      .finally(() => setSaving(false));
  }

  return (
    <FormScreen problem={problem} saving={saving} saveLabel="Add task" onSave={save}>
      <Field label="Task" value={title} onChangeText={setTitle} maxLength={150} />
      <Field label="Details" value={description} onChangeText={setDescription} maxLength={2000} multiline />
      <Picker
        label="Assign to"
        options={team.map((m) => ({ label: m.name ?? m.email ?? "Team member", value: m.userId, detail: ROLE_LABEL[m.role] }))}
        value={assignedTo}
        onChange={setAssignedTo}
        placeholder="Nobody yet"
        empty="No team members yet. Invite staff under Team."
      />
      <OptionalDate label="Deadline" value={dueDate} onChange={setDueDate} />
    </FormScreen>
  );
}
