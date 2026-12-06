import type { Metadata } from "next";
import { Suspense } from "react";
import { Runner } from "@/components/respondent/runner";
import { Wordmark } from "@/components/brand";
import { getPublicForm } from "@/lib/forms";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const form = await getPublicForm(slug);
  if (!form) return { title: "Form" };
  return {
    title: form.title.trim() || "Form",
    description: form.description.trim() || "CPForm by IRS: open-source conversational form builder.",
  };
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-dvh" style={{ background: "#f4efe6" }} />}>
      <PublicForm params={params} />
    </Suspense>
  );
}

async function PublicForm({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const form = await getPublicForm(slug);
  if (!form) {
    return (
      <main className="grid min-h-dvh place-items-center px-6">
        <div className="max-w-md text-center">
          <Wordmark />
          <h1 className="mt-8 font-serif text-4xl">This form is not available</h1>
          <p className="mt-3 text-muted">It may be unpublished, or the link may have changed.</p>
        </div>
      </main>
    );
  }
  return <Runner form={form} />;
}
