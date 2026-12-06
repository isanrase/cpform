"use client";

import { useState, useTransition } from "react";
import { generateForm } from "@/app/actions/editor";

const EXAMPLES = [
  "Certification interest form asking about experience, topics, and whether to follow up",
  "Event satisfaction survey with a rating and an open comment",
  "Design role application with portfolio link, years of experience, and start date",
];

export function GenerateDialog() {
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState(EXAMPLES[0]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <button type="button" className="btn btn-secondary" onClick={() => setOpen(true)}>
        Generate with Grok
      </button>
      {open ? (
        <div className="fixed inset-0 z-40 grid place-items-center bg-[rgba(27,36,48,0.46)] p-4" role="presentation">
          <div role="dialog" aria-modal="true" aria-labelledby="generate-title" className="card w-full max-w-xl p-5">
            <h2 id="generate-title" className="font-serif text-2xl">
              Generate a form
            </h2>
            <p className="mt-2 text-sm text-muted">
              Describe who the form is for. CPForm sends the prompt to the xAI API with the server&apos;s XAI_API_KEY and opens a draft.
            </p>
            <textarea
              className="area mt-4"
              value={prompt}
              maxLength={2000}
              onChange={(event) => setPrompt(event.target.value)}
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  className="rounded-full border border-line bg-white px-3 py-1 text-left text-xs text-muted"
                  onClick={() => setPrompt(example)}
                >
                  {example}
                </button>
              ))}
            </div>
            {error ? (
              <p className="mt-3 text-sm text-rose" role="alert">
                {error}
              </p>
            ) : null}
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={pending || prompt.trim().length < 8}
                onClick={() => {
                  setError(null);
                  startTransition(async () => {
                    const result = await generateForm(prompt);
                    if (result && !result.ok) setError(result.error);
                  });
                }}
              >
                {pending ? "Generating…" : "Create draft"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
