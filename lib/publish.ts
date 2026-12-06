import type { EditorSnapshot } from "@/lib/types";
import { choiceQuestion } from "@/lib/types";
import { isHttpUrl, isSafeRedirect } from "@/lib/urls";

export function publishBlockers(form: Pick<
  EditorSnapshot,
  "title" | "questions" | "thankYou" | "webhookUrl" | "theme"
>): string[] {
  const issues: string[] = [];
  if (!form.title.trim()) issues.push("Add a title before publishing.");
  if (form.questions.length === 0) issues.push("Add at least one question before publishing.");
  for (const question of form.questions) {
    if (!choiceQuestion(question.type)) continue;
    const count = question.options.filter((option) => option.label.trim()).length;
    if (count < 2) {
      const name = question.title.trim() || "Untitled question";
      issues.push(`Add at least two choices to "${name}".`);
    }
  }
  if (form.thankYou.redirectUrl && !isSafeRedirect(form.thankYou.redirectUrl)) {
    issues.push("The thank-you button link must be an http(s) URL or a path starting with /.");
  }
  if (form.webhookUrl && !isHttpUrl(form.webhookUrl)) {
    issues.push("The webhook URL must start with http:// or https://.");
  }
  if (form.theme.logoUrl && !isHttpUrl(form.theme.logoUrl)) {
    issues.push("The logo must be an http(s) URL.");
  }
  return issues;
}
