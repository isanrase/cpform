import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Builder } from "@/components/editor/builder";
import { assertEditor } from "@/lib/auth";
import { getEditorForm } from "@/lib/forms";

export const metadata = { title: "Edit form" };

export default function Page({ params }: { params: Promise<{ formId: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-sand" />}>
      <EditorLoader params={params} />
    </Suspense>
  );
}

async function EditorLoader({ params }: { params: Promise<{ formId: string }> }) {
  await assertEditor();
  const { formId } = await params;
  const loaded = await getEditorForm(formId);
  if (!loaded) notFound();
  return <Builder initial={loaded.form} responseCount={loaded.responseCount} />;
}
