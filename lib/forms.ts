import "server-only";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { answersFromRows } from "@/lib/answers";
import { prisma } from "@/lib/db";
import { defaultThankYou, untitledFormTitle, welcomeCopy } from "@/lib/i18n";
import { blankQuestion } from "@/lib/questions";
import { parseEditorForm } from "@/lib/parse-form";
import { normalizeSlug } from "@/lib/slug";
import type {
  Choice,
  EditorSnapshot,
  FormListItem,
  Locale,
  LogicRule,
  PublicForm,
  Question,
  StoredResponse,
} from "@/lib/types";
import { isLocale } from "@/lib/types";
import { toPublicForm } from "@/lib/public-form";
import type { GeneratedDraft } from "@/lib/ai-parse";

type QuestionRow = {
  id: string;
  position: number;
  type: string;
  title: string;
  description: string;
  required: boolean;
  optionsJson: string;
  logicJson: string;
};

type FormRow = {
  id: string;
  slug: string;
  title: string;
  description: string;
  published: boolean;
  locale: string;
  primaryColor: string;
  backgroundColor: string;
  textColor: string;
  font: string;
  logoUrl: string;
  thankYouTitle: string;
  thankYouMessage: string;
  thankYouButtonLabel: string;
  thankYouRedirectUrl: string;
  webhookUrl: string;
  questions: QuestionRow[];
};

function parseJsonArray<T>(json: string, map: (value: unknown) => T | null): T[] {
  try {
    const parsed = JSON.parse(json) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      const mapped = map(item);
      return mapped ? [mapped] : [];
    });
  } catch {
    return [];
  }
}

function toQuestion(row: QuestionRow): Question | null {
  if (!isQuestionTypeSafe(row.type)) return null;
  return {
    id: row.id,
    position: row.position,
    type: row.type,
    title: row.title,
    description: row.description,
    required: row.required,
    options: parseJsonArray(row.optionsJson, (item) => {
      if (!item || typeof item !== "object") return null;
      const record = item as { id?: unknown; label?: unknown };
      if (typeof record.id !== "string" || typeof record.label !== "string") return null;
      return { id: record.id, label: record.label } satisfies Choice;
    }),
    logic: parseJsonArray(row.logicJson, (item) => {
      if (!item || typeof item !== "object") return null;
      const record = item as { id?: unknown; equals?: unknown; targetId?: unknown };
      if (typeof record.id !== "string" || typeof record.equals !== "string" || typeof record.targetId !== "string") {
        return null;
      }
      return { id: record.id, equals: record.equals, targetId: record.targetId } satisfies LogicRule;
    }),
  };
}

function isQuestionTypeSafe(value: string): value is Question["type"] {
  return (
    value === "statement" ||
    value === "short_text" ||
    value === "long_text" ||
    value === "email" ||
    value === "phone" ||
    value === "number" ||
    value === "date" ||
    value === "multiple_choice" ||
    value === "checkboxes" ||
    value === "dropdown" ||
    value === "yes_no" ||
    value === "rating" ||
    value === "opinion_scale"
  );
}

export function toEditorSnapshot(row: FormRow): EditorSnapshot {
  const locale: Locale = isLocale(row.locale) ? row.locale : "en";
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    published: row.published,
    locale,
    theme: {
      primaryColor: row.primaryColor,
      backgroundColor: row.backgroundColor,
      textColor: row.textColor,
      font: row.font,
      logoUrl: row.logoUrl,
    },
    thankYou: {
      title: row.thankYouTitle,
      message: row.thankYouMessage,
      buttonLabel: row.thankYouButtonLabel,
      redirectUrl: row.thankYouRedirectUrl,
    },
    webhookUrl: row.webhookUrl,
    questions: row.questions.flatMap((question) => {
      const mapped = toQuestion(question);
      return mapped ? [mapped] : [];
    }),
  };
}

const formInclude = {
  questions: { orderBy: { position: "asc" as const } },
};

async function uniqueSlug(base: string, ignoreId?: string): Promise<string> {
  const root = normalizeSlug(base) || "form";
  let slug = root;
  let suffix = 2;
  while (true) {
    const existing = await prisma.form.findUnique({ where: { slug }, select: { id: true } });
    if (!existing || existing.id === ignoreId) return slug;
    slug = `${root.slice(0, 50)}-${suffix}`;
    suffix += 1;
  }
}

export async function listForms(): Promise<FormListItem[]> {
  const forms = await prisma.form.findMany({
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { questions: true, responses: true } } },
  });
  return forms.map((form) => ({
    id: form.id,
    slug: form.slug,
    title: form.title,
    description: form.description,
    published: form.published,
    locale: isLocale(form.locale) ? form.locale : "en",
    updatedAt: form.updatedAt.toISOString(),
    questionCount: form._count.questions,
    responseCount: form._count.responses,
  }));
}

export async function getEditorForm(id: string): Promise<{ form: EditorSnapshot; responseCount: number } | null> {
  const row = await prisma.form.findUnique({
    where: { id },
    include: { ...formInclude, _count: { select: { responses: true } } },
  });
  if (!row) return null;
  return { form: toEditorSnapshot(row), responseCount: row._count.responses };
}

export async function getPublicForm(slug: string): Promise<PublicForm | null> {
  const row = await prisma.form.findFirst({
    where: { slug, published: true },
    include: formInclude,
  });
  if (!row) return null;
  return toPublicForm(toEditorSnapshot(row));
}

export async function createBlankForm(locale: Locale = "en"): Promise<EditorSnapshot> {
  const title = untitledFormTitle(locale);
  const slug = await uniqueSlug(locale === "en" ? "untitled-form" : title);
  const welcome = blankQuestion("statement", 0);
  const copy = welcomeCopy(locale);
  welcome.title = copy.title;
  welcome.description = copy.description;
  const thanks = defaultThankYou(locale);
  const row = await prisma.form.create({
    data: {
      title,
      slug,
      locale,
      thankYouTitle: thanks.title,
      thankYouMessage: thanks.message,
      questions: { create: questionCreate(welcome) },
    },
    include: formInclude,
  });
  revalidatePath("/");
  return toEditorSnapshot(row);
}

function questionCreate(question: Question) {
  return {
    id: question.id,
    position: question.position,
    type: question.type,
    title: question.title,
    description: question.description,
    required: question.required,
    optionsJson: JSON.stringify(question.options),
    logicJson: JSON.stringify(question.logic),
  };
}

export async function saveEditorForm(input: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = parseEditorForm(input);
  if (!parsed.ok) return parsed;
  const existing = await prisma.form.findUnique({ where: { id: parsed.form.id } });
  if (!existing) return { ok: false, error: "Form not found." };

  const slug = normalizeSlug(parsed.form.slug) || existing.slug;
  const clash = await prisma.form.findFirst({
    where: { slug, NOT: { id: existing.id } },
    select: { id: true },
  });
  if (clash) return { ok: false, error: "That public link is already in use." };

  const ids = parsed.form.questions.map((question) => question.id);
  const foreign = ids.length
    ? await prisma.question.findMany({
        where: { id: { in: ids }, NOT: { formId: existing.id } },
        select: { id: true },
      })
    : [];
  if (foreign.length > 0) return { ok: false, error: "A question id belongs to another form." };

  try {
    await prisma.$transaction(async (tx) => {
      await tx.form.update({
        where: { id: existing.id },
        data: {
          slug,
          title: parsed.form.title,
          description: parsed.form.description,
          published: parsed.form.published,
          locale: parsed.form.locale,
          primaryColor: parsed.form.theme.primaryColor,
          backgroundColor: parsed.form.theme.backgroundColor,
          textColor: parsed.form.theme.textColor,
          font: parsed.form.theme.font,
          logoUrl: parsed.form.theme.logoUrl,
          thankYouTitle: parsed.form.thankYou.title,
          thankYouMessage: parsed.form.thankYou.message,
          thankYouButtonLabel: parsed.form.thankYou.buttonLabel,
          thankYouRedirectUrl: parsed.form.thankYou.redirectUrl,
          webhookUrl: parsed.form.webhookUrl,
        },
      });
      if (ids.length === 0) {
        await tx.question.deleteMany({ where: { formId: existing.id } });
      } else {
        await tx.question.deleteMany({ where: { formId: existing.id, id: { notIn: ids } } });
      }
      for (const question of parsed.form.questions) {
        const data = questionCreate(question);
        await tx.question.upsert({
          where: { id: question.id },
          create: { ...data, formId: existing.id },
          update: data,
        });
      }
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, error: "That public link is already in use." };
    }
    throw error;
  }

  return { ok: true };
}

export async function removeForm(id: string): Promise<void> {
  const existing = await prisma.form.findUnique({ where: { id }, select: { slug: true } });
  if (!existing) return;
  await prisma.form.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath(`/f/${existing.slug}`);
}

export async function createGeneratedForm(draft: GeneratedDraft): Promise<string> {
  const slug = await uniqueSlug(draft.title);
  const thanksTitle = draft.thankYouTitle || defaultThankYou(draft.locale).title;
  const thanksMessage = draft.thankYouMessage || defaultThankYou(draft.locale).message;
  const row = await prisma.form.create({
    data: {
      title: draft.title,
      description: draft.description,
      slug,
      locale: draft.locale,
      published: false,
      thankYouTitle: thanksTitle,
      thankYouMessage: thanksMessage,
      questions: { create: draft.questions.map(questionCreate) },
    },
  });
  revalidatePath("/");
  return row.id;
}

export type DashboardData = {
  form: EditorSnapshot;
  responses: StoredResponse[];
  total: number;
  truncated: boolean;
};

export async function getDashboard(formId: string): Promise<DashboardData | null> {
  const form = await prisma.form.findUnique({ where: { id: formId }, include: formInclude });
  if (!form) return null;
  const total = await prisma.response.count({ where: { formId } });
  const rows = await prisma.response.findMany({
    where: { formId },
    orderBy: { submittedAt: "desc" },
    take: 500,
    include: { answers: true },
  });
  return {
    form: toEditorSnapshot(form),
    total,
    truncated: total > rows.length,
    responses: rows.map((row) => ({
      id: row.id,
      submittedAt: row.submittedAt.toISOString(),
      webhookStatus: row.webhookStatus,
      webhookError: row.webhookError,
      answers: answersFromRows(row.answers),
    })),
  };
}

export async function removeResponse(formId: string, responseId: string): Promise<void> {
  await prisma.response.deleteMany({ where: { id: responseId, formId } });
  revalidatePath(`/forms/${formId}/responses`);
}
