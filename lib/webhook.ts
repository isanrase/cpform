import { displayAnswer } from "@/lib/answers";
import type { AnswerMap, Locale, Question } from "@/lib/types";
import { isHttpUrl } from "@/lib/urls";

export type WebhookDelivery = {
  status: "delivered" | "failed" | "";
  error: string;
};

export function webhookPayload(input: {
  formId: string;
  title: string;
  slug: string;
  responseId: string;
  submittedAt: string;
  questions: Question[];
  answers: AnswerMap;
  locale: Locale;
}) {
  const answers = input.questions
    .filter((question) => question.type !== "statement" && input.answers[question.id] != null)
    .map((question) => {
      const value = input.answers[question.id];
      return {
        questionId: question.id,
        type: question.type,
        title: question.title,
        value,
        display: displayAnswer(question, value, input.locale),
      };
    });

  return {
    event: "response.submitted",
    form: { id: input.formId, title: input.title, slug: input.slug },
    response: {
      id: input.responseId,
      submittedAt: input.submittedAt,
      answers,
    },
  };
}

export async function deliverWebhook(
  url: string,
  body: unknown,
  fetchImpl: typeof fetch = fetch,
): Promise<WebhookDelivery> {
  if (!isHttpUrl(url)) return { status: "", error: "" };
  try {
    const response = await fetchImpl(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "CPForm",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
      redirect: "follow",
    });
    if (!response.ok) {
      return { status: "failed", error: `HTTP ${response.status}`.slice(0, 200) };
    }
    return { status: "delivered", error: "" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Webhook request failed";
    return { status: "failed", error: message.slice(0, 200) };
  }
}
