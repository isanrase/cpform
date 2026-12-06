import { describe, expect, it } from "vitest";
import { displayAnswer } from "@/lib/answers";
import { csvCell, responsesToCsv } from "@/lib/csv";
import { summarizeQuestion } from "@/lib/summary";
import { webhookPayload } from "@/lib/webhook";
import type { Question, StoredResponse } from "@/lib/types";

const choice: Question = {
  id: "area",
  position: 0,
  type: "multiple_choice",
  title: "Area",
  description: "",
  required: true,
  options: [
    { id: "cloud", label: "Cloud" },
    { id: "data", label: "Data, science" },
  ],
  logic: [],
};

describe("answers and csv", () => {
  it("shows choice labels and translates yes and no", () => {
    expect(displayAnswer(choice, "cloud", "en")).toBe("Cloud");
    const yesNo: Question = { ...choice, id: "contact", type: "yes_no", options: [] };
    expect(displayAnswer(yesNo, "yes", "es")).toBe("Sí");
    expect(displayAnswer(yesNo, "no", "pt")).toBe("Não");
  });

  it("escapes commas, quotes, and spreadsheet formulas", () => {
    expect(csvCell('say "hi", friend')).toBe('"say ""hi"", friend"');
    expect(csvCell("=CMD()")).toBe("'=CMD()");
    const csv = responsesToCsv(
      [choice],
      [
        {
          id: "r1",
          submittedAt: "2026-04-01T12:00:00.000Z",
          webhookStatus: "",
          webhookError: "",
          answers: { area: "data" },
        },
      ],
      "en",
    );
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"Data, science"');
  });

  it("counts choices and averages a scale", () => {
    const responses: StoredResponse[] = [
      { id: "1", submittedAt: "", webhookStatus: "", webhookError: "", answers: { area: "cloud", score: "8" } },
      { id: "2", submittedAt: "", webhookStatus: "", webhookError: "", answers: { area: "cloud", score: "10" } },
      { id: "3", submittedAt: "", webhookStatus: "", webhookError: "", answers: { area: "data", score: "6" } },
    ];
    const areas = summarizeQuestion(choice, responses, "en");
    expect(areas?.buckets).toEqual([
      { label: "Cloud", count: 2 },
      { label: "Data, science", count: 1 },
    ]);
    const scale: Question = { ...choice, id: "score", type: "opinion_scale", title: "Confidence", options: [] };
    expect(summarizeQuestion(scale, responses, "en")?.average).toBe(8);
  });

  it("builds a webhook body without unused questions", () => {
    const payload = webhookPayload({
      formId: "form",
      title: "Certification interest",
      slug: "certification-interest",
      responseId: "resp",
      submittedAt: "2026-04-01T00:00:00.000Z",
      questions: [choice],
      answers: { area: "cloud" },
      locale: "en",
    });
    expect(payload.event).toBe("response.submitted");
    expect(payload.response.answers[0]).toMatchObject({ value: "cloud", display: "Cloud" });
  });
});
