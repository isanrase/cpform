import { newId } from "@/lib/id";
import type { Question, QuestionType } from "@/lib/types";
import { choiceQuestion, discreteQuestion } from "@/lib/types";

export const TYPE_META: Record<
  QuestionType,
  { label: string; blurb: string; group: "Screens" | "Text" | "Choice" | "Rating" }
> = {
  statement: { label: "Welcome / statement", blurb: "A screen with no answer.", group: "Screens" },
  short_text: { label: "Short text", blurb: "One line.", group: "Text" },
  long_text: { label: "Long text", blurb: "A paragraph.", group: "Text" },
  email: { label: "Email", blurb: "Checks that it looks like an email.", group: "Text" },
  phone: { label: "Phone", blurb: "A phone number.", group: "Text" },
  number: { label: "Number", blurb: "A numeric answer.", group: "Text" },
  date: { label: "Date", blurb: "A calendar date.", group: "Text" },
  multiple_choice: { label: "Multiple choice", blurb: "Pick one.", group: "Choice" },
  checkboxes: { label: "Checkboxes", blurb: "Pick several.", group: "Choice" },
  dropdown: { label: "Dropdown", blurb: "A compact list.", group: "Choice" },
  yes_no: { label: "Yes / No", blurb: "Two clear answers.", group: "Choice" },
  rating: { label: "Rating", blurb: "A score from 1 to 5.", group: "Rating" },
  opinion_scale: { label: "Opinion scale", blurb: "A score from 0 to 10.", group: "Rating" },
};

export const TYPE_GROUPS = ["Screens", "Text", "Choice", "Rating"] as const;

export function blankQuestion(type: QuestionType, position: number): Question {
  const needsOptions = choiceQuestion(type);
  return {
    id: newId(),
    position,
    type,
    title: type === "statement" ? "Welcome" : "",
    description: "",
    required: type !== "statement",
    options: needsOptions
      ? [
          { id: newId(), label: "Option A" },
          { id: newId(), label: "Option B" },
        ]
      : [],
    logic: [],
  };
}

export function withQuestionType(question: Question, type: QuestionType): Question {
  const next: Question = {
    ...question,
    type,
    required: type === "statement" ? false : question.required,
    logic: discreteQuestion(type) ? question.logic : [],
  };
  if (choiceQuestion(type) && next.options.length < 2) {
    next.options = [
      { id: newId(), label: "Option A" },
      { id: newId(), label: "Option B" },
    ];
  }
  return next;
}

export function logicChoices(question: Question): { value: string; label: string }[] {
  if (question.type === "yes_no") {
    return [
      { value: "yes", label: "Yes" },
      { value: "no", label: "No" },
    ];
  }
  if (question.type === "rating") {
    return [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) }));
  }
  if (question.type === "opinion_scale") {
    return Array.from({ length: 11 }, (_, n) => ({ value: String(n), label: String(n) }));
  }
  if (choiceQuestion(question.type)) {
    return question.options
      .filter((option) => option.label.trim())
      .map((option) => ({ value: option.id, label: option.label }));
  }
  return [];
}

export function questionLabel(question: Question): string {
  return question.title.trim() || "Untitled question";
}
