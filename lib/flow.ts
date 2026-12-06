import type { AnswerMap, AnswerValue, Question } from "@/lib/types";
import { END } from "@/lib/types";
import { isEmptyAnswer, normalizeAnswer, validateAnswer, type Issue } from "@/lib/validation";

export type PathSuccess = {
  ok: true;
  visited: Question[];
  answers: AnswerMap;
};

export type PathFailure = {
  ok: false;
  questionId: string;
  issue: Issue;
};

export type PathResult = PathSuccess | PathFailure;

export function orderedQuestions(questions: Question[]): Question[] {
  return questions.slice().sort((a, b) => a.position - b.position);
}

function matches(answer: AnswerValue | undefined, equals: string): boolean {
  if (isEmptyAnswer(answer)) return false;
  if (Array.isArray(answer)) return answer.includes(equals);
  return answer === equals;
}

export function nextStep(
  questions: Question[],
  index: number,
  answer: AnswerValue | undefined,
): number | typeof END {
  const question = questions[index];
  if (!question) return END;
  const rule = question.logic.find((item) => matches(answer, item.equals));
  if (rule) {
    if (rule.targetId === END) return END;
    const target = questions.findIndex((item) => item.id === rule.targetId);
    if (target >= 0 && target !== index) return target;
  }
  return index + 1 >= questions.length ? END : index + 1;
}

export function evaluatePath(questions: Question[], raw: AnswerMap): PathResult {
  const ordered = orderedQuestions(questions);
  const seen = new Set<number>();
  const visited: Question[] = [];
  const answers: AnswerMap = {};
  let index = 0;

  while (index >= 0 && index < ordered.length) {
    if (seen.has(index)) break;
    seen.add(index);
    const question = ordered[index];
    visited.push(question);

    if (question.type !== "statement") {
      const value = raw[question.id];
      const issue = validateAnswer(question, value);
      if (issue) return { ok: false, questionId: question.id, issue };
      if (!isEmptyAnswer(value) && value != null) {
        const normalized = normalizeAnswer(question, value);
        if (!isEmptyAnswer(normalized)) answers[question.id] = normalized;
      }
    }

    const next = nextStep(ordered, index, raw[question.id]);
    if (next === END) break;
    index = next;
  }

  return { ok: true, visited, answers };
}

export function historyUntil(questions: Question[], answers: AnswerMap, questionId: string): number[] {
  const ordered = orderedQuestions(questions);
  const history: number[] = [];
  const seen = new Set<number>();
  let index = 0;
  while (index >= 0 && index < ordered.length && !seen.has(index)) {
    history.push(index);
    if (ordered[index]?.id === questionId) return history;
    seen.add(index);
    const next = nextStep(ordered, index, answers[ordered[index].id]);
    if (next === END) return history;
    index = next;
  }
  return history.length > 0 ? history : [0];
}
