"use server";

import { redirect } from "next/navigation";
import { assertEditor } from "@/lib/auth";
import { aiEnabled, generateDraft, summarizeWithModel } from "@/lib/ai";
import { createBlankForm, createGeneratedForm, getDashboard, removeForm, removeResponse, saveEditorForm } from "@/lib/forms";
import { summarizeForm } from "@/lib/summary";
import { isLocale, type Locale } from "@/lib/types";
import { safeNextPath } from "@/lib/urls";

export async function createForm(): Promise<void> {
  await assertEditor();
  const form = await createBlankForm("en");
  redirect(`/forms/${form.id}`);
}

export async function saveForm(input: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  await assertEditor();
  return saveEditorForm(input);
}

export async function deleteForm(formId: string): Promise<void> {
  await assertEditor();
  if (!formId) return;
  await removeForm(formId);
  redirect("/");
}

export async function deleteResponse(formId: string, responseId: string): Promise<void> {
  await assertEditor();
  await removeResponse(formId, responseId);
}

export async function generateForm(prompt: string): Promise<{ ok: false; error: string } | undefined> {
  await assertEditor();
  if (!aiEnabled()) return { ok: false, error: "AI assist is not configured." };
  const text = prompt.trim();
  if (text.length < 8) return { ok: false, error: "Describe the form in a sentence or two." };
  let id = "";
  try {
    const draft = await generateDraft(text.slice(0, 2000));
    id = await createGeneratedForm(draft);
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "The model request failed." };
  }
  redirect(`/forms/${id}`);
}

export async function summarizeFormResponses(
  formId: string,
): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  await assertEditor();
  if (!aiEnabled()) return { ok: false, error: "AI assist is not configured." };
  const dashboard = await getDashboard(formId);
  if (!dashboard) return { ok: false, error: "Form not found." };
  if (dashboard.responses.length === 0) {
    return { ok: false, error: "There are no responses to summarize yet." };
  }
  try {
    const text = await summarizeWithModel({
      title: dashboard.form.title,
      responseCount: dashboard.total,
      summaries: summarizeForm(dashboard.form.questions, dashboard.responses, dashboard.form.locale),
    });
    return { ok: true, text };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "The model request failed." };
  }
}

export async function login(formData: FormData): Promise<void> {
  const { signIn } = await import("@/lib/auth");
  const password = String(formData.get("password") ?? "");
  const next = safeNextPath(String(formData.get("from") ?? "/"));
  const ok = await signIn(password);
  if (!ok) redirect(`/login?error=1&from=${encodeURIComponent(next)}`);
  redirect(next);
}

export async function createLocalizedForm(locale: string): Promise<void> {
  await assertEditor();
  const safe: Locale = isLocale(locale) ? locale : "en";
  const form = await createBlankForm(safe);
  redirect(`/forms/${form.id}`);
}
