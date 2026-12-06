import { responsesToCsv } from "@/lib/csv";
import { editorAuthorized } from "@/lib/auth";
import { getDashboard } from "@/lib/forms";
import { normalizeSlug } from "@/lib/slug";

export async function GET(_request: Request, context: { params: Promise<{ formId: string }> }) {
  if (!(await editorAuthorized())) {
    return new Response("Sign in required", { status: 401 });
  }
  const { formId } = await context.params;
  const dashboard = await getDashboard(formId);
  if (!dashboard) return new Response("Not found", { status: 404 });
  const body = responsesToCsv(dashboard.form.questions, dashboard.responses, dashboard.form.locale);
  const filename = `${normalizeSlug(dashboard.form.slug) || "responses"}.csv`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
