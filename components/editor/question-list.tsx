"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { TYPE_META, questionLabel } from "@/lib/questions";
import type { Question } from "@/lib/types";

function Row({
  question,
  selected,
  onSelect,
}: {
  question: Question;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: question.id,
  });
  return (
    <div
      ref={setNodeRef}
      id={`q-row-${question.id}`}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.65 : 1 }}
      className={`flex items-stretch gap-1 rounded-xl border ${selected ? "border-moss bg-white" : "border-transparent bg-white/60"}`}
    >
      <button
        type="button"
        className="cursor-grab px-2 text-muted"
        aria-label={`Reorder ${questionLabel(question)}`}
        {...attributes}
        {...listeners}
      >
        <span aria-hidden="true">↕</span>
      </button>
      <button
        type="button"
        className="min-w-0 flex-1 py-2.5 pr-3 text-left"
        onClick={() => onSelect(question.id)}
        aria-current={selected ? "true" : undefined}
      >
        <span className="block truncate text-sm font-semibold text-ink">{questionLabel(question)}</span>
        <span className="mt-0.5 block text-xs text-muted">
          {TYPE_META[question.type].label}
          {question.required ? " · Required" : ""}
        </span>
      </button>
    </div>
  );
}

function StaticList({
  questions,
  selectedId,
  onSelect,
}: {
  questions: Question[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="grid gap-1">
      {questions.map((question) => (
        <div
          key={question.id}
          id={`q-row-${question.id}`}
          className={`flex items-stretch gap-1 rounded-xl border ${question.id === selectedId ? "border-moss bg-white" : "border-transparent bg-white/60"}`}
        >
          <span className="px-2 py-2.5 text-muted" aria-hidden="true">
            ↕
          </span>
          <button type="button" className="min-w-0 flex-1 py-2.5 pr-3 text-left" onClick={() => onSelect(question.id)} aria-current={question.id === selectedId ? "true" : undefined}>
            <span className="block truncate text-sm font-semibold text-ink">{questionLabel(question)}</span>
            <span className="mt-0.5 block text-xs text-muted">
              {TYPE_META[question.type].label}
              {question.required ? " · Required" : ""}
            </span>
          </button>
        </div>
      ))}
    </div>
  );
}

function SortableList({
  questions,
  selectedId,
  onSelect,
  onReorder,
}: {
  questions: Question[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onReorder: (from: number, to: number) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = questions.findIndex((question) => question.id === active.id);
    const to = questions.findIndex((question) => question.id === over.id);
    if (from >= 0 && to >= 0) onReorder(from, to);
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={questions.map((question) => question.id)} strategy={verticalListSortingStrategy}>
        <div className="grid gap-1">
          {questions.map((question) => (
            <Row key={question.id} question={question} selected={question.id === selectedId} onSelect={onSelect} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

export function QuestionList({
  sortable = true,
  ...props
}: {
  questions: Question[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onReorder: (from: number, to: number) => void;
  sortable?: boolean;
}) {
  if (!sortable) return <StaticList questions={props.questions} selectedId={props.selectedId} onSelect={props.onSelect} />;
  return <SortableList {...props} />;
}
