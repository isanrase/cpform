import type { AnswerValue, Question } from "@/lib/types";
import { choiceQuestion } from "@/lib/types";

export type Issue =
  | "required"
  | "invalidEmail"
  | "invalidPhone"
  | "invalidNumber"
  | "invalidDate"
  | "chooseOne"
  | "chooseAtLeastOne";

export function isEmptyAnswer(value: AnswerValue | undefined): boolean {
  if (value == null) return true;
  if (Array.isArray(value)) return value.length === 0;
  return value.trim() === "";
}

function selectableOptions(question: Question) {
  return question.options.filter((option) => option.label.trim());
}

export function validateAnswer(question: Question, value: AnswerValue | undefined): Issue | null {
  if (question.type === "statement") return null;
  if (choiceQuestion(question.type) && selectableOptions(question).length === 0) return null;

  if (isEmptyAnswer(value)) {
    if (!question.required) return null;
    if (question.type === "checkboxes") return "chooseAtLeastOne";
    if (
      question.type === "multiple_choice" ||
      question.type === "dropdown" ||
      question.type === "yes_no" ||
      question.type === "rating" ||
      question.type === "opinion_scale"
    ) {
      return "chooseOne";
    }
    return "required";
  }

  if (value == null) return null;

  if (Array.isArray(value)) {
    if (question.type !== "checkboxes") return "chooseOne";
    const allowed = new Set(selectableOptions(question).map((option) => option.id));
    if (value.length === 0) return question.required ? "chooseAtLeastOne" : null;
    return value.every((item) => allowed.has(item)) ? null : "chooseOne";
  }

  switch (question.type) {
    case "email":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? null : "invalidEmail";
    case "phone": {
      const digits = value.replace(/\D/g, "");
      return digits.length >= 7 && digits.length <= 15 && /^[+\d().\-\s]+$/.test(value.trim())
        ? null
        : "invalidPhone";
    }
    case "number":
      return value.trim() !== "" && Number.isFinite(Number(value)) ? null : "invalidNumber";
    case "date":
      return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00`))
        ? null
        : "invalidDate";
    case "yes_no":
      return value === "yes" || value === "no" ? null : "chooseOne";
    case "rating":
      return ["1", "2", "3", "4", "5"].includes(value) ? null : "chooseOne";
    case "opinion_scale":
      return /^(?:10|[0-9])$/.test(value) ? null : "chooseOne";
    case "multiple_choice":
    case "dropdown":
      return selectableOptions(question).some((option) => option.id === value) ? null : "chooseOne";
    case "checkboxes":
      return "chooseOne";
    default:
      return null;
  }
}

export function normalizeAnswer(question: Question, value: AnswerValue): AnswerValue {
  if (Array.isArray(value)) {
    const allowed = new Set(selectableOptions(question).map((option) => option.id));
    const picked = new Set(value.filter((item) => allowed.has(item)));
    return question.options.map((option) => option.id).filter((id) => picked.has(id));
  }
  const text = value.trim();
  switch (question.type) {
    case "email":
      return text.toLowerCase().slice(0, 200);
    case "short_text":
      return text.slice(0, 400);
    case "long_text":
      return text.slice(0, 4000);
    case "phone":
      return text.replace(/\s+/g, " ").slice(0, 40);
    case "number":
      return text.slice(0, 40);
    default:
      return text.slice(0, 400);
  }
}
