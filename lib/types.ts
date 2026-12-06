export const QUESTION_TYPES = [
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
] as const;

export type QuestionType = (typeof QUESTION_TYPES)[number];

export const LOCALES = ["en", "es", "pt"] as const;

export type Locale = (typeof LOCALES)[number];

export type Choice = {
  id: string;
  label: string;
};

export type LogicRule = {
  id: string;
  equals: string;
  targetId: string;
};

export type Question = {
  id: string;
  position: number;
  type: QuestionType;
  title: string;
  description: string;
  required: boolean;
  options: Choice[];
  logic: LogicRule[];
};

export type FormTheme = {
  primaryColor: string;
  backgroundColor: string;
  textColor: string;
  font: string;
  logoUrl: string;
};

export type ThankYou = {
  title: string;
  message: string;
  buttonLabel: string;
  redirectUrl: string;
};

export type EditorSnapshot = {
  id: string;
  slug: string;
  title: string;
  description: string;
  published: boolean;
  locale: Locale;
  theme: FormTheme;
  thankYou: ThankYou;
  webhookUrl: string;
  questions: Question[];
};

export type PublicForm = Omit<EditorSnapshot, "webhookUrl">;

export type AnswerValue = string | string[];

export type AnswerMap = Record<string, AnswerValue | undefined>;

export type FormListItem = {
  id: string;
  slug: string;
  title: string;
  description: string;
  published: boolean;
  locale: Locale;
  updatedAt: string;
  questionCount: number;
  responseCount: number;
};

export type StoredResponse = {
  id: string;
  submittedAt: string;
  webhookStatus: string;
  webhookError: string;
  answers: AnswerMap;
};

export const END = "end";

export function isQuestionType(value: string): value is QuestionType {
  return (QUESTION_TYPES as readonly string[]).includes(value);
}

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export function choiceQuestion(type: QuestionType): boolean {
  return type === "multiple_choice" || type === "checkboxes" || type === "dropdown";
}

export function discreteQuestion(type: QuestionType): boolean {
  return (
    choiceQuestion(type) ||
    type === "yes_no" ||
    type === "rating" ||
    type === "opinion_scale"
  );
}
