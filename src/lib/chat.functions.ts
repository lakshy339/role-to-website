import { createServerFn } from "@tanstack/react-start";

export interface ChatReply {
  reply: string;
  sessions: { date: string; start: string; end: string; subject: string; topic: string }[];
  tasks: { title: string; priority: "low" | "medium" | "high"; due: string }[];
  notes: { title: string; subject: string; body: string }[];
}
type In = { messages: { role: "user" | "assistant"; text: string }[]; today: string; context: string };

const str = { type: "string" } as const;
const SCHEMA = {
  type: "object", additionalProperties: false, required: ["reply", "sessions", "tasks", "notes"],
  properties: {
    reply: str,
    sessions: { type: "array", items: { type: "object", additionalProperties: false, required: ["date", "start", "end", "subject", "topic"], properties: { date: str, start: str, end: str, subject: str, topic: str } } },
    tasks: { type: "array", items: { type: "object", additionalProperties: false, required: ["title", "priority", "due"], properties: { title: str, priority: { type: "string", enum: ["low", "medium", "high"] }, due: str } } },
    notes: { type: "array", items: { type: "object", additionalProperties: false, required: ["title", "subject", "body"], properties: { title: str, subject: str, body: str } } },
  },
} as const;

export const chatWithStudyBuddy = createServerFn({ method: "POST" })
  .inputValidator((d: In) => {
    if (!Array.isArray(d.messages) || d.messages.length === 0 || d.messages.length > 60) throw new Error("Invalid conversation");
    return { today: String(d.today).slice(0, 10), context: String(d.context ?? "").slice(0, 4000), messages: d.messages.map((m) => ({ role: m.role === "assistant" ? "assistant" as const : "user" as const, text: String(m.text).slice(0, 4000) })) };
  })
  .handler(async ({ data }): Promise<{ result: ChatReply | null; error: string | null }> => {
    const { generateResponse, GatewayError } = await import("@lovable.dev/ai-gateway");
    const instructions = `You are "Mochi", the friendly study buddy inside the Cozy Study Space app. Today is ${data.today}.
Respond ONLY as JSON matching the schema.
- "reply": your answer in Markdown. Answer study questions clearly with examples. Match the student's language.
- "sessions": when the student asks for a study plan/schedule, propose concrete sessions (date YYYY-MM-DD from today onward, start/end HH:MM 24h, subject, topic with an actionable focus). The student will pick which to add to their Study Planner, so do NOT say you added them; say they can tick the ones they want. Otherwise empty.
- "tasks": only when the student explicitly asks to add to-do tasks (due YYYY-MM-DD, or "" if none). These are added automatically.
- "notes": only when the student explicitly asks to save a note. Added automatically.
Student's current app data:
${data.context || "(empty)"}`;
    try {
      const res = await generateResponse({
        model: "openai/gpt-6-astra",
        instructions,
        input: [
          ...data.messages.map((m) => ({ role: m.role, content: m.text })),
          { role: "user" as const, content: "(Reply in JSON as instructed.)" },
        ],
        text: { format: { type: "json_schema", name: "study_buddy", strict: true, schema: SCHEMA } },
      });
      const r = res as unknown as { output_text?: string; output?: { content?: { type: string; text?: string }[] }[] };
      const text = r.output_text ?? r.output?.flatMap((o) => o.content ?? []).find((c) => c.type === "output_text")?.text;
      if (!text) return { result: null, error: "No answer came back. Please try again." };
      return { result: JSON.parse(text) as ChatReply, error: null };
    } catch (e) {
      console.error("chat error", e);
      if (e instanceof GatewayError && e.httpStatus === 429) return { result: null, error: "Too many messages — wait a moment and try again." };
      if (e instanceof GatewayError && e.httpStatus === 402) return { result: null, error: "AI credits are used up. Please add credits." };
      return { result: null, error: "Couldn't reach the study buddy. Please try again." };
    }
  });
