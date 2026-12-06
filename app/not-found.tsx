import Link from "next/link";
import { Wordmark } from "@/components/brand";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="max-w-md text-center">
        <Wordmark />
        <h1 className="mt-8 font-serif text-4xl">That page is not here</h1>
        <p className="mt-3 text-muted">The link may be mistyped, or the form may have been removed.</p>
        <Link className="btn btn-primary mt-6" href="/">
          Back to CPForm
        </Link>
        <p className="mt-8 text-sm text-muted">CPForm by IRS</p>
      </div>
    </main>
  );
}
