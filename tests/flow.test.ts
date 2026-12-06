import { describe, expect, it } from "vitest";
import { evaluatePath, nextStep } from "@/lib/flow";
import { END, type Question } from "@/lib/types";

function question(partial: Partial<Question> & Pick<Question, "id" | "type">): Question {
  return {
    position: 0,
    title: partial.id,
    description: "",
    required: false,
    options: [],
    logic: [],
    ...partial,
  };
}

const flow: Question[] = [
  question({ id: "welcome", type: "statement", position: 0 }),
  question({ id: "name", type: "short_text", position: 1, required: true }),
  question({
    id: "contact",
    type: "yes_no",
    position: 2,
    required: true,
    logic: [{ id: "rule_no", equals: "no", targetId: "notes" }],
  }),
  question({ id: "phone", type: "phone", position: 3 }),
  question({ id: "notes", type: "long_text", position: 4 }),
];

describe("evaluatePath", () => {
  it("walks every question when nothing jumps", () => {
    const result = evaluatePath(flow, { name: "Ada", contact: "yes", phone: "+1 415 555 0100" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.visited.map((item) => item.id)).toEqual(["welcome", "name", "contact", "phone", "notes"]);
    expect(result.answers.phone).toBe("+1 415 555 0100");
  });

  it("skips the phone question when the answer is no", () => {
    const result = evaluatePath(flow, { name: "Ada", contact: "no", phone: "should-drop", notes: "Hello" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.visited.map((item) => item.id)).toEqual(["welcome", "name", "contact", "notes"]);
    expect(result.answers.phone).toBeUndefined();
    expect(result.answers.notes).toBe("Hello");
  });

  it("rejects a missing required answer and ignores later questions", () => {
    const result = evaluatePath(flow, { contact: "yes" });
    expect(result).toEqual({ ok: false, questionId: "name", issue: "required" });
  });

  it("ends the form when a rule points at the end", () => {
    const questions = [
      question({
        id: "gate",
        type: "yes_no",
        required: true,
        logic: [{ id: "done", equals: "no", targetId: END }],
      }),
      question({ id: "extra", type: "short_text", required: true }),
    ];
    const result = evaluatePath(questions, { gate: "no" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.visited.map((item) => item.id)).toEqual(["gate"]);
  });

  it("ignores a jump to the current question and stops a loop back", () => {
    const loop: Question[] = [
      question({ id: "a", type: "yes_no", position: 0, required: true }),
      question({
        id: "b",
        type: "yes_no",
        position: 1,
        required: true,
        logic: [{ id: "back", equals: "yes", targetId: "a" }],
      }),
    ];
    expect(nextStep([question({ id: "a", type: "yes_no", logic: [{ id: "self", equals: "yes", targetId: "a" }] })], 0, "yes")).toBe(END);
    const result = evaluatePath(loop, { a: "no", b: "yes" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.visited.map((item) => item.id)).toEqual(["a", "b"]);
  });
});
