import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import ReactMarkdown from "react-markdown";
import { Plus, Trash2, Send, Loader2, CalendarPlus, Check, Bot } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { pageHead } from "@/lib/head";
import { chatWithStudyBuddy } from "@/lib/chat.functions";
import { uid, todayKey, useChats, useTasks, useNotes, useSchedules, useProfile, type ChatMsg, type ChatThread } from "@/lib/store";

export const Route = createFileRoute("/chat/$threadId")({
  head: pageHead("Study Buddy chat", "Ask study questions, get personalized plans and add sessions to your planner."),
  component: ChatPage,
});

const SUGGESTIONS = ["Explain recursion with a simple example", "Make me a 5-day plan for my DBMS exam, 2 hours a day", "Add a high-priority task: finish OS assignment by Friday"];

function ChatPage() {
  const { threadId } = Route.useParams();
  const navigate = useNavigate();
  const send = useServerFn(chatWithStudyBuddy);
  const [chats, setChats] = useChats();
  const [tasks, setTasks] = useTasks();
  const [notes, setNotes] = useNotes();
  const [schedules, setSchedules] = useSchedules();
  const [profile] = useProfile();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<Record<string, number[]>>({});
  const box = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const thread = chats.find((c) => c.id === threadId);

  useEffect(() => { box.current?.focus(); }, [threadId, busy]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [thread?.messages.length, busy]);

  const update = (fn: (t: ChatThread) => ChatThread) =>
    setChats((prev) => prev.some((c) => c.id === threadId) ? prev.map((c) => c.id === threadId ? fn(c) : c) : [fn({ id: threadId, title: "New chat", updatedAt: Date.now(), messages: [] }), ...prev]);

  const newChat = () => { const id = uid(); setChats((p) => [{ id, title: "New chat", updatedAt: Date.now(), messages: [] }, ...p]); navigate({ to: "/chat/$threadId", params: { threadId: id } }); };
  const remove = (id: string) => {
    const rest = chats.filter((c) => c.id !== id); setChats(rest);
    if (id === threadId) rest[0] ? navigate({ to: "/chat/$threadId", params: { threadId: rest[0].id } }) : newChat();
  };

  const context = () => [
    profile.name && `Name: ${profile.name}; daily goal ${profile.dailyGoalHours}h`,
    `Open tasks: ${tasks.filter((t) => !t.done).slice(0, 15).map((t) => `${t.title} (${t.priority}${t.due ? ", due " + t.due : ""})`).join("; ") || "none"}`,
    `Upcoming planner sessions: ${schedules.filter((s) => s.date >= todayKey()).slice(0, 15).map((s) => `${s.date} ${s.start}-${s.end} ${s.subject}: ${s.topic}`).join("; ") || "none"}`,
    `Note titles: ${notes.slice(0, 15).map((n) => n.title).join("; ") || "none"}`,
  ].filter(Boolean).join("\n");

  const submit = async (text: string) => {
    const q = text.trim(); if (!q || busy) return;
    const userMsg: ChatMsg = { id: uid(), role: "user", text: q };
    const history = [...(thread?.messages ?? []), userMsg];
    update((t) => ({ ...t, title: t.messages.length ? t.title : q.slice(0, 40), updatedAt: Date.now(), messages: history }));
    setInput(""); setBusy(true);
    try {
      const r = await send({ data: { messages: history.slice(-30).map((m) => ({ role: m.role, text: m.text })), today: todayKey(), context: context() } });
      if (r.error || !r.result) { toast.error(r.error ?? "Something went wrong"); return; }
      const { reply, sessions, tasks: newTasks, notes: newNotes } = r.result;
      const done: string[] = [];
      if (newTasks.length) { setTasks((p) => [...newTasks.map((t) => ({ id: uid(), title: t.title, priority: t.priority, due: t.due || todayKey(), done: false })), ...p]); done.push(`Added ${newTasks.length} task${newTasks.length > 1 ? "s" : ""} to your To-do`); }
      if (newNotes.length) { setNotes((p) => [...newNotes.map((n) => ({ id: uid(), title: n.title, subject: n.subject, body: n.body, updated: Date.now() })), ...p]); done.push(`Saved ${newNotes.length} note${newNotes.length > 1 ? "s" : ""}`); }
      const msg: ChatMsg = { id: uid(), role: "assistant", text: reply, sessions, done };
      if (sessions.length) setPicked((p) => ({ ...p, [msg.id]: sessions.map((_, i) => i) }));
      update((t) => ({ ...t, updatedAt: Date.now(), messages: [...t.messages, msg] }));
    } catch (e) { toast.error(e instanceof Error ? e.message : "Something went wrong"); }
    finally { setBusy(false); }
  };

  const addSessions = (m: ChatMsg) => {
    const idx = (picked[m.id] ?? []).filter((i) => !m.addedSessions?.includes(i));
    if (!idx.length || !m.sessions) { toast.error("Pick at least one session"); return; }
    setSchedules((p) => [...p, ...idx.map((i) => { const s = m.sessions![i]!; return { id: uid(), subject: s.subject, topic: s.topic, date: s.date, start: s.start, end: s.end, deadline: s.date, done: false }; })]);
    update((t) => ({ ...t, messages: t.messages.map((x) => x.id === m.id ? { ...x, addedSessions: [...(x.addedSessions ?? []), ...idx] } : x) }));
    window.__lovableEvents?.track?.("project.ai_plan_sessions_added", { session_count: idx.length });
    toast.success(`${idx.length} session${idx.length > 1 ? "s" : ""} added to your Study Planner`);
  };

  const sorted = [...chats].sort((a, b) => b.updatedAt - a.updatedAt);
  return (
    <div className="grid h-[calc(100vh-7rem)] gap-4 md:grid-cols-[230px_1fr]">
      <aside className="glass hidden flex-col gap-2 overflow-y-auto p-3 md:flex">
        <Button onClick={newChat} className="w-full"><Plus size={16} /> New chat</Button>
        {sorted.map((c) => (
          <div key={c.id} className={`group flex items-center gap-1 rounded-xl px-2 py-1.5 text-sm ${c.id === threadId ? "bg-sidebar-accent" : "hover:bg-sidebar-accent/60"}`}>
            <Link to="/chat/$threadId" params={{ threadId: c.id }} className="flex-1 truncate">{c.title}</Link>
            <button aria-label="Delete chat" onClick={() => remove(c.id)} className="opacity-0 transition group-hover:opacity-100 text-muted-foreground hover:text-destructive"><Trash2 size={14} /></button>
          </div>
        ))}
      </aside>

      <section className="glass flex min-h-0 flex-col p-0">
        <div className="flex items-center gap-3 border-b border-border/60 px-5 py-3">
          <div className="grid h-9 w-9 place-items-center rounded-2xl bg-lavender text-primary"><Bot size={18} /></div>
          <div><div className="font-display font-semibold">Mochi · Study Buddy</div><div className="text-xs text-muted-foreground">Ask questions, plan exams, add tasks and notes</div></div>
          <Button size="sm" variant="outline" className="ml-auto md:hidden" onClick={newChat}><Plus size={14} /></Button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {!thread?.messages.length && (
            <div className="mx-auto max-w-md pt-8 text-center">
              <p className="mb-4 text-muted-foreground">Hi! What are we studying today?</p>
              <div className="grid gap-2">{SUGGESTIONS.map((s) => <Button key={s} variant="outline" className="h-auto whitespace-normal py-2 text-left" onClick={() => submit(s)}>{s}</Button>)}</div>
            </div>
          )}
          {thread?.messages.map((m) => m.role === "user" ? (
            <div key={m.id} className="flex justify-end"><div className="max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-primary px-4 py-2 text-primary-foreground">{m.text}</div></div>
          ) : (
            <div key={m.id} className="max-w-[90%] space-y-3">
              <div className="prose prose-sm max-w-none text-foreground [&_*]:text-foreground"><ReactMarkdown>{m.text}</ReactMarkdown></div>
              {m.done?.map((d) => <div key={d} className="flex items-center gap-2 text-sm text-primary"><Check size={14} /> {d}</div>)}
              {!!m.sessions?.length && (
                <div className="rounded-2xl border border-border/70 bg-background/60 p-3">
                  <div className="mb-2 text-sm font-semibold">Pick sessions to add to your planner</div>
                  <div className="space-y-1.5">
                    {m.sessions.map((s, i) => {
                      const added = m.addedSessions?.includes(i);
                      const on = added || (picked[m.id] ?? []).includes(i);
                      return (
                        <label key={i} className={`flex items-start gap-2 rounded-lg px-2 py-1 text-sm ${added ? "opacity-60" : "cursor-pointer hover:bg-muted"}`}>
                          <Checkbox checked={on} disabled={added} onCheckedChange={(v) => setPicked((p) => { const cur = p[m.id] ?? []; return { ...p, [m.id]: v ? [...cur, i] : cur.filter((x) => x !== i) }; })} className="mt-0.5" />
                          <span><span className="text-muted-foreground">{s.date} · {s.start}–{s.end}</span> — <b>{s.subject}</b>: {s.topic}{added && " ✓ added"}</span>
                        </label>);
                    })}
                  </div>
                  <Button size="sm" className="mt-3" onClick={() => addSessions(m)} disabled={m.sessions.every((_, i) => m.addedSessions?.includes(i))}><CalendarPlus size={14} /> Add selected to planner</Button>
                </div>
              )}
            </div>
          ))}
          {busy && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 size={14} className="animate-spin" /> Mochi is thinking…</div>}
          <div ref={end} />
        </div>

        <form onSubmit={(e) => { e.preventDefault(); submit(input); }} className="flex items-end gap-2 border-t border-border/60 p-3">
          <Textarea ref={box} value={input} onChange={(e) => setInput(e.target.value)} rows={1} placeholder="Ask anything, or ‘plan my week for maths’…" className="max-h-40 min-h-11 resize-none"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(input); } }} />
          <Button type="submit" size="icon" className="h-11 w-11 shrink-0" disabled={busy || !input.trim()} aria-label="Send">{busy ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}</Button>
        </form>
      </section>
    </div>
  );
}
