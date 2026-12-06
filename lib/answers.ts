import { translate } from "@/lib/i18n";
import type { AnswerMap, AnswerValue, Locale, Question } from "@/lib/types";

export function optionLabel(question: Question, id: string): string {
  return question.options.find((option) => option.id === id)?.label ?? id;
}

export function displayAnswer(
  question: Question,
  value: AnswerValue | undefined,
  locale: Locale,
): string {
  if (value == null) return "";
  if (Array.isArray(value)) {
    return value.map((id) => optionLabel(question, id)).filter(Boolean).join(", ");
  }
  if (value.trim() === "") return "";
  if (question.type === "yes_no") {
    if (value === "yes") return translate(locale, "yes");
    if (value === "no") return translate(locale, "no");
  }
  if (question.type === "multiple_choice" || question.type === "dropdown") {
    return optionLabel(question, value);
  }
  return value;
}

export function parseStoredValue(json: string): AnswerValue | undefined {
  try {
    const value = JSON.parse(json) as unknown;
    if (typeof value === "string") return value;
    if (Array.isArray(value) && value.every((item) => typeof item === "string")) return value;
    return undefined;
  } catch {
    return undefined;
  }
}

export function answersFromRows(
  rows: { questionId: string; valueJson: string }[],
): AnswerMap {
  const answers: AnswerMap = {};
  for (const row of rows) {
    const value = parseStoredValue(row.valueJson);
    if (value != null) answers[row.questionId] = value;
  }
  return answers;
}

const ID_RE = /^[A-Za-z0-9_-]{4,80}$/;

export function parseAnswerMap(input: unknown): AnswerMap {
  if (typeof input !== "object" || input == null || Array.isArray(input)) return {};
  const answers: AnswerMap = {};
  for (const [key, value] of Object.entries(input)) {
    if (!ID_RE.test(key)) continue;
    if (typeof value === "string") {
      answers[key] = value.slice(0, 5000);
    } else if (Array.isArray(value) && value.every((item) => typeof item === "string")) {
      answers[key] = value.slice(0, 30).map((item) => item.slice(0, 80));
    }
  }
  return answers;
}
