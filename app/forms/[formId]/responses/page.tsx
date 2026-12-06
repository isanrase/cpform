import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ResponsesBoard } from "@/components/responses/board";
import { aiEnabled } from "@/lib/ai";
import { assertEditor } from "@/lib/auth";
import { getDashboard } from "@/lib/forms";

export const metadata = { title: "Responses" };

export default function Page({ params }: { params: Promise<{ formId: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-sand" />}>
      <ResponsesLoader params={params} />
    </Suspense>
  );
}

async function ResponsesLoader({ params }: { params: Promise<{ formId: string }> }) {
  await assertEditor();
  const { formId } = await params;
  const dashboard = await getDashboard(formId);
  if (!dashboard) notFound();
  return (
    <ResponsesBoard
      form={dashboard.form}
      responses={dashboard.responses}
      total={dashboard.total}
      truncated={dashboard.truncated}
      aiEnabled={aiEnabled()}
    />
  );
}
