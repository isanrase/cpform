import { displayAnswer } from "@/lib/answers";
import type { Locale, Question, StoredResponse } from "@/lib/types";

export type SummaryBucket = { label: string; count: number };

export type QuestionSummary = {
  questionId: string;
  title: string;
  type: Question["type"];
  answered: number;
  total: number;
  average: number | null;
  buckets: SummaryBucket[];
  samples: string[];
};

function numericBuckets(labels: string[], values: string[]): SummaryBucket[] {
  const counts = new Map(labels.map((label) => [label, 0]));
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return labels.map((label) => ({ label, count: counts.get(label) ?? 0 }));
}

export function summarizeQuestion(
  question: Question,
  responses: StoredResponse[],
  locale: Locale,
): QuestionSummary | null {
  if (question.type === "statement") return null;
  const values = responses
    .map((response) => response.answers[question.id])
    .filter((value) => value != null);
  const labels = values.map((value) => displayAnswer(question, value, locale)).filter(Boolean);
  const summary: QuestionSummary = {
    questionId: question.id,
    title: question.title.trim() || "Untitled question",
    type: question.type,
    answered: labels.length,
    total: responses.length,
    average: null,
    buckets: [],
    samples: [],
  };

  if (question.type === "yes_no") {
    const yes = translateCount(values, "yes");
    const no = translateCount(values, "no");
    summary.buckets = [
      { label: displayAnswer(question, "yes", locale), count: yes },
      { label: displayAnswer(question, "no", locale), count: no },
    ];
    return summary;
  }

  if (question.type === "rating" || question.type === "opinion_scale") {
    const numbers = values
      .map((value) => (typeof value === "string" ? Number(value) : NaN))
      .filter((value) => Number.isFinite(value));
    summary.average =
      numbers.length > 0
        ? Math.round((numbers.reduce((sum, value) => sum + value, 0) / numbers.length) * 10) / 10
        : null;
    const scale =
      question.type === "rating"
        ? ["1", "2", "3", "4", "5"]
        : Array.from({ length: 11 }, (_, index) => String(index));
    summary.buckets = numericBuckets(
      scale,
      values.filter((value): value is string => typeof value === "string"),
    );
    return summary;
  }

  if (question.type === "multiple_choice" || question.type === "dropdown" || question.type === "checkboxes") {
    const counts = new Map(question.options.map((option) => [option.id, 0]));
    for (const value of values) {
      const ids = Array.isArray(value) ? value : [value];
      for (const id of ids) {
        if (counts.has(id)) counts.set(id, (counts.get(id) ?? 0) + 1);
      }
    }
    summary.buckets = question.options
      .filter((option) => option.label.trim())
      .map((option) => ({ label: option.label, count: counts.get(option.id) ?? 0 }));
    return summary;
  }

  summary.samples = labels.slice(0, 3).map((label) => (label.length > 160 ? `${label.slice(0, 157)}…` : label));
  return summary;
}

function translateCount(values: (string | string[] | undefined)[], expected: string): number {
  return values.filter((value) => value === expected).length;
}

export function summarizeForm(
  questions: Question[],
  responses: StoredResponse[],
  locale: Locale,
): QuestionSummary[] {
  return questions
    .map((question) => summarizeQuestion(question, responses, locale))
    .filter((summary): summary is QuestionSummary => summary != null);
}
