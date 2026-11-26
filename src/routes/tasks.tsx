import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Pencil, Trash2, Plus, Check, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/head";
import { Routine } from "@/components/Routine";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTasks, uid, todayKey, type Priority, type Task } from "@/lib/store";

export const Route = createFileRoute("/tasks")({
  head: pageHead("To-do list", "Add, prioritise and complete your study tasks."),
  component: TasksPage,
});

const PRI: Record<Priority, string> = { high: "bg-pink", medium: "bg-lavender", low: "bg-sage" };
const RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

function TasksPage() {
  const [tasks, setTasks] = useTasks();
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [due, setDue] = useState(todayKey());
  const [filter, setFilter] = useState<"all" | "pending" | "completed">("all");
  const [editing, setEditing] = useState<Task | null>(null);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { toast.error("Please write a task title"); return; }
    setTasks((t) => [{ id: uid(), title: title.trim(), priority, due, done: false }, ...t]);
    setTitle(""); toast.success("Task added");
  };
  const saveEdit = () => {
    if (!editing || !editing.title.trim()) { toast.error("Title can't be empty"); return; }
    setTasks((t) => t.map((x) => (x.id === editing.id ? editing : x))); setEditing(null);
  };
  const shown = tasks.filter((t) => filter === "all" || (filter === "completed" ? t.done : !t.done))
    .sort((a, b) => Number(a.done) - Number(b.done) || RANK[a.priority] - RANK[b.priority] || a.due.localeCompare(b.due));
  const today = todayKey();
  const done = tasks.filter((t) => t.done).length;
  const overdue = tasks.filter((t) => !t.done && t.due && t.due < today).length;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Smart To-do" subtitle="Plan your whole day and finish what matters" />
      <Tabs defaultValue="routine">
      <TabsList className="mb-5"><TabsTrigger value="routine">Daily routine</TabsTrigger><TabsTrigger value="tasks">Tasks</TabsTrigger></TabsList>
      <TabsContent value="routine"><Routine /></TabsContent>
      <TabsContent value="tasks">
      <div className="glass mb-5 grid gap-3 p-4 sm:grid-cols-4">
        <div><p className="text-xs text-muted-foreground">Pending</p><p className="font-display text-xl font-semibold">{tasks.length - done}</p></div>
        <div><p className="text-xs text-muted-foreground">Completed</p><p className="font-display text-xl font-semibold">{done}</p></div>
        <div><p className="text-xs text-muted-foreground">Overdue</p><p className={`font-display text-xl font-semibold ${overdue ? "text-destructive" : ""}`}>{overdue}</p></div>
        <div><p className="text-xs text-muted-foreground">Progress {pct}%</p><div className="mt-2 h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-success transition-all" style={{ width: `${pct}%` }} /></div></div>
      </div>
      <form onSubmit={add} className="glass mb-5 grid gap-3 p-4 sm:grid-cols-[1fr_auto_auto_auto]">
        <Input placeholder="What do you need to do?" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
        <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)} className="rounded-md border bg-background px-3 text-sm" aria-label="Priority">
          <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
        </select>
        <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date" />
        <Button type="submit"><Plus size={16} /> Add</Button>
      </form>
      <div className="mb-4 flex gap-2">
        {(["all", "pending", "completed"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} onClick={() => setFilter(f)} className="capitalize">{f}</Button>))}
      </div>
      <ul className="space-y-2">
        {shown.length === 0 && <li className="glass p-6 text-center text-sm text-muted-foreground">No tasks here.</li>}
        {shown.map((t) => (
          <li key={t.id} className="glass fade-up flex items-center gap-3 p-3">
            {editing?.id === t.id ? (
              <>
                <Input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
                <select value={editing.priority} onChange={(e) => setEditing({ ...editing, priority: e.target.value as Priority })} className="rounded-md border bg-background px-2 text-sm" aria-label="Priority">
                  <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
                </select>
                <Input type="date" className="w-40" value={editing.due} onChange={(e) => setEditing({ ...editing, due: e.target.value })} />
                <Button size="icon" variant="ghost" onClick={saveEdit} aria-label="Save"><Check size={16} /></Button>
                <Button size="icon" variant="ghost" onClick={() => setEditing(null)} aria-label="Cancel"><X size={16} /></Button>
              </>
            ) : (
              <>
                <input type="checkbox" checked={t.done} aria-label={`Complete ${t.title}`} className="h-4 w-4 accent-[var(--primary)]" onChange={() => setTasks((all) => all.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))} />
                <div className="min-w-0 flex-1">
                  <p className={`truncate ${t.done ? "text-muted-foreground line-through" : ""}`}>{t.title}</p>
                  <p className={`text-xs ${!t.done && t.due && t.due < today ? "text-destructive" : "text-muted-foreground"}`}>{t.due ? `${!t.done && t.due < today ? "Overdue · " : t.due === today ? "Due today · " : "Due "}${t.due}` : "No due date"}</p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs capitalize ${PRI[t.priority]}`}>{t.priority}</span>
                <Button size="icon" variant="ghost" onClick={() => setEditing(t)} aria-label="Edit"><Pencil size={16} /></Button>
                <Button size="icon" variant="ghost" onClick={() => setTasks((all) => all.filter((x) => x.id !== t.id))} aria-label="Delete"><Trash2 size={16} /></Button>
              </>
            )}
          </li>))}
      </ul>
      </TabsContent>
      </Tabs>
    </div>
  );
}
