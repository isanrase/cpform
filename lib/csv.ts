import { displayAnswer } from "@/lib/answers";
import type { Locale, Question, StoredResponse } from "@/lib/types";

export function csvCell(value: string): string {
  let safe = value.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  if (/^[=+\-@\t]/.test(safe)) safe = `'${safe}`;
  if (/[",\n]/.test(safe)) return `"${safe.replace(/"/g, '""')}"`;
  return safe;
}

export function responsesToCsv(
  questions: Question[],
  responses: StoredResponse[],
  locale: Locale,
): string {
  const columns = questions.filter((question) => question.type !== "statement");
  const header = ["Submitted at", ...columns.map((question) => question.title || "Untitled question")];
  const lines = [header.map(csvCell).join(",")];
  for (const response of responses) {
    const row = [
      response.submittedAt,
      ...columns.map((question) => displayAnswer(question, response.answers[question.id], locale)),
    ];
    lines.push(row.map(csvCell).join(","));
  }
  return `\uFEFF${lines.join("\r\n")}`;
}
