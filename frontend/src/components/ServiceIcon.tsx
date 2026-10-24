import type { ReactNode } from "react";

const ICONS: Record<string, { tone: string; shape: ReactNode }> = {
  electrician: {
    tone: "bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300",
    shape: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  },
  plumber: {
    tone: "bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300",
    shape: <path d="M12 3s6 6.2 6 10.5A6 6 0 0 1 6 13.5C6 9.2 12 3 12 3z" />,
  },
  carpenter: {
    tone: "bg-orange-100 text-orange-600 dark:bg-orange-500/20 dark:text-orange-300",
    shape: (
      <>
        <rect x="3" y="8" width="18" height="8" rx="1.5" />
        <path d="M7 8v3M11 8v2M15 8v3M19 8v2" />
      </>
    ),
  },
  "ac-repair": {
    tone: "bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300",
    shape: <path d="M12 2v20M4.9 7l14.2 10M19.1 7 4.9 17" />,
  },
  "appliance-repair": {
    tone: "bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300",
    shape: (
      <>
        <rect x="4" y="2" width="16" height="20" rx="2" />
        <circle cx="12" cy="14" r="4" />
        <path d="M8 6h.01M11 6h.01" />
      </>
    ),
  },
};

export default function ServiceIcon({
  slug,
  size = "md",
  className = "",
}: {
  slug: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const icon = ICONS[slug];
  if (!icon) return null;
  const small = size === "sm";
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full ${
        small ? "h-10 w-10" : "h-12 w-12 shadow-md ring-4 ring-surface"
      } ${icon.tone} ${className}`}
    >
      <svg
        width={small ? 20 : 24}
        height={small ? 20 : 24}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {icon.shape}
      </svg>
    </span>
  );
}