import type { EditorSnapshot, PublicForm } from "@/lib/types";

export function toPublicForm(form: EditorSnapshot): PublicForm {
  return {
    id: form.id,
    slug: form.slug,
    title: form.title,
    description: form.description,
    published: form.published,
    locale: form.locale,
    theme: form.theme,
    thankYou: form.thankYou,
    questions: form.questions,
  };
}
