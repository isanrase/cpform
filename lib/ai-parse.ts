import { newId } from "@/lib/id";
import { welcomeCopy } from "@/lib/i18n";
import type { Locale, Question, QuestionType } from "@/lib/types";
import { choiceQuestion, isLocale, isQuestionType } from "@/lib/types";

export type GeneratedDraft = {
  title: string;
  description: string;
  locale: Locale;
  questions: Question[];
  thankYouTitle: string;
  thankYouMessage: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return JSON.parse(fenced?.[1] ?? trimmed) as unknown;
}

function line(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

export function parseGeneratedForm(input: unknown): GeneratedDraft | null {
  if (!isRecord(input) || !Array.isArray(input.questions)) return null;
  const locale: Locale = typeof input.locale === "string" && isLocale(input.locale) ? input.locale : "en";
  const questions: Question[] = [];

  for (const item of input.questions) {
    if (!isRecord(item) || typeof item.type !== "string" || !isQuestionType(item.type)) continue;
    const type: QuestionType = item.type;
    const title = line(item.title, 200);
    if (!title) continue;
    const labels = Array.isArray(item.options)
      ? item.options
          .map((option) => (typeof option === "string" ? line(option, 160) : ""))
          .filter(Boolean)
          .slice(0, 12)
      : [];
    if (choiceQuestion(type) && labels.length < 2) continue;
    questions.push({
      id: newId(),
      position: questions.length,
      type,
      title,
      description: line(item.description, 600),
      required: type === "statement" ? false : item.required !== false,
      options: choiceQuestion(type) ? labels.map((label) => ({ id: newId(), label })) : [],
      logic: [],
    });
    if (questions.length >= 15) break;
  }

  if (questions.length === 0) return null;
  if (questions[0]?.type !== "statement") {
    const welcome = welcomeCopy(locale);
    questions.unshift({
      id: newId(),
      position: 0,
      type: "statement",
      title: welcome.title,
      description: "",
      required: false,
      options: [],
      logic: [],
    });
    questions.forEach((question, position) => {
      question.position = position;
    });
  }

  const title = line(input.title, 140) || questions.find((question) => question.type !== "statement")?.title || "Untitled form";
  return {
    title,
    description: line(input.description, 400),
    locale,
    questions,
    thankYouTitle: line(input.thankYouTitle, 140),
    thankYouMessage: line(input.thankYouMessage, 800),
  };
}
