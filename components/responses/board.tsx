"use client";

import { useState, useTransition } from "react";
import { deleteResponse, summarizeFormResponses } from "@/app/actions/editor";
import { Wordmark } from "@/components/brand";
import { displayAnswer } from "@/lib/answers";
import { summarizeForm } from "@/lib/summary";
import type { EditorSnapshot, Locale, StoredResponse } from "@/lib/types";

function formatStamp(iso: string, locale: Locale): string {
  const tag = locale === "pt" ? "pt" : locale;
  return new Intl.DateTimeFormat(tag, { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

export function ResponsesBoard({
  form,
  responses,
  total,
  truncated,
  aiEnabled,
}: {
  form: EditorSnapshot;
  responses: StoredResponse[];
  total: number;
  truncated: boolean;
  aiEnabled: boolean;
}) {
  const summaries = summarizeForm(form.questions, responses, form.locale);
  const columns = form.questions.filter((question) => question.type !== "statement");
  const [openId, setOpenId] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const open = responses.find((response) => response.id === openId) ?? null;

  return (
    <div className="min-h-dvh" data-testid="responses">
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-4">
          <Wordmark />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">Responses</p>
            <h1 className="truncate font-serif text-2xl">{form.title.trim() || "Untitled form"}</h1>
          </div>
          <a className="btn btn-secondary" href={`/forms/${form.id}`}>
            Edit
          </a>
          <a className="btn btn-primary" href={`/forms/${form.id}/export`}>
            Export CSV
          </a>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <p className="text-sm text-muted">
            {total === 0 ? "No submissions yet." : `${total} submission${total === 1 ? "" : "s"}`}
            {truncated ? " · showing the latest 500" : ""}
          </p>
          {aiEnabled ? (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={pending || responses.length === 0}
              onClick={() => {
                setSummaryError(null);
                startTransition(async () => {
                  const result = await summarizeFormResponses(form.id);
                  if (!result.ok) setSummaryError(result.error);
                  else setSummary(result.text);
                });
              }}
            >
              {pending ? "Summarizing…" : "Summarize with Grok"}
            </button>
          ) : null}
        </div>

        {summaryError ? (
          <p className="text-sm text-rose" role="alert">
            {summaryError}
          </p>
        ) : null}
        {summary ? (
          <section className="card p-5">
            <h2 className="font-semibold">Summary</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6">{summary}</p>
          </section>
        ) : null}

        {summaries.length > 0 && responses.length > 0 ? (
          <section className="grid gap-3 md:grid-cols-2">
            {summaries.map((item) => (
              <article key={item.questionId} className="card p-4">
                <h2 className="font-semibold">{item.title}</h2>
                <p className="mt-1 text-xs text-muted">
                  {item.answered} of {item.total} answered
                  {item.average != null ? ` · average ${item.average}` : ""}
                </p>
                {item.buckets.length > 0 ? (
                  <ul className="mt-3 grid gap-2">
                    {item.buckets.map((bucket) => {
                      const width = item.answered === 0 ? 0 : Math.round((bucket.count / item.answered) * 100);
                      return (
                        <li key={bucket.label}>
                          <div className="flex justify-between gap-3 text-sm">
                            <span className="truncate">{bucket.label}</span>
                            <span className="text-muted">{bucket.count}</span>
                          </div>
                          <div className="mt-1 h-1.5 rounded-full bg-[#efeae2]">
                            <div className="h-1.5 rounded-full bg-moss" style={{ width: `${width}%` }} />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
                {item.samples.length > 0 ? (
                  <ul className="mt-3 grid gap-2 text-sm text-muted">
                    {item.samples.map((sample) => (
                      <li key={sample} className="border-l-2 border-line pl-3">
                        {sample}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            ))}
          </section>
        ) : null}

        {responses.length > 0 ? (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm" data-testid="responses-table">
              <thead className="bg-[#faf7f2] text-xs tracking-wide text-muted uppercase">
                <tr>
                  <th className="sticky left-0 bg-[#faf7f2] px-3 py-3 font-semibold">Submitted</th>
                  {columns.map((question) => (
                    <th key={question.id} className="px-3 py-3 font-semibold">
                      {question.title.trim() || "Untitled question"}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {responses.map((response) => (
                  <tr key={response.id} className="border-t border-line">
                    <th className="sticky left-0 bg-paper px-3 py-3 text-left font-medium" scope="row">
                      <button type="button" className="text-left underline decoration-line underline-offset-2" onClick={() => setOpenId(response.id)}>
                        {formatStamp(response.submittedAt, form.locale)}
                      </button>
                      {response.webhookStatus === "failed" ? (
                        <span className="mt-1 block text-xs text-rose" title={response.webhookError}>
                          Webhook failed
                        </span>
                      ) : null}
                    </th>
                    {columns.map((question) => (
                      <td key={question.id} className="max-w-[16rem] truncate px-3 py-3 text-muted">
                        {displayAnswer(question, response.answers[question.id], form.locale) || "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <section className="card p-8 text-center">
            <h2 className="font-serif text-3xl">Waiting for the first response</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              {form.published ? "Share the public link and submissions will show up here." : "Publish the form, then share its link."}
            </p>
            {form.published ? (
              <a className="btn btn-primary mt-5" href={`/f/${form.slug}`}>
                Open the form
              </a>
            ) : (
              <a className="btn btn-primary mt-5" href={`/forms/${form.id}`}>
                Back to the editor
              </a>
            )}
          </section>
        )}
      </main>

      {open ? (
        <div className="fixed inset-0 z-30 grid place-items-center bg-[rgba(27,36,48,0.46)] p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="response-title" className="card max-h-[85vh] w-full max-w-lg overflow-auto p-5">
            <div className="flex items-start justify-between gap-3">
              <h2 id="response-title" className="font-serif text-2xl">
                {formatStamp(open.submittedAt, form.locale)}
              </h2>
              <button type="button" className="btn btn-secondary" onClick={() => setOpenId(null)}>
                Close
              </button>
            </div>
            <dl className="mt-4 grid gap-4">
              {form.questions
                .filter((question) => question.type !== "statement")
                .map((question) => (
                  <div key={question.id}>
                    <dt className="text-xs font-semibold tracking-wide text-muted uppercase">
                      {question.title.trim() || "Untitled question"}
                    </dt>
                    <dd className="mt-1 whitespace-pre-wrap">
                      {displayAnswer(question, open.answers[question.id], form.locale) || "—"}
                    </dd>
                  </div>
                ))}
            </dl>
            <form action={deleteResponse.bind(null, form.id, open.id)} className="mt-6">
              <button className="btn btn-danger" type="submit">
                Delete response
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
