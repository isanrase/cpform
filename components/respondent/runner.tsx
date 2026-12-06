"use client";

import { useEffect, useRef, useState } from "react";
import { REPO_URL } from "@/components/brand";
import { QuestionFields } from "@/components/respondent/fields";
import { submitPublicResponse } from "@/app/actions/submit";
import { END, type AnswerMap, type AnswerValue, type PublicForm } from "@/lib/types";
import { historyUntil, nextStep, orderedQuestions } from "@/lib/flow";
import { translate, type MessageKey } from "@/lib/i18n";
import { choiceFromKey } from "@/lib/keys";
import { fontStack, readableOn } from "@/lib/theme";
import { isEmptyAnswer, validateAnswer } from "@/lib/validation";

function hintKey(type: PublicForm["questions"][number]["type"]): MessageKey {
  switch (type) {
    case "long_text":
      return "hintLong";
    case "multiple_choice":
      return "hintChoice";
    case "checkboxes":
      return "hintMulti";
    case "yes_no":
      return "hintYesNo";
    case "rating":
      return "hintRating";
    case "opinion_scale":
      return "hintScale";
    case "date":
      return "hintDate";
    case "dropdown":
      return "hintDropdown";
    case "statement":
      return "hintStatement";
    default:
      return "hintText";
  }
}

function typingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

export function Runner({
  form,
  mode = "live",
  embedded = false,
}: {
  form: PublicForm;
  mode?: "live" | "preview";
  embedded?: boolean;
}) {
  const questions = orderedQuestions(form.questions);
  const [history, setHistory] = useState<number[]>([0]);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<"question" | "thanks">(questions.length === 0 ? "thanks" : "question");
  const [pending, setPending] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [hiddenLogo, setHiddenLogo] = useState<string | null>(null);
  const logoOk = hiddenLogo !== form.theme.logoUrl;
  const rootRef = useRef<HTMLDivElement>(null);
  const moving = useRef(false);
  const timer = useRef<number | null>(null);
  const index = history[history.length - 1] ?? 0;
  const question = questions[index];
  const questionId = question?.id ?? "";

  const onKeyRef = useRef<(event: KeyboardEvent) => void>(() => {});
  const goForwardRef = useRef<(explicit?: AnswerValue) => void>(() => {});
  const questionIdRef = useRef(questionId);

  useEffect(() => {
    moving.current = false;
    const node = rootRef.current?.querySelector<HTMLElement>("[data-autofocus]");
    node?.focus();
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [questionId]);

  useEffect(() => {
    if (embedded) return;
    function onKey(event: KeyboardEvent) {
      onKeyRef.current(event);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [embedded]);

  function currentValue(explicit?: AnswerValue): AnswerValue | undefined {
    if (explicit !== undefined) return explicit;
    const field = rootRef.current?.querySelector("[data-autofocus]");
    if (
      field instanceof HTMLInputElement ||
      field instanceof HTMLTextAreaElement ||
      field instanceof HTMLSelectElement
    ) {
      return field.value;
    }
    return question ? answers[question.id] : undefined;
  }

  async function finish(nextAnswers: AnswerMap) {
    if (mode === "preview") {
      setPhase("thanks");
      return;
    }
    setPending(true);
    const result = await submitPublicResponse(form.slug, nextAnswers, honeypot);
    setPending(false);
    moving.current = false;
    if (result.ok) {
      setPhase("thanks");
      return;
    }
    if (result.questionId && result.issue) {
      setAnswers(nextAnswers);
      setHistory(historyUntil(questions, nextAnswers, result.questionId));
      setError(translate(form.locale, result.issue));
      return;
    }
    setError(translate(form.locale, result.error === "unavailable" ? "unavailable" : "saveFailed"));
  }

  function goForward(explicit?: AnswerValue) {
    if (!question || pending) return;
    const value = currentValue(explicit);
    const issue = validateAnswer(question, value);
    if (issue) {
      moving.current = false;
      setError(translate(form.locale, issue));
      return;
    }
    const nextAnswers: AnswerMap = { ...answers };
    if (question.type === "statement" || isEmptyAnswer(value)) delete nextAnswers[question.id];
    else if (value != null) nextAnswers[question.id] = value;
    setAnswers(nextAnswers);
    setError(null);
    const next = nextStep(questions, index, value);
    if (next === END || (typeof next === "number" && history.includes(next))) {
      void finish(nextAnswers);
      return;
    }
    moving.current = false;
    setHistory([...history, next]);
  }

  function choose(value: string) {
    if (!question || moving.current || pending) return;
    moving.current = true;
    setAnswers((current) => ({ ...current, [question.id]: value }));
    setError(null);
    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 170;
    if (timer.current) window.clearTimeout(timer.current);
    const id = question.id;
    timer.current = window.setTimeout(() => {
      if (questionIdRef.current !== id) return;
      goForwardRef.current(value);
    }, delay);
  }

  function onKey(event: KeyboardEvent) {
    if (phase !== "question" || !question || pending) return;
    if (event.key === "Enter" && !event.shiftKey) {
      const target = event.target;
      if (target instanceof HTMLTextAreaElement) return;
      if (target instanceof HTMLButtonElement) return;
      event.preventDefault();
      if (!moving.current) goForward();
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    if (typingTarget(event.target)) return;
    const action = choiceFromKey(question, form.locale, event.key);
    if (!action) return;
    event.preventDefault();
    if (action.action === "toggle") {
      const current = answers[question.id];
      const list = Array.isArray(current) ? current : [];
      const next = list.includes(action.value) ? list.filter((item) => item !== action.value) : [...list, action.value];
      setAnswers({ ...answers, [question.id]: next });
      return;
    }
    choose(action.value);
  }

  useEffect(() => {
    questionIdRef.current = questionId;
    goForwardRef.current = goForward;
    onKeyRef.current = onKey;
  });

  const pct = phase === "thanks" || questions.length === 0 ? 100 : Math.round(((index + 1) / (questions.length + 1)) * 100);
  const thanksTitle = form.thankYou.title.trim() || translate(form.locale, "thanksFallbackTitle");
  const thanksMessage = form.thankYou.message.trim() || translate(form.locale, "thanksFallbackMessage");
  const redirect = form.thankYou.redirectUrl.trim();
  const buttonLabel = form.thankYou.buttonLabel.trim() || translate(form.locale, "continue");
  const describedBy = [question?.description ? `d-${question.id}` : "", error ? `e-${question?.id}` : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={rootRef}
      className={embedded ? "runner runner-embedded" : "runner"}
      data-testid="runner"
      style={{
        ["--form-primary" as string]: form.theme.primaryColor,
        ["--form-on-primary" as string]: readableOn(form.theme.primaryColor),
        ["--form-text" as string]: form.theme.textColor,
        ["--form-bg" as string]: form.theme.backgroundColor,
        ["--form-font" as string]: fontStack(form.theme.font),
      }}
      onKeyDown={embedded ? (event) => onKey(event.nativeEvent) : undefined}
    >
      <div
        className="progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-valuetext={
          phase === "thanks"
            ? thanksTitle
            : translate(form.locale, "questionOf", { current: Math.min(index + 1, questions.length), total: questions.length })
        }
      >
        <span style={{ width: `${pct}%` }} />
      </div>

      <div className="screen">
        <div className="flex items-center gap-3">
          {form.theme.logoUrl && logoOk ? (
            // Logos are arbitrary URLs supplied per form, so they are not passed through the image optimizer.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={form.theme.logoUrl}
              alt=""
              className="h-11 w-11 rounded-xl object-cover"
              referrerPolicy="no-referrer"
              onError={() => setHiddenLogo(form.theme.logoUrl)}
            />
          ) : null}
          <p className="muted text-sm font-medium">{form.title.trim() || translate(form.locale, "untitled")}</p>
        </div>

        {phase === "thanks" || !question ? (
          <div className="rise" data-testid="thanks">
            <h1 className="q-title mt-10">{thanksTitle}</h1>
            <p className="q-help muted">{thanksMessage}</p>
            {redirect ? (
              <div className="mt-8">
                <a className="primary-btn" href={redirect}>
                  {buttonLabel}
                </a>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="rise" key={question.id}>
            <p className="mt-10 text-sm font-semibold tracking-[0.16em]" style={{ color: "var(--form-primary)" }}>
              {String(index + 1).padStart(2, "0")}
              <span className="sr-only">
                {" "}
                {translate(form.locale, "questionOf", { current: index + 1, total: questions.length })}
              </span>
            </p>
            <h1 id={`q-${question.id}`} className="q-title" data-testid="question-title" tabIndex={-1}>
              {question.title.trim() || translate(form.locale, "untitledQuestion")}
            </h1>
            {question.description ? (
              <p id={`d-${question.id}`} className="q-help muted">
                {question.description}
              </p>
            ) : null}
            <QuestionFields
              question={question}
              locale={form.locale}
              value={answers[question.id]}
              labelledBy={`q-${question.id}`}
              describedBy={describedBy || undefined}
              onChange={(value) => {
                setAnswers((current) => ({ ...current, [question.id]: value }));
                setError(null);
              }}
              onPick={choose}
              onAdvance={() => {
                if (!moving.current) goForward();
              }}
            />
            {error ? (
              <p id={`e-${question.id}`} className="error" role="alert">
                {error}
              </p>
            ) : null}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              {history.length > 1 ? (
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => {
                    moving.current = false;
                    setError(null);
                    setHistory((current) => current.slice(0, -1));
                  }}
                >
                  {translate(form.locale, "back")}
                </button>
              ) : null}
              <button
                className="primary-btn"
                type="button"
                disabled={pending}
                onClick={() => {
                  if (!moving.current) goForward();
                }}
              >
                {pending
                  ? translate(form.locale, "sending")
                  : question.type === "statement"
                    ? translate(form.locale, "continue")
                    : translate(form.locale, "ok")}
                <kbd aria-hidden="true">↵</kbd>
              </button>
            </div>
            <p className="muted mt-4 text-sm">{translate(form.locale, hintKey(question.type))}</p>
            <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
              <label>
                Company site
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(event) => setHoneypot(event.target.value)}
                />
              </label>
            </div>
          </div>
        )}
      </div>

      <div className="mt-auto flex justify-center px-4 pb-6">
        <a className="footer-link muted" href={REPO_URL}>
          {translate(form.locale, "madeWith")}
        </a>
      </div>
    </div>
  );
}
