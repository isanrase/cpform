import "server-only";

import { extractJson, parseGeneratedForm, type GeneratedDraft } from "@/lib/ai-parse";
import type { QuestionSummary } from "@/lib/summary";

const QUESTION_TYPES = [
  "statement",
  "short_text",
  "long_text",
  "email",
  "phone",
  "number",
  "date",
  "multiple_choice",
  "checkboxes",
  "dropdown",
  "yes_no",
  "rating",
  "opinion_scale",
].join(", ");

export function aiEnabled(): boolean {
  return Boolean(process.env.XAI_API_KEY);
}

function messageText(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .map((part) =>
      typeof part === "object" && part && "text" in part && typeof part.text === "string" ? part.text : "",
    )
    .join("");
}

async function complete(system: string, user: string): Promise<string> {
  const key = process.env.XAI_API_KEY;
  if (!key) throw new Error("AI assist is not configured.");
  const base = (process.env.XAI_BASE_URL || "https://api.x.ai/v1").replace(/\/$/, "");
  const model = process.env.XAI_MODEL || "grok-4.20";
  const response = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.3,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
    signal: AbortSignal.timeout(45000),
  });
  if (!response.ok) {
    throw new Error(`The xAI API returned ${response.status}.`);
  }
  const payload = (await response.json()) as {
    choices?: { message?: { content?: unknown } }[];
  };
  const text = messageText(payload.choices?.[0]?.message?.content);
  if (!text.trim()) throw new Error("The model returned an empty response.");
  return text;
}

export async function generateDraft(prompt: string): Promise<GeneratedDraft> {
  const text = await complete(
    [
      "You design conversational forms. Reply with JSON only, no markdown.",
      "Shape: {\"title\": string, \"description\": string, \"locale\": \"en\"|\"es\"|\"pt\",",
      "\"questions\": [{\"type\": string, \"title\": string, \"description\": string, \"required\": boolean, \"options\": string[]}],",
      "\"thankYouTitle\": string, \"thankYouMessage\": string}.",
      `Question types: ${QUESTION_TYPES}.`,
      "Use 4 to 12 questions. Start with a statement welcome screen.",
      "multiple_choice, checkboxes, and dropdown need 2 to 8 options. Other types need no options.",
      "Write in the language of the prompt. Set locale to en, es, or pt when the prompt is English, Spanish, or Portuguese; otherwise en.",
      "One question per screen. Make titles sound like something a person would ask out loud.",
    ].join(" "),
    prompt.slice(0, 2000),
  );
  let parsed: unknown;
  try {
    parsed = extractJson(text);
  } catch {
    throw new Error("The model did not return JSON.");
  }
  const draft = parseGeneratedForm(parsed);
  if (!draft) throw new Error("The model did not return any usable questions.");
  return draft;
}

export async function summarizeWithModel(input: {
  title: string;
  summaries: QuestionSummary[];
  responseCount: number;
}): Promise<string> {
  const compact = input.summaries.map((summary) => ({
    question: summary.title,
    type: summary.type,
    answered: summary.answered,
    average: summary.average,
    buckets: summary.buckets.filter((bucket) => bucket.count > 0).slice(0, 12),
    samples: summary.samples,
  }));
  const text = await complete(
    [
      "You summarize form responses for the person who created the form.",
      "Write two short paragraphs and then three lines that start with '- '.",
      "Use only numbers present in the data. If there are few responses, say so.",
      "Do not mention being an AI model. Plain text only.",
    ].join(" "),
    JSON.stringify({
      form: input.title,
      responses: input.responseCount,
      questions: compact,
    }).slice(0, 12000),
  );
  return text.trim().slice(0, 4000);
}
