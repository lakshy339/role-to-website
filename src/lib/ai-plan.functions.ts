import { createServerFn } from "@tanstack/react-start";

export interface PlanSession { date: string; start: string; end: string; title: string; tasks: string[]; }
export interface AiPlan { summary: string; sessions: PlanSession[]; tips: string[]; }

type Input = { topic: string; examDate: string; hoursPerDay: number; today: string; notes: string };

export const generateStudyPlan = createServerFn({ method: "POST" })
  .inputValidator((d: Input) => {
    if (!d.topic?.trim() || d.topic.length > 300) throw new Error("Enter a topic (max 300 chars)");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.examDate) || !/^\d{4}-\d{2}-\d{2}$/.test(d.today)) throw new Error("Invalid date");
    if (!(d.hoursPerDay > 0 && d.hoursPerDay <= 12)) throw new Error("Hours per day must be 0.5–12");
    return { ...d, notes: (d.notes ?? "").slice(0, 1000) };
  })
  .handler(async ({ data }): Promise<{ plan: AiPlan | null; error: string | null }> => {
    const { generateResponse, GatewayError } = await import("@lovable.dev/ai-gateway");
    const prompt = `Create a personalized study plan as JSON.
Course topic: ${data.topic}
Today: ${data.today}
Exam date: ${data.examDate}
Available study time: ${data.hoursPerDay} hours per day
Student notes: ${data.notes || "none"}
Rules: schedule sessions only from today up to the day before the exam (include a final revision day). Each day's sessions must fit within the available hours. Use 24h "HH:MM" times starting from 17:00 unless notes say otherwise. Each session needs a short title and 2-4 concrete, actionable tasks (e.g. "Solve 10 problems on X"). Max 40 sessions. Give a 1-2 sentence summary and 3 tips.`;
    try {
      const res = await generateResponse({
        model: "openai/gpt-6-astra",
        input: [{ role: "user", content: prompt }],
        text: {
          format: {
            type: "json_schema", name: "study_plan", strict: true,
            schema: {
              type: "object", additionalProperties: false, required: ["summary", "sessions", "tips"],
              properties: {
                summary: { type: "string" },
                tips: { type: "array", items: { type: "string" } },
                sessions: { type: "array", items: { type: "object", additionalProperties: false,
                  required: ["date", "start", "end", "title", "tasks"],
                  properties: { date: { type: "string" }, start: { type: "string" }, end: { type: "string" }, title: { type: "string" }, tasks: { type: "array", items: { type: "string" } } } } },
              },
            },
          },
        },
      });
      const r = res as unknown as { output_text?: string; output?: { content?: { type: string; text?: string }[] }[] };
      const text = r.output_text ?? r.output?.flatMap((o) => o.content ?? []).find((c) => c.type === "output_text")?.text;
      if (!text) return { plan: null, error: "The AI returned no plan. Please try again." };
      return { plan: JSON.parse(text) as AiPlan, error: null };
    } catch (e) {
      console.error("study plan error", e);
      if (e instanceof GatewayError && e.httpStatus === 429) return { plan: null, error: "Too many requests — wait a moment and try again." };
      if (e instanceof GatewayError && e.httpStatus === 402) return { plan: null, error: "AI credits are used up. Please add credits." };
      return { plan: null, error: "Couldn't create the plan right now. Please try again." };
    }
  });
