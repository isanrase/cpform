"use client";

import { translate, yesNoKeys } from "@/lib/i18n";
import type { AnswerValue, Locale, Question } from "@/lib/types";

function letterFor(index: number): string | null {
  if (index < 0 || index > 25) return null;
  return String.fromCharCode(65 + index);
}

export function QuestionFields({
  question,
  locale,
  value,
  describedBy,
  labelledBy,
  onChange,
  onPick,
  onAdvance,
}: {
  question: Question;
  locale: Locale;
  value: AnswerValue | undefined;
  describedBy?: string;
  labelledBy: string;
  onChange: (value: AnswerValue) => void;
  onPick: (value: string) => void;
  onAdvance: () => void;
}) {
  const text = typeof value === "string" ? value : "";
  const selected = new Set(Array.isArray(value) ? value : value ? [value] : []);

  if (question.type === "statement") return null;

  if (question.type === "short_text" || question.type === "email" || question.type === "phone" || question.type === "number") {
    const inputType = question.type === "email" ? "email" : question.type === "phone" ? "tel" : question.type === "number" ? "text" : "text";
    return (
      <input
        className="line-input"
        data-autofocus
        type={inputType}
        inputMode={question.type === "email" ? "email" : question.type === "phone" ? "tel" : question.type === "number" ? "decimal" : "text"}
        autoComplete={question.type === "email" ? "email" : question.type === "phone" ? "tel" : "off"}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-required={question.required}
        value={text}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  }

  if (question.type === "long_text") {
    return (
      <textarea
        className="line-input"
        data-autofocus
        rows={5}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-required={question.required}
        value={text}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            onAdvance();
          }
        }}
      />
    );
  }

  if (question.type === "date") {
    return (
      <input
        className="line-input"
        data-autofocus
        type="date"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-required={question.required}
        value={text}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  }

  if (question.type === "dropdown") {
    const options = question.options.filter((option) => option.label.trim());
    return (
      <select
        className="select-input"
        data-autofocus
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-required={question.required}
        value={text}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{translate(locale, "selectPlaceholder")}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }

  if (question.type === "yes_no") {
    const keys = yesNoKeys(locale);
    const items = [
      { value: "yes", label: translate(locale, "yes"), letter: keys.yes.toUpperCase() },
      { value: "no", label: translate(locale, "no"), letter: keys.no.toUpperCase() },
    ];
    return (
      <div className="mt-8 grid grid-cols-2 gap-3" role="radiogroup" aria-labelledby={labelledBy}>
        {items.map((item, index) => (
          <button
            key={item.value}
            type="button"
            className="choice"
            data-autofocus={index === 0 ? true : undefined}
            role="radio"
            aria-checked={text === item.value}
            aria-keyshortcuts={item.letter}
            onClick={() => onPick(item.value)}
          >
            <span className="letter">{item.letter}</span>
            <span className="text-lg">{item.label}</span>
          </button>
        ))}
      </div>
    );
  }

  if (question.type === "rating") {
    return (
      <div className="mt-8 flex flex-wrap gap-2" role="radiogroup" aria-labelledby={labelledBy}>
        {[1, 2, 3, 4, 5].map((score, index) => (
          <button
            key={score}
            type="button"
            className="rate-btn"
            data-autofocus={index === 0 ? true : undefined}
            data-filled={text !== "" && Number(text) >= score ? "true" : "false"}
            role="radio"
            aria-checked={text === String(score)}
            aria-label={String(score)}
            onClick={() => onPick(String(score))}
          >
            {score}
          </button>
        ))}
      </div>
    );
  }

  if (question.type === "opinion_scale") {
    return (
      <div className="mt-8 grid grid-cols-6 gap-2 sm:grid-cols-11" role="radiogroup" aria-labelledby={labelledBy}>
        {Array.from({ length: 11 }, (_, score) => (
          <button
            key={score}
            type="button"
            className="scale-btn"
            data-autofocus={score === 0 ? true : undefined}
            role="radio"
            aria-checked={text === String(score)}
            aria-label={String(score)}
            onClick={() => onPick(String(score))}
          >
            {score}
          </button>
        ))}
      </div>
    );
  }

  const multiple = question.type === "checkboxes";
  const options = question.options.filter((option) => option.label.trim());
  if (options.length === 0) return null;

  return (
    <div className="mt-8 grid gap-2.5" role={multiple ? "group" : "radiogroup"} aria-labelledby={labelledBy}>
      {options.map((option, index) => {
        const letter = letterFor(index);
        const checked = selected.has(option.id);
        return (
          <button
            key={option.id}
            type="button"
            className="choice"
            data-autofocus={index === 0 ? true : undefined}
            role={multiple ? "checkbox" : "radio"}
            aria-checked={checked}
            aria-keyshortcuts={letter ?? undefined}
            onClick={() => {
              if (multiple) {
                const current = Array.isArray(value) ? value : [];
                onChange(current.includes(option.id) ? current.filter((id) => id !== option.id) : [...current, option.id]);
              } else {
                onPick(option.id);
              }
            }}
          >
            {letter ? <span className="letter">{letter}</span> : null}
            <span className="text-lg">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
