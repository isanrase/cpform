import { DEFAULT_THEME, isFontId } from "@/lib/theme";
import type { Choice, EditorSnapshot, Locale, LogicRule, Question, QuestionType } from "@/lib/types";
import { END, discreteQuestion, isLocale, isQuestionType } from "@/lib/types";
import { isHttpUrl, isSafeRedirect } from "@/lib/urls";
import { normalizeSlug } from "@/lib/slug";

const ID_RE = /^[A-Za-z0-9_-]{4,80}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cleanLine(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\u0000/g, "").replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, " ").trim().slice(0, max);
}

function cleanBlock(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\u0000/g, "").replace(/\r\n/g, "\n").trim().slice(0, max);
}

function cleanColor(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const color = value.trim();
  return /^#[0-9a-fA-F]{6}$/.test(color) ? color.toLowerCase() : fallback;
}

export type ParseResult =
  | { ok: true; form: EditorSnapshot }
  | { ok: false; error: string };

export function parseEditorForm(input: unknown, fallbackSlug = "form"): ParseResult {
  if (!isRecord(input)) return { ok: false, error: "The form payload is not valid." };
  if (typeof input.id !== "string" || !ID_RE.test(input.id)) {
    return { ok: false, error: "The form id is not valid." };
  }

  const locale: Locale = typeof input.locale === "string" && isLocale(input.locale) ? input.locale : "en";
  const slug = normalizeSlug(typeof input.slug === "string" ? input.slug : "") || normalizeSlug(fallbackSlug) || "form";
  const themeInput = isRecord(input.theme) ? input.theme : {};
  const font = typeof themeInput.font === "string" && isFontId(themeInput.font) ? themeInput.font : DEFAULT_THEME.font;
  const logoUrl = cleanLine(themeInput.logoUrl, 500);
  if (logoUrl && !isHttpUrl(logoUrl)) return { ok: false, error: "The logo must be an http(s) URL." };

  const thanksInput = isRecord(input.thankYou) ? input.thankYou : {};
  const redirectUrl = cleanLine(thanksInput.redirectUrl, 500);
  if (redirectUrl && !isSafeRedirect(redirectUrl)) {
    return { ok: false, error: "The thank-you button link must be an http(s) URL or a path starting with /." };
  }

  const webhookUrl = cleanLine(input.webhookUrl, 500);
  if (webhookUrl && !isHttpUrl(webhookUrl)) {
    return { ok: false, error: "The webhook URL must start with http:// or https://." };
  }

  if (!Array.isArray(input.questions) || input.questions.length > 40) {
    return { ok: false, error: "A form can have at most 40 questions." };
  }

  const questions: Question[] = [];
  const seen = new Set<string>();
  for (const item of input.questions) {
    const parsed = parseQuestion(item, questions.length);
    if (!parsed.ok) return parsed;
    if (seen.has(parsed.question.id)) return { ok: false, error: "Two questions share the same id." };
    seen.add(parsed.question.id);
    questions.push(parsed.question);
  }

  const known = new Set(questions.map((question) => question.id));
  for (const question of questions) {
    question.logic = question.logic.filter(
      (rule) => rule.targetId === END || (known.has(rule.targetId) && rule.targetId !== question.id),
    );
  }

  return {
    ok: true,
    form: {
      id: input.id,
      slug,
      title: cleanLine(input.title, 140),
      description: cleanBlock(input.description, 400),
      published: input.published === true,
      locale,
      theme: {
        primaryColor: cleanColor(themeInput.primaryColor, DEFAULT_THEME.primaryColor),
        backgroundColor: cleanColor(themeInput.backgroundColor, DEFAULT_THEME.backgroundColor),
        textColor: cleanColor(themeInput.textColor, DEFAULT_THEME.textColor),
        font,
        logoUrl,
      },
      thankYou: {
        title: cleanLine(thanksInput.title, 140),
        message: cleanBlock(thanksInput.message, 800),
        buttonLabel: cleanLine(thanksInput.buttonLabel, 40),
        redirectUrl,
      },
      webhookUrl,
      questions,
    },
  };
}

function parseQuestion(input: unknown, position: number): { ok: true; question: Question } | { ok: false; error: string } {
  if (!isRecord(input)) return { ok: false, error: "A question is not valid." };
  if (typeof input.id !== "string" || !ID_RE.test(input.id)) {
    return { ok: false, error: "A question id is not valid." };
  }
  if (typeof input.type !== "string" || !isQuestionType(input.type)) {
    return { ok: false, error: "A question type is not supported." };
  }
  const type: QuestionType = input.type;
  const options = parseOptions(input.options);
  if (!options.ok) return options;
  const logic = type === "statement" || !discreteQuestion(type) ? [] : parseLogic(input.logic);
  if (!Array.isArray(logic)) return logic;

  return {
    ok: true,
    question: {
      id: input.id,
      position,
      type,
      title: cleanLine(input.title, 200),
      description: cleanBlock(input.description, 600),
      required: type === "statement" ? false : input.required === true,
      options: type === "multiple_choice" || type === "checkboxes" || type === "dropdown" ? options.options : [],
      logic,
    },
  };
}

function parseOptions(input: unknown): { ok: true; options: Choice[] } | { ok: false; error: string } {
  if (input == null) return { ok: true, options: [] };
  if (!Array.isArray(input) || input.length > 24) {
    return { ok: false, error: "A question can have at most 24 choices." };
  }
  const options: Choice[] = [];
  const seen = new Set<string>();
  for (const item of input) {
    if (!isRecord(item) || typeof item.id !== "string" || !ID_RE.test(item.id)) {
      return { ok: false, error: "A choice id is not valid." };
    }
    if (seen.has(item.id)) return { ok: false, error: "Two choices share the same id." };
    seen.add(item.id);
    options.push({ id: item.id, label: cleanLine(item.label, 160) });
  }
  return { ok: true, options };
}

function parseLogic(input: unknown): LogicRule[] | { ok: false; error: string } {
  if (input == null) return [];
  if (!Array.isArray(input) || input.length > 8) {
    return { ok: false, error: "A question can have at most 8 logic rules." };
  }
  const rules: LogicRule[] = [];
  for (const item of input) {
    if (!isRecord(item) || typeof item.id !== "string" || !ID_RE.test(item.id)) {
      return { ok: false, error: "A logic rule is not valid." };
    }
    if (typeof item.targetId !== "string" || (item.targetId !== END && !ID_RE.test(item.targetId))) {
      return { ok: false, error: "A logic rule points somewhere that is not a question." };
    }
    rules.push({
      id: item.id,
      equals: cleanLine(item.equals, 80),
      targetId: item.targetId,
    });
  }
  return rules;
}
