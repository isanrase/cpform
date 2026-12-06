"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="max-w-md text-center">
        <h1 className="font-serif text-4xl">Something went wrong</h1>
        <p className="mt-3 text-muted">CPForm could not finish loading this page.</p>
        <button type="button" className="btn btn-primary mt-6" onClick={() => reset()}>
          Try again
        </button>
      </div>
    </main>
  );
}
