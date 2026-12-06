import { yesNoKeys } from "@/lib/i18n";
import type { Locale, Question } from "@/lib/types";

export type KeyAction = { action: "set" | "toggle"; value: string };

function letterIndex(key: string): number | null {
  if (!/^[a-z]$/i.test(key)) return null;
  return key.toLowerCase().charCodeAt(0) - 97;
}

function optionAt(question: Question, index: number): string | null {
  const options = question.options.filter((option) => option.label.trim());
  return options[index]?.id ?? null;
}

export function choiceFromKey(question: Question, locale: Locale, key: string): KeyAction | null {
  if (key.length !== 1) return null;
  const lower = key.toLowerCase();

  if (question.type === "multiple_choice") {
    const index = letterIndex(lower);
    if (index == null) return null;
    const id = optionAt(question, index);
    return id ? { action: "set", value: id } : null;
  }

  if (question.type === "checkboxes") {
    const index = letterIndex(lower);
    if (index == null) return null;
    const id = optionAt(question, index);
    return id ? { action: "toggle", value: id } : null;
  }

  if (question.type === "yes_no") {
    const keys = yesNoKeys(locale);
    if (lower === keys.yes || lower === "a" || key === "1") return { action: "set", value: "yes" };
    if (lower === keys.no || lower === "b" || key === "2") return { action: "set", value: "no" };
    return null;
  }

  if (question.type === "rating" && /^[1-5]$/.test(key)) {
    return { action: "set", value: key };
  }

  if (question.type === "opinion_scale" && /^[0-9]$/.test(key)) {
    return { action: "set", value: key };
  }

  return null;
}
