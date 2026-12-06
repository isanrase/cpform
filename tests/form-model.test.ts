import { describe, expect, it } from "vitest";
import { parseGeneratedForm } from "@/lib/ai-parse";
import { choiceFromKey } from "@/lib/keys";
import { parseEditorForm } from "@/lib/parse-form";
import { publishBlockers } from "@/lib/publish";
import { toPublicForm } from "@/lib/public-form";
import { safeEqual, sessionToken } from "@/lib/session";
import { normalizeSlug } from "@/lib/slug";
import { DEFAULT_THEME } from "@/lib/theme";
import { readableOn } from "@/lib/theme";
import type { EditorSnapshot, Question } from "@/lib/types";

function snapshot(patch: Partial<EditorSnapshot> = {}): EditorSnapshot {
  const question: Question = {
    id: "q_name",
    position: 0,
    type: "short_text",
    title: "Name",
    description: "",
    required: true,
    options: [],
    logic: [],
  };
  return {
    id: "form_demo_1",
    slug: "demo",
    title: "Demo",
    description: "",
    published: true,
    locale: "en",
    theme: DEFAULT_THEME,
    thankYou: { title: "Thanks", message: "Saved.", buttonLabel: "", redirectUrl: "" },
    webhookUrl: "",
    questions: [question],
    ...patch,
  };
}

describe("form model", () => {
  it("normalizes slugs", () => {
    expect(normalizeSlug("Certificación 2026!")).toBe("certificacion-2026");
    expect(normalizeSlug("   ")).toBe("");
  });

  it("hides the webhook URL on the public form", () => {
    const form = snapshot({ webhookUrl: "https://crm.example/hook" });
    const pub = toPublicForm(form);
    expect("webhookUrl" in pub).toBe(false);
    expect(JSON.stringify(pub)).not.toContain("crm.example");
  });

  it("blocks publishing a choice question with one option", () => {
    const form = snapshot({
      questions: [
        {
          id: "q_area",
          position: 0,
          type: "multiple_choice",
          title: "Area",
          description: "",
          required: true,
          options: [{ id: "onlyone", label: "Cloud" }],
          logic: [],
        },
      ],
    });
    expect(publishBlockers(form)[0]).toContain("Area");
    expect(parseEditorForm({ ...form, thankYou: { ...form.thankYou, redirectUrl: "javascript:alert(1)" } }).ok).toBe(false);
  });

  it("parses a generated form and drops invalid choice questions", () => {
    const draft = parseGeneratedForm({
      title: "Event",
      locale: "es",
      questions: [
        { type: "statement", title: "Hola", required: false },
        { type: "multiple_choice", title: "Broken", options: ["Only one"] },
        { type: "rating", title: "¿Cómo estuvo?", required: true },
      ],
    });
    expect(draft?.locale).toBe("es");
    expect(draft?.questions.map((question) => question.type)).toEqual(["statement", "rating"]);
  });

  it("maps letter keys and localized yes or no keys", () => {
    const choice: Question = {
      id: "q_area",
      position: 0,
      type: "multiple_choice",
      title: "Area",
      description: "",
      required: true,
      options: [
        { id: "a", label: "Cloud" },
        { id: "b", label: "Data" },
      ],
      logic: [],
    };
    expect(choiceFromKey(choice, "en", "b")).toEqual({ action: "set", value: "b" });
    const yesNo: Question = { ...choice, type: "yes_no", options: [] };
    expect(choiceFromKey(yesNo, "es", "s")).toEqual({ action: "set", value: "yes" });
    expect(choiceFromKey(yesNo, "pt", "n")).toEqual({ action: "set", value: "no" });
    expect(choiceFromKey({ ...choice, type: "opinion_scale" }, "en", "0")).toEqual({ action: "set", value: "0" });
  });

  it("picks readable button text and compares session tokens", async () => {
    expect(readableOn("#146c43")).toBe("#ffffff");
    expect(readableOn("#f4efe6")).toBe("#1b2430");
    const token = await sessionToken("secret");
    expect(token).toHaveLength(64);
    expect(await sessionToken("secret")).toBe(token);
    expect(safeEqual(token, token)).toBe(true);
    expect(safeEqual(token, "nope")).toBe(false);
  });
});
