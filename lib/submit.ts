import "server-only";

import { parseAnswerMap } from "@/lib/answers";
import { prisma } from "@/lib/db";
import { evaluatePath } from "@/lib/flow";
import { toEditorSnapshot } from "@/lib/forms";
import type { Issue } from "@/lib/validation";
import { deliverWebhook, webhookPayload } from "@/lib/webhook";

export type SubmitResult =
  | { ok: true }
  | { ok: false; error: "unavailable" | "saveFailed"; questionId?: string; issue?: Issue };

export async function submitResponse(slug: string, rawAnswers: unknown, honeypot: string): Promise<SubmitResult> {
  if (honeypot.trim()) return { ok: true };

  const row = await prisma.form.findFirst({
    where: { slug, published: true },
    include: { questions: { orderBy: { position: "asc" } } },
  });
  if (!row) return { ok: false, error: "unavailable" };

  const form = toEditorSnapshot(row);
  const path = evaluatePath(form.questions, parseAnswerMap(rawAnswers));
  if (!path.ok) return { ok: false, error: "saveFailed", questionId: path.questionId, issue: path.issue };

  const created = await prisma.response.create({
    data: {
      formId: form.id,
      answers: {
        create: Object.entries(path.answers).flatMap(([questionId, value]) =>
          value == null ? [] : [{ questionId, valueJson: JSON.stringify(value) }],
        ),
      },
    },
  });

  if (form.webhookUrl) {
    const payload = webhookPayload({
      formId: form.id,
      title: form.title,
      slug: form.slug,
      responseId: created.id,
      submittedAt: created.submittedAt.toISOString(),
      questions: path.visited,
      answers: path.answers,
      locale: form.locale,
    });
    const delivery = await deliverWebhook(form.webhookUrl, payload);
    if (delivery.status) {
      await prisma.response.update({
        where: { id: created.id },
        data: { webhookStatus: delivery.status, webhookError: delivery.error },
      });
    }
  }

  return { ok: true };
}
