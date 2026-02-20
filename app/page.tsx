"use client";

import { useState, useCallback } from "react";
import Link from "next/link";

interface VerseResult {
  id: number;
  book: string;
  chapter: number;
  verse: number;
  text: string;
  testament: string;
  distance: number;
  similarity: number;
}

const PREVIEW_LENGTH = 120;

export default function Home() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<VerseResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchedQuery, setSearchedQuery] = useState<string | null>(null);

  const search = useCallback(async () => {
    const q = query.trim();
    if (!q) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q, limit: 20 }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Search failed");
      }

      const data = await res.json();
      setResults(data.results ?? []);
      setSearchedQuery(data.query ?? q);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
      setResults([]);
      setSearchedQuery(null);
    } finally {
      setLoading(false);
    }
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    search();
  };

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Search the Bible
        </h2>
        <p className="text-zinc-500 dark:text-zinc-400">
          Search by meaning, not just keywords. Try concepts like{" "}
          <span className="text-zinc-700 dark:text-zinc-300">&ldquo;forgiveness&rdquo;</span>,{" "}
          <span className="text-zinc-700 dark:text-zinc-300">&ldquo;courage in hard times&rdquo;</span>, or{" "}
          <span className="text-zinc-700 dark:text-zinc-300">&ldquo;God&apos;s promises about the future&rdquo;</span>.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. courage in hard times"
            className="flex-1 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-zinc-900 placeholder-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder-zinc-500"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="rounded-lg bg-zinc-900 px-5 py-2.5 font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {loading ? "Searching…" : "Search"}
          </button>
        </div>
      </form>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-400">
          {error}
        </p>
      )}

      {searchedQuery && !loading && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {results.length === 0
              ? "No results found."
              : `${results.length} result${results.length === 1 ? "" : "s"} for "${searchedQuery}"`}
          </p>

          {results.length > 0 && (
            <ul className="flex flex-col gap-3">
              {results.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/verse/${r.id}`}
                    className="block rounded-lg border border-zinc-200 px-4 py-3 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:border-zinc-600 dark:hover:bg-zinc-800/50"
                  >
                    <div className="mb-1 flex items-baseline justify-between gap-4">
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {r.book} {r.chapter}:{r.verse}
                      </span>
                      <span className="shrink-0 text-sm text-zinc-500 dark:text-zinc-400">
                        {Math.round(r.similarity * 100)}% match
                      </span>
                    </div>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                      {r.text.length > PREVIEW_LENGTH
                        ? `${r.text.slice(0, PREVIEW_LENGTH)}…`
                        : r.text}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
