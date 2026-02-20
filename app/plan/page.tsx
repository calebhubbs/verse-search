"use client";

import { useState, useCallback } from "react";
import Link from "next/link";

interface VerseInfo {
  id: number;
  book: string;
  chapter: number;
  verse: number;
  text: string;
}

interface PlanDay {
  day: number;
  theme: string;
  introduction: string;
  verseIds: number[];
}

interface Plan {
  title: string;
  description: string;
  days: PlanDay[];
}

export default function ReadingPlanPage() {
  const [topic, setTopic] = useState("");
  const [days, setDays] = useState(7);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [verses, setVerses] = useState<Record<number, VerseInfo>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(async () => {
    const t = topic.trim();
    if (!t) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: t, days }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to generate plan");
      }

      const data = await res.json();
      setPlan(data.plan ?? null);
      setVerses(data.verses ?? {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate plan");
      setPlan(null);
    } finally {
      setLoading(false);
    }
  }, [topic, days]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    generate();
  };

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Reading Plan Generator
        </h2>
        <p className="text-zinc-500 dark:text-zinc-400">
          Enter a topic and generate a multi-day reading plan from the most relevant passages.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. prayer, wisdom, anxiety, forgiveness"
            className="flex-1 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-zinc-900 placeholder-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder-zinc-500"
            disabled={loading}
          />
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            disabled={loading}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-700 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-300"
          >
            {[3, 5, 7, 10, 14].map((n) => (
              <option key={n} value={n}>
                {n} days
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={loading || !topic.trim()}
            className="rounded-lg bg-zinc-900 px-5 py-2.5 font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {loading ? "Generating\u2026" : "Generate"}
          </button>
        </div>
      </form>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-400">
          {error}
        </p>
      )}

      {plan && (
        <div className="flex flex-col gap-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                {plan.title}
              </h3>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                {plan.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print shrink-0 rounded-lg border border-zinc-200 px-3 py-1.5 text-sm text-zinc-600 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:bg-zinc-800"
            >
              Print
            </button>
          </div>

          <div className="flex flex-col gap-4">
            {plan.days.map((day) => (
              <div
                key={day.day}
                className="rounded-lg border border-zinc-200 dark:border-zinc-700"
              >
                <div className="border-b border-zinc-200 px-4 py-3 dark:border-zinc-700">
                  <div className="flex items-baseline gap-3">
                    <span className="text-sm font-medium text-zinc-400 dark:text-zinc-500">
                      Day {day.day}
                    </span>
                    <h4 className="font-medium text-zinc-900 dark:text-zinc-100">
                      {day.theme}
                    </h4>
                  </div>
                  <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                    {day.introduction}
                  </p>
                </div>
                <div className="flex flex-col divide-y divide-zinc-100 dark:divide-zinc-800">
                  {day.verseIds.map((vId) => {
                    const v = verses[vId];
                    if (!v) return null;
                    return (
                      <Link
                        key={v.id}
                        href={`/verse/${v.id}`}
                        className="block px-4 py-3 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                      >
                        <span className="font-medium text-zinc-900 dark:text-zinc-100">
                          {v.book} {v.chapter}:{v.verse}
                        </span>
                        <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
                          {v.text}
                        </p>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
