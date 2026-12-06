"use server";

import { submitResponse, type SubmitResult } from "@/lib/submit";

export async function submitPublicResponse(
  slug: string,
  answers: unknown,
  honeypot: string,
): Promise<SubmitResult> {
  return submitResponse(slug, answers, honeypot);
}
