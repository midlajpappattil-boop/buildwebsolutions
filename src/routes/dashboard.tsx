import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";

import { ManageAccountControl, SignOutControl } from "@/components/site/AuthControls";
import { Logo } from "@/components/site/Logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { lovable } from "@/integrations/lovable-client";
import { createCustomer, createProject, createTask, getAdminData, inviteTeamMember, setProjectStage } from "@/lib/admin.functions";
import { getDashboard, setEnquiryStatus, setTaskStatus } from "@/lib/dashboard.functions";
import { type AppRole, canSeeFinance, isAdminRole, PROJECT_STAGES, stageProgress } from "@/lib/roles";

export const Route = createFileRoute("/dashboard")({
  beforeLoad: ({ context }) => {
    if (!context.session) throw redirect({ to: "/login" });
  },
  head: () => ({
    meta: [
      { title: "Dashboard — BuildWeb Solutions" },
      { name: "description", content: "Your BuildWeb Solutions projects, tasks, invoices and support." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Dashboard — BuildWeb Solutions" },
      { property: "og:description", content: "Your BuildWeb Solutions dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

type Dash = Awaited<ReturnType<typeof getDashboard>>;
type Admin = Awaited<ReturnType<typeof getAdminData>>;
type Option = { value: string; label: string };
type TaskStatus = Dash["tasks"][number]["status"];
type EnquiryStatus = Dash["enquiries"][number]["status"];

const ROLE_LABEL: Record<AppRole, string> = { super_admin: "Super admin", admin: "Admin", staff: "Staff", customer: "Customer" };
const TASK_LABEL: Option[] = [
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In Progress" },
  { value: "under_review", label: "Under Review" },
  { value: "completed", label: "Completed" },
];
const ENQUIRY_LABEL: Option[] = [
  { value: "new", label: "New" },
  { value: "reviewed", label: "Reviewed" },
  { value: "consultation", label: "Consultation" },
  { value: "quoted", label: "Quoted" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
];
const STAGE_OPTIONS: Option[] = PROJECT_STAGES.map((label, i) => ({ value: String(i + 1), label: `${i + 1}. ${label}` }));

function Pick(props: { value: string; onChange: (v: string) => void; options: Option[]; label: string; placeholder?: string; className?: string }) {
  return (
    <Select value={props.value} onValueChange={props.onChange}>
      <SelectTrigger aria-label={props.label} className={props.className ?? "w-44"}>
        <SelectValue placeholder={props.placeholder ?? props.label} />
      </SelectTrigger>
      <SelectContent>
        {props.options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Runs a change, then reloads the dashboard lists it may have touched. */
function useAction<T>(fn: (input: T) => Promise<unknown>, done?: () => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["dashboard"] });
      void client.invalidateQueries({ queryKey: ["admin"] });
      done?.();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "That did not work. Please try again."),
  });
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="glass rounded-2xl p-8 text-center text-muted-foreground">{children}</p>;
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="glass rounded-2xl p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function FormDialog({ trigger, title, children }: { trigger: string; title: string; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-brand text-primary-foreground hover:opacity-90">{trigger}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {children(() => setOpen(false))}
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

function NewCustomer({ close }: { close: () => void }) {
  const run = useServerFn(createCustomer);
  const [f, setF] = useState({ name: "", email: "", phone: "", businessType: "" });
  const action = useAction((data: typeof f) => run({ data }), close);
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        action.mutate(f);
      }}
    >
      <Field label="Name" id="c-name">
        <Input id="c-name" required minLength={2} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      </Field>
      <Field label="Email (they sign in with this to see their projects)" id="c-email">
        <Input id="c-email" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      </Field>
      <Field label="Phone" id="c-phone">
        <Input id="c-phone" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
      </Field>
      <Field label="Business type" id="c-biz">
        <Input id="c-biz" value={f.businessType} onChange={(e) => setF({ ...f, businessType: e.target.value })} />
      </Field>
      <Button type="submit" disabled={action.isPending}>
        {action.isPending ? "Saving…" : "Add customer"}
      </Button>
    </form>
  );
}

function NewProject({ close, admin }: { close: () => void; admin: Admin }) {
  const run = useServerFn(createProject);
  const [f, setF] = useState({ customerId: "", title: "", category: "", deadline: "" });
  const action = useAction((data: typeof f) => run({ data }), close);
  if (admin.customers.length === 0) return <p className="text-muted-foreground">Add a customer first, then create their project.</p>;
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!f.customerId) {
          toast.error("Choose a customer");
          return;
        }
        action.mutate(f);
      }}
    >
      <Field label="Customer" id="p-customer">
        <Pick label="Customer" className="w-full" value={f.customerId} onChange={(v) => setF({ ...f, customerId: v })} options={admin.customers.map((c) => ({ value: c.id, label: c.name }))} />
      </Field>
      <Field label="Project title" id="p-title">
        <Input id="p-title" required minLength={2} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
      </Field>
      <Field label="Category" id="p-cat">
        <Input id="p-cat" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} placeholder="Restaurant website, online store…" />
      </Field>
      <Field label="Deadline" id="p-deadline">
        <Input id="p-deadline" type="date" value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} />
      </Field>
      <Button type="submit" disabled={action.isPending}>
        {action.isPending ? "Saving…" : "Create project"}
      </Button>
    </form>
  );
}

function NewTask({ close, admin, projects }: { close: () => void; admin: Admin; projects: Dash["projects"] }) {
  const run = useServerFn(createTask);
  const [f, setF] = useState({ projectId: "", title: "", assignedTo: "none", dueDate: "" });
  const action = useAction((data: typeof f) => run({ data: { ...data, assignedTo: data.assignedTo === "none" ? "" : data.assignedTo } }), close);
  if (projects.length === 0) return <p className="text-muted-foreground">Create a project first, then add its tasks.</p>;
  const people = [...new Map(admin.team.map((m) => [m.userId, m])).values()];
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!f.projectId) {
          toast.error("Choose a project");
          return;
        }
        action.mutate(f);
      }}
    >
      <Field label="Project" id="t-project">
        <Pick label="Project" className="w-full" value={f.projectId} onChange={(v) => setF({ ...f, projectId: v })} options={projects.map((p) => ({ value: p.id, label: p.title }))} />
      </Field>
      <Field label="Task" id="t-title">
        <Input id="t-title" required minLength={2} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
      </Field>
      <Field label="Assign to" id="t-assignee">
        <Pick
          label="Assign to"
          className="w-full"
          value={f.assignedTo}
          onChange={(v) => setF({ ...f, assignedTo: v })}
          options={[{ value: "none", label: "Nobody yet" }, ...people.map((m) => ({ value: m.userId, label: m.name ?? m.email ?? "Team member" }))]}
        />
      </Field>
      <Field label="Due date" id="t-due">
        <Input id="t-due" type="date" value={f.dueDate} onChange={(e) => setF({ ...f, dueDate: e.target.value })} />
      </Field>
      <Button type="submit" disabled={action.isPending}>
        {action.isPending ? "Saving…" : "Add task"}
      </Button>
    </form>
  );
}

function InviteForm({ canAddAdmins }: { canAddAdmins: boolean }) {
  const run = useServerFn(inviteTeamMember);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"staff" | "admin">("staff");
  const action = useAction((data: { email: string; role: "staff" | "admin" }) => run({ data }), () => {
    setEmail("");
    toast.success("Saved. They get this role the next time they sign in with that email.");
  });
  return (
    <form
      className="glass flex flex-wrap items-end gap-3 rounded-2xl p-5"
      onSubmit={(e) => {
        e.preventDefault();
        action.mutate({ email, role });
      }}
    >
      <div className="grid min-w-56 flex-1 gap-1.5">
        <Label htmlFor="invite-email">Add a team member by email</Label>
        <Input id="invite-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <Pick
        label="Role"
        value={role}
        onChange={(v) => setRole(v === "admin" ? "admin" : "staff")}
        options={canAddAdmins ? [{ value: "staff", label: "Staff" }, { value: "admin", label: "Admin" }] : [{ value: "staff", label: "Staff" }]}
      />
      <Button type="submit" disabled={action.isPending}>
        Add
      </Button>
    </form>
  );
}

function Dashboard() {
  const { data: session } = lovable.auth.useSession();
  const load = useServerFn(getDashboard);
  const loadAdmin = useServerFn(getAdminData);
  const dash = useQuery({ queryKey: ["dashboard"], queryFn: () => load(), enabled: !!session });
  const role = dash.data?.role;
  const admin = useQuery({ queryKey: ["admin"], queryFn: () => loadAdmin(), enabled: !!session && !!role && isAdminRole(role) });

  const taskStatus = useServerFn(setTaskStatus);
  const enquiryStatus = useServerFn(setEnquiryStatus);
  const projectStage = useServerFn(setProjectStage);
  const changeTask = useAction((data: { id: string; status: TaskStatus }) => taskStatus({ data }));
  const changeEnquiry = useAction((data: { id: string; status: EnquiryStatus }) => enquiryStatus({ data }));
  const changeStage = useAction((data: { id: string; stage: number }) => projectStage({ data }));

  const d = dash.data;
  const isAdmin = !!role && isAdminRole(role);
  const user = session?.user;

  return (
    <div className="page-glow min-h-screen">
      <header className="border-b border-border bg-background/70 backdrop-blur-xl">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <Link to="/" className="flex min-w-0 items-center gap-3">
            <Logo priority className="shrink-0" />
            <span className="min-w-0">
              <span className="block truncate font-display font-semibold">{d?.name ?? user?.name ?? user?.email ?? "Your dashboard"}</span>
              {role ? <span className="block text-xs text-muted-foreground">{ROLE_LABEL[role]}</span> : null}
            </span>
          </Link>
          <div className="flex items-center gap-1">
            <ManageAccountControl />
            <SignOutControl />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        {dash.isError ? (
          <div role="alert" className="glass rounded-2xl p-8 text-center">
            <p>Your dashboard did not load.</p>
            <Button className="mt-4" variant="outline" onClick={() => void dash.refetch()}>
              Try again
            </Button>
          </div>
        ) : !d || !role ? (
          <div className="grid gap-4 sm:grid-cols-3" aria-busy="true">
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
          </div>
        ) : (
          <Tabs defaultValue="overview">
            <TabsList className="h-auto flex-wrap justify-start">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="projects">{role === "customer" ? "My Projects" : "Projects"}</TabsTrigger>
              {role !== "customer" ? <TabsTrigger value="tasks">{isAdmin ? "Tasks" : "My Tasks"}</TabsTrigger> : null}
              {isAdmin ? <TabsTrigger value="enquiries">Enquiries</TabsTrigger> : null}
              {isAdmin ? <TabsTrigger value="customers">Customers</TabsTrigger> : null}
              {isAdmin ? <TabsTrigger value="team">Staff</TabsTrigger> : null}
              {canSeeFinance(role) ? <TabsTrigger value="invoices">Invoices</TabsTrigger> : null}
              {role !== "staff" ? <TabsTrigger value="support">Support Tickets</TabsTrigger> : null}
            </TabsList>

            <TabsContent value="overview" className="mt-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {isAdmin ? <Stat label="Total Customers" value={d.stats.customers} /> : null}
                <Stat label="Active Projects" value={d.stats.activeProjects} />
                <Stat label="Completed Projects" value={d.stats.completedProjects} />
                {role !== "customer" ? <Stat label="Open Tasks" value={d.stats.openTasks} /> : null}
                {isAdmin ? <Stat label="New Enquiries" value={d.stats.newEnquiries} /> : null}
                {isAdmin ? <Stat label="Total Staff" value={new Set((admin.data?.team ?? []).filter((m) => m.role === "staff").map((m) => m.userId)).size} /> : null}
                {canSeeFinance(role) ? <Stat label="Unpaid Invoices" value={d.stats.unpaidInvoices} /> : null}
              </div>
            </TabsContent>

            <TabsContent value="projects" className="mt-6 grid gap-4">
              {isAdmin && admin.data ? (
                <div>
                  <FormDialog trigger="New project" title="New project">
                    {(close) => <NewProject close={close} admin={admin.data} />}
                  </FormDialog>
                </div>
              ) : null}
              {d.projects.length === 0 ? (
                <Empty>{role === "customer" ? "Your projects will appear here once BuildWeb Solutions creates them for your account." : "No projects yet."}</Empty>
              ) : (
                d.projects.map((p) => (
                  <article key={p.id} className="glass rounded-2xl p-5">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-lg font-semibold">{p.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          {[p.customerName, p.category, p.deadline ? `Due ${p.deadline}` : null].filter(Boolean).join(" · ") || "Project"}
                        </p>
                      </div>
                      <Badge variant="secondary">{stageProgress(p.stage)}%</Badge>
                    </div>
                    <Progress value={stageProgress(p.stage)} className="mt-4" aria-label={`${p.title} progress`} />
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-sm">
                        Step {p.stage} of {PROJECT_STAGES.length}: <span className="font-medium text-cyan">{PROJECT_STAGES[p.stage - 1] ?? ""}</span>
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        {p.previewUrl ? (
                          <Button asChild size="sm" variant="outline">
                            <a href={p.previewUrl} target="_blank" rel="noopener noreferrer">
                              Preview
                            </a>
                          </Button>
                        ) : null}
                        {p.liveUrl ? (
                          <Button asChild size="sm" variant="outline">
                            <a href={p.liveUrl} target="_blank" rel="noopener noreferrer">
                              Live website
                            </a>
                          </Button>
                        ) : null}
                        {isAdmin ? (
                          <Pick label="Project step" className="w-60" value={String(p.stage)} options={STAGE_OPTIONS} onChange={(v) => changeStage.mutate({ id: p.id, stage: Number(v) })} />
                        ) : null}
                      </div>
                    </div>
                  </article>
                ))
              )}
            </TabsContent>

            <TabsContent value="tasks" className="mt-6 grid gap-3">
              {isAdmin && admin.data ? (
                <div>
                  <FormDialog trigger="New task" title="New task">
                    {(close) => <NewTask close={close} admin={admin.data} projects={d.projects} />}
                  </FormDialog>
                </div>
              ) : null}
              {d.tasks.length === 0 ? (
                <Empty>No tasks yet.</Empty>
              ) : (
                d.tasks.map((t) => (
                  <div key={t.id} className="glass grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl p-4">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{t.title}</p>
                      <p className="truncate text-sm text-muted-foreground">{[t.projectTitle, t.dueDate ? `Due ${t.dueDate}` : null].filter(Boolean).join(" · ")}</p>
                    </div>
                    <Pick label="Task status" value={t.status} options={TASK_LABEL} onChange={(v) => changeTask.mutate({ id: t.id, status: v as TaskStatus })} />
                  </div>
                ))
              )}
            </TabsContent>

            <TabsContent value="enquiries" className="mt-6 grid gap-3">
              {d.enquiries.length === 0 ? (
                <Empty>No enquiries yet. New ones from the website form appear here.</Empty>
              ) : (
                d.enquiries.map((e) => (
                  <article key={e.id} className="glass rounded-2xl p-5">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold">{e.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          <a className="underline-offset-4 hover:underline" href={`tel:${e.phone}`}>
                            {e.phone}
                          </a>
                          {e.email ? ` · ${e.email}` : ""} · {new Date(e.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Pick label="Enquiry status" className="w-40" value={e.status} options={ENQUIRY_LABEL} onChange={(v) => changeEnquiry.mutate({ id: e.id, status: v as EnquiryStatus })} />
                    </div>
                    <p className="mt-3 text-sm">{[e.businessType, e.requirements, e.budgetRange].filter(Boolean).join(" · ")}</p>
                    {e.message ? <p className="mt-2 text-sm text-muted-foreground">{e.message}</p> : null}
                  </article>
                ))
              )}
            </TabsContent>

            <TabsContent value="customers" className="mt-6 grid gap-3">
              <div>
                <FormDialog trigger="New customer" title="New customer">
                  {(close) => <NewCustomer close={close} />}
                </FormDialog>
              </div>
              {!admin.data ? (
                <Skeleton className="h-20 rounded-2xl" />
              ) : admin.data.customers.length === 0 ? (
                <Empty>No customers yet.</Empty>
              ) : (
                admin.data.customers.map((c) => (
                  <div key={c.id} className="glass grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl p-4">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{c.name}</p>
                      <p className="truncate text-sm text-muted-foreground">{[c.businessType, c.phone, c.email].filter(Boolean).join(" · ")}</p>
                    </div>
                    <Badge variant="secondary">{c.hasAccount ? "Signed in" : "No sign-in yet"}</Badge>
                  </div>
                ))
              )}
            </TabsContent>

            <TabsContent value="team" className="mt-6 grid gap-3">
              <InviteForm canAddAdmins={role === "super_admin"} />
              {(admin.data?.team ?? []).map((m) => (
                <div key={`${m.userId}-${m.role}`} className="glass grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl p-4">
                  <p className="truncate font-medium">{m.name ?? m.email ?? "Team member"}</p>
                  <Badge variant="secondary">{ROLE_LABEL[m.role]}</Badge>
                </div>
              ))}
              {(admin.data?.invitations ?? []).map((i) => (
                <div key={i.id} className="glass grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl p-4">
                  <p className="truncate text-muted-foreground">{i.email}</p>
                  <Badge variant="outline">Waiting to sign in · {ROLE_LABEL[i.role]}</Badge>
                </div>
              ))}
            </TabsContent>

            <TabsContent value="invoices" className="mt-6 grid gap-3">
              {d.invoices.length === 0 ? (
                <Empty>No invoices yet.</Empty>
              ) : (
                d.invoices.map((inv) => (
                  <div key={inv.id} className="glass grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl p-4">
                    <div className="min-w-0">
                      <p className="truncate font-medium">Invoice {inv.number}</p>
                      <p className="truncate text-sm text-muted-foreground">{[inv.projectTitle, `Issued ${inv.issuedOn}`, inv.dueOn ? `Due ${inv.dueOn}` : null].filter(Boolean).join(" · ")}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold tabular-nums">{new Intl.NumberFormat("en-IN", { style: "currency", currency: inv.currency }).format(inv.amount)}</p>
                      <p className="text-sm text-muted-foreground capitalize">{inv.status}</p>
                    </div>
                  </div>
                ))
              )}
            </TabsContent>

            <TabsContent value="support" className="mt-6 grid gap-3">
              {d.tickets.length === 0 ? (
                <Empty>No support tickets yet.</Empty>
              ) : (
                d.tickets.map((t) => (
                  <article key={t.id} className="glass rounded-2xl p-4">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                      <h3 className="truncate font-medium">{t.subject}</h3>
                      <Badge variant="secondary" className="capitalize">
                        {t.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">{t.message}</p>
                  </article>
                ))
              )}
            </TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  );
}
