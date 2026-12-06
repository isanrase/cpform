"use client";

import { useState } from "react";
import { newId } from "@/lib/id";
import { TYPE_META, logicChoices, questionLabel, withQuestionType } from "@/lib/questions";
import { END, type Question, type QuestionType } from "@/lib/types";
import { discreteQuestion } from "@/lib/types";

export function QuestionEditor({
  question,
  questions,
  onChange,
  onMove,
  onDelete,
}: {
  question: Question;
  questions: Question[];
  onChange: (question: Question) => void;
  onMove: (direction: -1 | 1) => void;
  onDelete: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const index = questions.findIndex((item) => item.id === question.id);
  const targets = questions.filter((item) => item.id !== question.id);
  const rulesNeedChoices = discreteQuestion(question.type);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="grid gap-1 text-sm font-medium">
          Type
          <select
            className="field"
            value={question.type}
            onChange={(event) => onChange(withQuestionType(question, event.target.value as QuestionType))}
          >
            {(Object.keys(TYPE_META) as QuestionType[]).map((type) => (
              <option key={type} value={type}>
                {TYPE_META[type].label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex gap-2">
          <button type="button" className="btn btn-secondary" disabled={index <= 0} onClick={() => onMove(-1)}>
            Move up
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={index === questions.length - 1}
            onClick={() => onMove(1)}
          >
            Move down
          </button>
        </div>
      </div>

      <label className="grid gap-1 text-sm font-medium">
        {question.type === "statement" ? "Screen title" : "Question"}
        <textarea
          className="area"
          style={{ minHeight: "5.5rem" }}
          value={question.title}
          placeholder="What do you want to ask?"
          onChange={(event) => onChange({ ...question, title: event.target.value })}
        />
      </label>

      <label className="grid gap-1 text-sm font-medium">
        Description
        <textarea
          className="area"
          value={question.description}
          placeholder="Optional. Shown under the question."
          onChange={(event) => onChange({ ...question, description: event.target.value })}
        />
      </label>

      {question.type !== "statement" ? (
        <label className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-white px-4 py-3 text-sm font-medium">
          Required
          <button
            type="button"
            className="switch"
            role="switch"
            aria-checked={question.required}
            onClick={() => onChange({ ...question, required: !question.required })}
          >
            <span />
          </button>
        </label>
      ) : (
        <p className="text-sm text-muted">Statements do not collect an answer. Use one as a welcome screen.</p>
      )}

      {(question.type === "multiple_choice" || question.type === "checkboxes" || question.type === "dropdown") && (
        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium">Choices</legend>
          {question.options.map((option, optionIndex) => (
            <div key={option.id} className="flex gap-2">
              <input
                className="field"
                value={option.label}
                aria-label={`Choice ${optionIndex + 1}`}
                onChange={(event) =>
                  onChange({
                    ...question,
                    options: question.options.map((item) =>
                      item.id === option.id ? { ...item, label: event.target.value } : item,
                    ),
                  })
                }
              />
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  onChange({
                    ...question,
                    options: question.options.filter((item) => item.id !== option.id),
                    logic: question.logic.filter((rule) => rule.equals !== option.id),
                  })
                }
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            className="btn btn-secondary justify-self-start"
            onClick={() =>
              onChange({
                ...question,
                options: [...question.options, { id: newId(), label: `Option ${question.options.length + 1}` }],
              })
            }
          >
            Add choice
          </button>
        </fieldset>
      )}

      {rulesNeedChoices ? (
        <fieldset className="grid gap-3">
          <legend className="text-sm font-medium">Logic</legend>
          <p className="text-sm text-muted">
            {question.type === "checkboxes" ? "If the answer includes a choice, jump ahead." : "If the answer is a specific value, jump ahead."}{" "}
            The first matching rule wins. A jump back to a question already shown ends the form.
          </p>
          {question.logic.map((rule) => (
            <div key={rule.id} className="grid gap-2 rounded-2xl border border-line bg-white p-3 sm:grid-cols-[1fr_1fr_auto]">
              <label className="grid gap-1 text-xs font-medium text-muted">
                If the answer is
                <select
                  className="field"
                  value={rule.equals}
                  onChange={(event) =>
                    onChange({
                      ...question,
                      logic: question.logic.map((item) =>
                        item.id === rule.id ? { ...item, equals: event.target.value } : item,
                      ),
                    })
                  }
                >
                  {logicChoices(question).map((choice) => (
                    <option key={choice.value} value={choice.value}>
                      {choice.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-xs font-medium text-muted">
                Go to
                <select
                  className="field"
                  value={rule.targetId}
                  onChange={(event) =>
                    onChange({
                      ...question,
                      logic: question.logic.map((item) =>
                        item.id === rule.id ? { ...item, targetId: event.target.value } : item,
                      ),
                    })
                  }
                >
                  <option value={END}>End of form</option>
                  {targets.map((target) => (
                    <option key={target.id} value={target.id}>
                      {questionLabel(target)}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="btn btn-secondary self-end"
                onClick={() => onChange({ ...question, logic: question.logic.filter((item) => item.id !== rule.id) })}
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            className="btn btn-secondary justify-self-start"
            onClick={() => {
              const first = logicChoices(question)[0];
              onChange({
                ...question,
                logic: [
                  ...question.logic,
                  { id: newId(), equals: first?.value ?? "", targetId: END },
                ],
              });
            }}
          >
            Add rule
          </button>
        </fieldset>
      ) : null}

      {confirming ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm">Delete this question?</span>
          <button type="button" className="btn btn-danger" onClick={onDelete}>
            Delete
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setConfirming(false)}>
            Cancel
          </button>
        </div>
      ) : (
        <button type="button" className="btn btn-danger justify-self-start" onClick={() => setConfirming(true)}>
          Delete question
        </button>
      )}
    </div>
  );
}
