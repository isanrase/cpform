"use client";

import { useEffect, useRef, useState } from "react";
import { saveForm } from "@/app/actions/editor";
import { Wordmark } from "@/components/brand";
import { AppearancePanel, EndingPanel, SettingsPanel } from "@/components/editor/panels";
import { QuestionEditor } from "@/components/editor/question-editor";
import { QuestionList } from "@/components/editor/question-list";
import { Runner } from "@/components/respondent/runner";
import { moveItem } from "@/lib/move";
import { publishBlockers } from "@/lib/publish";
import { toPublicForm } from "@/lib/public-form";
import { TYPE_GROUPS, TYPE_META, blankQuestion } from "@/lib/questions";
import type { EditorSnapshot, Question, QuestionType } from "@/lib/types";

const TABS = [
  ["questions", "Questions"],
  ["appearance", "Appearance"],
  ["ending", "Ending"],
  ["settings", "Settings"],
] as const;

type Tab = (typeof TABS)[number][0];

export function Builder({
  initial,
  responseCount,
}: {
  initial: EditorSnapshot;
  responseCount: number;
}) {
  const [form, setForm] = useState(initial);
  const [tab, setTab] = useState<Tab>("questions");
  const [selectedId, setSelectedId] = useState<string | null>(initial.questions[0]?.id ?? null);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [mobilePreview, setMobilePreview] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sortable, setSortable] = useState(false);
  const latest = useRef(form);
  const dirty = useRef(false);
  const sending = useRef(false);
  const timer = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const selected = form.questions.find((question) => question.id === selectedId) ?? form.questions[0] ?? null;
  const publishIssues = form.published ? publishBlockers(form) : [];

  async function flush() {
    if (sending.current || !dirty.current) return;
    sending.current = true;
    const snapshot = latest.current;
    dirty.current = false;
    setStatus("saving");
    const result = await saveForm(snapshot);
    sending.current = false;
    if (!result.ok) {
      if (latest.current === snapshot) dirty.current = true;
      setStatus("error");
      setError(result.error);
    } else if (!dirty.current) {
      setStatus("saved");
    }
    if (dirty.current) await flush();
  }

  function commit(next: EditorSnapshot, immediate = false) {
    latest.current = next;
    dirty.current = true;
    setError(null);
    setForm(next);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      void flush();
    }, immediate ? 0 : 450);
  }

  useEffect(() => {
    // dnd-kit accessibility ids differ between the server and the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSortable(true);
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    document.getElementById(`q-row-${selectedId}`)?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (pickerOpen && !dialog.open) dialog.showModal();
    if (!pickerOpen && dialog.open) dialog.close();
  }, [pickerOpen]);

  function updateQuestion(next: Question) {
    commit({
      ...form,
      questions: form.questions.map((question) => (question.id === next.id ? next : question)),
    });
  }

  function reorder(from: number, to: number) {
    commit(
      {
        ...form,
        questions: moveItem(form.questions, from, to).map((question, position) => ({ ...question, position })),
      },
      true,
    );
  }

  function addQuestion(type: QuestionType) {
    const question = blankQuestion(type, form.questions.length);
    commit({ ...form, questions: [...form.questions, question] }, true);
    setSelectedId(question.id);
    setTab("questions");
    setPickerOpen(false);
  }

  function removeQuestion(id: string) {
    const index = form.questions.findIndex((question) => question.id === id);
    const questions = form.questions
      .filter((question) => question.id !== id)
      .map((question, position) => ({
        ...question,
        position,
        logic: question.logic.filter((rule) => rule.targetId !== id),
      }));
    commit({ ...form, questions }, true);
    setSelectedId(questions[Math.max(0, index - 1)]?.id ?? null);
  }

  function togglePublished() {
    if (form.published) {
      commit({ ...form, published: false }, true);
      return;
    }
    const issues = publishBlockers(form);
    if (issues.length > 0) {
      setError(issues[0] ?? null);
      return;
    }
    commit({ ...form, published: true }, true);
  }

  async function copyLink() {
    const url = `${window.location.origin}/f/${form.slug}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  const publicUrl = `/f/${form.slug}`;

  return (
    <div className="min-h-dvh" data-testid="builder">
      <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur">
        <div className="flex flex-wrap items-center gap-3 px-4 py-3 lg:px-6">
          <Wordmark />
          <label className="min-w-[12rem] flex-1">
            <span className="sr-only">Form title</span>
            <input
              className="w-full bg-transparent text-lg font-semibold tracking-tight outline-none"
              value={form.title}
              placeholder="Untitled form"
              onChange={(event) => commit({ ...form, title: event.target.value })}
            />
          </label>
          <p className="text-sm text-muted" aria-live="polite">
            {status === "saving" ? "Saving…" : status === "saved" ? "Saved" : status === "error" ? "Not saved" : ""}
          </p>
          <a className="btn btn-secondary" href={`/forms/${form.id}/responses`}>
            Responses
            <span className="text-muted">{responseCount}</span>
          </a>
          <button type="button" className="btn btn-secondary lg:hidden" onClick={() => setMobilePreview(true)}>
            Preview
          </button>
          {form.published ? (
            <a className="btn btn-secondary" href={publicUrl} target="_blank" rel="noreferrer">
              Open
            </a>
          ) : null}
          <button type="button" className="btn btn-secondary" onClick={() => void copyLink()}>
            {copied ? "Copied" : "Copy link"}
          </button>
          <button
            type="button"
            className="switch"
            role="switch"
            aria-checked={form.published}
            aria-label={form.published ? "Published" : "Draft"}
            onClick={togglePublished}
          >
            <span />
          </button>
          <span className={form.published ? "pill pill-live" : "pill pill-draft"}>{form.published ? "Published" : "Draft"}</span>
        </div>
        <div className="flex gap-1 overflow-x-auto px-4 pb-3 lg:px-6">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`rounded-full px-3 py-1.5 text-sm font-semibold ${tab === id ? "bg-ink text-white" : "text-muted"}`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {error ? (
        <p className="bg-rose/10 px-4 py-2 text-sm text-rose" role="alert">
          {error}
        </p>
      ) : null}
      {form.published && publishIssues.length > 0 ? (
        <p className="bg-[#fff4e8] px-4 py-2 text-sm text-[#8a3b12]">{publishIssues[0]}</p>
      ) : null}

      {tab === "questions" ? (
        <div className="grid lg:h-[calc(100dvh-7.4rem)] lg:grid-cols-[280px_minmax(0,1fr)_minmax(320px,420px)]">
          <aside className="border-b border-line p-3 lg:overflow-y-auto lg:border-r lg:border-b-0">
            <button type="button" className="btn btn-primary mb-3 w-full" onClick={() => setPickerOpen(true)}>
              Add question
            </button>
            {form.questions.length === 0 ? (
              <p className="px-1 text-sm text-muted">Add a welcome screen or the first question.</p>
            ) : (
              <QuestionList
                questions={form.questions}
                selectedId={selected?.id ?? null}
                onSelect={setSelectedId}
                onReorder={reorder}
                sortable={sortable}
              />
            )}
          </aside>
          <section className="overflow-y-auto p-4 lg:p-6">
            {selected ? (
              <QuestionEditor
                question={selected}
                questions={form.questions}
                onChange={updateQuestion}
                onMove={(direction) => reorder(form.questions.findIndex((item) => item.id === selected.id), form.questions.findIndex((item) => item.id === selected.id) + direction)}
                onDelete={() => removeQuestion(selected.id)}
              />
            ) : (
              <p className="text-sm text-muted">No question selected.</p>
            )}
          </section>
          <aside className="hidden min-h-0 flex-col border-l border-line bg-[#ebe4d8] p-4 lg:flex">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold">Preview</p>
              <button type="button" className="text-sm font-semibold text-moss" onClick={() => setPreviewKey((value) => value + 1)}>
                Restart
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden rounded-[28px] border border-line bg-white shadow-sm">
              <Runner key={previewKey} form={toPublicForm(form)} mode="preview" embedded />
            </div>
          </aside>
        </div>
      ) : (
        <div className="mx-auto grid max-w-3xl gap-8 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="card p-5">
            {tab === "appearance" ? <AppearancePanel form={form} onChange={commit} /> : null}
            {tab === "ending" ? <EndingPanel form={form} onChange={commit} /> : null}
            {tab === "settings" ? <SettingsPanel form={form} onChange={commit} /> : null}
          </div>
          <div className="hidden overflow-hidden rounded-[28px] border border-line lg:block" style={{ height: 640 }}>
            <Runner key={`${previewKey}-${tab}`} form={toPublicForm(form)} mode="preview" embedded />
          </div>
        </div>
      )}

      <dialog ref={dialogRef} className="picker" onClose={() => setPickerOpen(false)}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-serif text-2xl">Add a question</h2>
          <button type="button" className="btn btn-secondary" onClick={() => setPickerOpen(false)}>
            Close
          </button>
        </div>
        <div className="grid gap-5 p-5">
          {TYPE_GROUPS.map((group) => (
            <section key={group}>
              <h3 className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">{group}</h3>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {(Object.entries(TYPE_META) as [QuestionType, (typeof TYPE_META)[QuestionType]][])
                  .filter(([, meta]) => meta.group === group)
                  .map(([type, meta]) => (
                    <button
                      key={type}
                      type="button"
                      className="rounded-2xl border border-line bg-white px-3 py-3 text-left hover:border-moss"
                      onClick={() => addQuestion(type)}
                    >
                      <span className="block font-semibold">{meta.label}</span>
                      <span className="mt-1 block text-sm text-muted">{meta.blurb}</span>
                    </button>
                  ))}
              </div>
            </section>
          ))}
        </div>
      </dialog>

      {mobilePreview ? (
        <div className="fixed inset-0 z-30 bg-sand lg:hidden">
          <div className="flex items-center justify-between border-b border-line bg-paper px-4 py-3">
            <p className="font-semibold">Preview</p>
            <button type="button" className="btn btn-secondary" onClick={() => setMobilePreview(false)}>
              Close
            </button>
          </div>
          <div className="h-[calc(100dvh-4.2rem)]">
            <Runner form={toPublicForm(form)} mode="preview" embedded />
          </div>
        </div>
      ) : null}
    </div>
  );
}
