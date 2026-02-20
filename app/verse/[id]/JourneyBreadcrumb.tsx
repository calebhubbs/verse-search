"use client";

import Link from "next/link";

interface JourneyStep {
  id: number;
  label: string;
}

interface JourneyBreadcrumbProps {
  steps: JourneyStep[];
  currentId: number;
}

export function JourneyBreadcrumb({ steps, currentId }: JourneyBreadcrumbProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
          Your journey
        </span>
        <Link
          href={`/verse/${currentId}`}
          className="text-xs text-zinc-400 transition-colors hover:text-zinc-600 dark:text-zinc-500 dark:hover:text-zinc-300"
        >
          Start fresh
        </Link>
      </div>
      <div className="flex flex-wrap items-center gap-1 text-sm">
        {steps.map((step, i) => {
          const journeySoFar = steps.slice(0, i + 1).map((s) => s.id).join(",");
          const isCurrent = step.id === currentId;
          return (
            <span key={`${step.id}-${i}`} className="flex items-center gap-1">
              {i > 0 && (
                <span className="text-zinc-300 dark:text-zinc-600">&rarr;</span>
              )}
              {isCurrent ? (
                <span className="rounded bg-zinc-100 px-2 py-0.5 font-medium text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100">
                  {step.label}
                </span>
              ) : (
                <Link
                  href={`/verse/${step.id}?journey=${journeySoFar}`}
                  className="rounded px-2 py-0.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                >
                  {step.label}
                </Link>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}
