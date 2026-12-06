import { createForm } from "@/app/actions/editor";
import { Wordmark, REPO_URL } from "@/components/brand";
import { GenerateDialog } from "@/components/editor/generate-dialog";
import { assertEditor } from "@/lib/auth";
import { aiEnabled } from "@/lib/ai";
import { listForms } from "@/lib/forms";
import type { Locale } from "@/lib/types";

function formatUpdated(iso: string): string {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(iso));
}

const localeLabel: Record<Locale, string> = {
  en: "English",
  es: "Spanish",
  pt: "Portuguese",
};

export async function HomeDashboard() {
  await assertEditor();
  const forms = await listForms();
  const showAi = aiEnabled();

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-5">
        <Wordmark />
        <a className="text-sm font-semibold text-muted" href={REPO_URL}>
          GitHub
        </a>
      </header>
      <main className="mx-auto max-w-5xl px-5 pb-16">
        <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-xl">
            <p className="text-sm font-semibold tracking-[0.16em] text-moss uppercase">CPForm by IRS</p>
            <h1 className="mt-2 font-serif text-4xl tracking-tight sm:text-5xl">One question at a time.</h1>
            <p className="mt-3 text-base leading-7 text-muted">
              CPForm is an open-source conversational form builder. Design the flow, share a link, and read every response.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <form action={createForm}>
              <button className="btn btn-primary" type="submit">
                New form
              </button>
            </form>
            {showAi ? <GenerateDialog /> : null}
          </div>
        </div>

        {forms.length === 0 ? (
          <section className="card mt-12 p-8">
            <h2 className="font-serif text-3xl">No forms yet</h2>
            <p className="mt-2 max-w-md text-sm text-muted">Create a form and it will show up here. A demo form is included when you run the setup command.</p>
          </section>
        ) : (
          <ul className="mt-12 grid gap-4 sm:grid-cols-2">
            {forms.map((form) => (
              <li key={form.id} className="card flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-semibold tracking-tight">{form.title.trim() || "Untitled form"}</h2>
                  <span className={form.published ? "pill pill-live" : "pill pill-draft"}>
                    {form.published ? "Published" : "Draft"}
                  </span>
                </div>
                {form.description ? <p className="mt-2 line-clamp-2 text-sm text-muted">{form.description}</p> : null}
                <p className="mt-4 text-sm text-muted">
                  {form.questionCount} questions · {form.responseCount} responses · {localeLabel[form.locale]}
                </p>
                <p className="text-sm text-muted">Updated {formatUpdated(form.updatedAt)}</p>
                <div className="mt-4 flex gap-4 text-sm font-semibold">
                  <a href={`/forms/${form.id}`}>Edit</a>
                  <a href={`/forms/${form.id}/responses`}>Responses</a>
                  {form.published ? (
                    <a href={`/f/${form.slug}`}>Open</a>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-16 text-sm text-muted">CPForm by IRS</p>
      </main>
    </div>
  );
}
