import { describe, expect, it } from "vitest";
import { normalizeAnswer, validateAnswer } from "@/lib/validation";
import type { Question } from "@/lib/types";

function question(partial: Partial<Question> & Pick<Question, "id" | "type">): Question {
  return {
    position: 0,
    title: partial.id,
    description: "",
    required: true,
    options: [],
    logic: [],
    ...partial,
  };
}

describe("validateAnswer", () => {
  it("accepts a real email and lowercases it", () => {
    const email = question({ id: "email", type: "email" });
    expect(validateAnswer(email, "Ada@Example.com")).toBeNull();
    expect(normalizeAnswer(email, "Ada@Example.com")).toBe("ada@example.com");
    expect(validateAnswer(email, "not-an-email")).toBe("invalidEmail");
  });

  it("checks phone, number, and date shapes", () => {
    expect(validateAnswer(question({ id: "phone", type: "phone" }), "+1 (415) 555-0134")).toBeNull();
    expect(validateAnswer(question({ id: "phone", type: "phone" }), "123")).toBe("invalidPhone");
    expect(validateAnswer(question({ id: "number", type: "number" }), "12.5")).toBeNull();
    expect(validateAnswer(question({ id: "number", type: "number" }), "twelve")).toBe("invalidNumber");
    expect(validateAnswer(question({ id: "date", type: "date" }), "2026-04-02")).toBeNull();
    expect(validateAnswer(question({ id: "date", type: "date" }), "02-04-2026")).toBe("invalidDate");
  });

  it("requires at least one checkbox and keeps option order", () => {
    const boxes = question({
      id: "topics",
      type: "checkboxes",
      options: [
        { id: "a", label: "Labs" },
        { id: "b", label: "Exams" },
      ],
    });
    expect(validateAnswer(boxes, [])).toBe("chooseAtLeastOne");
    expect(validateAnswer(boxes, ["missing"])).toBe("chooseOne");
    expect(normalizeAnswer(boxes, ["b", "a", "nope"])).toEqual(["a", "b"]);
  });

  it("lets an optional question stay blank", () => {
    const notes = question({ id: "notes", type: "long_text", required: false });
    expect(validateAnswer(notes, "   ")).toBeNull();
  });
});
