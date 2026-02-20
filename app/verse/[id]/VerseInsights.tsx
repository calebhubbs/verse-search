"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import type { VerseResult } from "@/lib/search";

function distanceToSimilarity(distance: number): number {
  return Math.max(0, Math.round((1 - distance / 2) * 100) / 100);
}

interface Insights {
  easternPerspective?: string;
  historicalContext?: string;
  connections?: string;
  reflect?: string;
}

interface VerseInsightsProps {
  verseId: number;
  similarVerses: VerseResult[];
  journeyIds?: number[];
}

function toDisplayString(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(toDisplayString).join(" ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function InsightSection({
  title,
  content,
  defaultOpen = true,
}: {
  title: string;
  content: unknown;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  const text = toDisplayString(content);
  if (!text.trim()) return null;

  return (
    <div className="rounded-lg border border-zinc-200 dark:border-zinc-700">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-4 py-3 text-left font-medium text-zinc-900 dark:text-zinc-100"
      >
        {title}
        <span className="text-zinc-400 dark:text-zinc-500">
          {open ? "\u2212" : "+"}
        </span>
      </button>
      {open && (
        <div className="border-t border-zinc-200 px-4 py-3 text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          {text}
        </div>
      )}
    </div>
  );
}

export function VerseInsights({ verseId, similarVerses, journeyIds = [] }: VerseInsightsProps) {
  const [insights, setInsights] = useState<Insights | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(true);
  const [insightsError, setInsightsError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchInsights() {
      setInsightsLoading(true);
      setInsightsError(null);
      try {
        const res = await fetch(`/api/verse/${verseId}/insights`);
        if (cancelled) return;

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error ?? "Failed to load insights");
        }

        const data = await res.json();
        setInsights(data.insights ?? null);
      } catch (err) {
        if (!cancelled) {
          setInsightsError(err instanceof Error ? err.message : "Failed to load insights");
          setInsights(null);
        }
      } finally {
        if (!cancelled) setInsightsLoading(false);
      }
    }

    fetchInsights();
    return () => {
      cancelled = true;
    };
  }, [verseId]);

  function buildJourneyLink(targetId: number): string {
    const nextJourney = [...journeyIds];
    if (!nextJourney.includes(verseId)) {
      nextJourney.push(verseId);
    }
    nextJourney.push(targetId);
    return `/verse/${targetId}?journey=${nextJourney.join(",")}`;
  }

  return (
    <div className="flex flex-col gap-6">
      <section>
        <h2 className="mb-3 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          Keep Exploring
        </h2>
        {similarVerses.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            No similar verses found.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {similarVerses.map((r) => (
              <li key={r.id}>
                <Link
                  href={buildJourneyLink(r.id)}
                  className="block rounded-lg border border-zinc-200 px-4 py-2.5 text-sm transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:border-zinc-600 dark:hover:bg-zinc-800/50"
                >
                  <div className="mb-0.5 flex items-baseline justify-between gap-2">
                    <span className="font-medium text-zinc-900 dark:text-zinc-100">
                      {r.book} {r.chapter}:{r.verse}
                    </span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      {Math.round(distanceToSimilarity(r.distance) * 100)}% similar
                    </span>
                  </div>
                  <p className="line-clamp-2 text-zinc-600 dark:text-zinc-400">
                    {r.text}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          Study Insights
        </h2>

        {insightsLoading && (
          <p className="rounded-lg border border-zinc-200 px-4 py-6 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
            Generating eastern perspective and study notes\u2026
          </p>
        )}

        {insightsError && (
          <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-400">
            {insightsError}
          </p>
        )}

        {!insightsLoading && !insightsError && insights && (
          <div className="flex flex-col gap-2">
            <InsightSection
              title="Eastern perspective"
              content={insights.easternPerspective}
            />
            <InsightSection
              title="Historical context"
              content={insights.historicalContext}
            />
            <InsightSection
              title="Connections"
              content={insights.connections}
              defaultOpen={true}
            />
            <InsightSection
              title="Reflect"
              content={insights.reflect}
            />
          </div>
        )}
      </section>
    </div>
  );
}
