export const REPO_URL = "https://github.com/isanrase/cpform";

export function Mark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#146C43" />
      <rect x="6" y="7" width="13" height="9" rx="2.5" fill="#F4EFE6" />
      <rect x="13" y="16" width="13" height="9" rx="2.5" fill="#F4EFE6" fillOpacity="0.92" />
    </svg>
  );
}

export function Wordmark({ href = "/" }: { href?: string }) {
  return (
    <a href={href} className="flex items-center gap-2.5 rounded-xl">
      <Mark />
      <span className="leading-tight">
        <span className="block text-[15px] font-semibold tracking-tight text-ink">CPForm</span>
        <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">by IRS</span>
      </span>
    </a>
  );
}
