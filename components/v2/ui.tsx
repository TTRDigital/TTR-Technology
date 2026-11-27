import type { ReactNode } from "react";

/* Small shared pieces of the redesign. */

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`v2-arrow h-4 w-4 ${className}`}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 10h11m0 0-4.5-4.5M15 10l-4.5 4.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Chevron({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`v2-chev h-3.5 w-3.5 transition-transform duration-200 ${className}`}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="m5 7.5 5 5 5-5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Btn({
  href,
  children,
  variant = "primary",
  arrow = true,
  className = "",
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "ghost";
  arrow?: boolean;
  className?: string;
}) {
  const external =
    /^https?:\/\//.test(href) && !/ttrtechnology\.com/.test(href);
  return (
    <a
      href={href}
      className={`v2-btn v2-btn-${variant} ${className}`}
      {...(external ? { target: "_blank", rel: "noopener" } : {})}
    >
      {children}
      {arrow ? <Arrow /> : null}
    </a>
  );
}

export function Phone({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`h-4 w-4 ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** "(866)-217-7225" (CMS) -> "(866) 217-7225" and its tel: link. */
export function phoneParts(raw: string) {
  const digits = raw.replace(/\D/g, "");
  return {
    label: raw.replace(/\)\s*-\s*/, ") "),
    href: `tel:+1${digits.slice(-10)}`,
  };
}
